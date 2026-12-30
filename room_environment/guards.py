"""Conservative feedback and thermal policies. No HA I/O or physical-ACK claim."""
from math import isfinite
from sampling import stamp

# Fixed, intentionally conservative initial beta limits; not learned energy savings.
BAND=.5
FORECAST_MIN=10
MIN_ON=20*60
MIN_OFF=10*60
MIN_OVER=10*60
MAX_GAP=180
MAX_COAST=2*3600
FAN_STABLE=300
FAN_TIMEOUT=180


def healthy(value):
    return type(value) in (int,float) and isfinite(value)


def signed(mode):
    return 1 if mode=="heat" else -1


def forecast(mode,target,temp,filtered,rate,minutes=FORECAST_MIN):
    """Worst signed comfort margin under a short adverse trend; not plant identification."""
    s=signed(mode)
    return min(s*(temp-target),s*(filtered-target))+min(0,s*rate)*minutes-.1


class ReturnGuard:
    def __init__(self):
        self.state={"eco":False,"active":False,"since":0,"at":0,"last_boost":0}
    def transition(self,eco,now):
        g=self.state
        if g["eco"] and not eco:
            g.update(active=True,since=now,last_boost=0)
        if eco:
            g.update(active=False,last_boost=0)
        g.update(eco=bool(eco),at=now)
    def limit(self,mode,target,temp,filtered,rate,setting,proposal,step,now,legal):
        g=self.state
        worst=forecast(mode,target,temp,filtered,rate)
        out=proposal
        reason="normal"
        d=signed(mode)*(proposal-setting)
        if g["active"] and d>1e-6:
            if worst>=-BAND:
                out=setting if legal else None
                reason="coast_to_comfort"
            elif now-g["last_boost"]<120:
                out=setting if legal else None
                reason="recovery_interval"
            else:
                # Prompt recovery for low temperature, bounded native-step increases
                # near the band. No change to the configured integral limit.
                far=min(signed(mode)*(temp-target),signed(mode)*(filtered-target))<-.75
                out=setting+signed(mode)*min(d,step*(2 if far else 1))
                reason="bounded_recovery"
            # Keep a warm-side guard across samples; time alone never permits a
            # rebound. End only on an observed demand for recovery and settled PI.
        elif g["active"]:
            reason="recovery_hold"
        return out,{"active":bool(g["active"]),"forecast_margin":round(worst,4),
                    "reason":reason,"requested":proposal,"limited":out}
    def sent(self,mode,setting,value,now):
        if self.state["active"] and signed(mode)*(value-setting)>1e-6:
            self.state["last_boost"]=now


class OvershootGuard:
    """Escalate soft temperature correction before optional native OFF."""
    def __init__(self):
        self.state={"mode":None,"target":None,"since":None,"report":None,"active":False}
    def observe(self,mode,target,temp,filtered,rate,report,now):
        g=self.state
        if (not healthy(report) or not -10<=now-report<=MAX_GAP
                or min(signed(mode)*(temp-target),signed(mode)*(filtered-target))<.8
                or forecast(mode,target,temp,filtered,rate)<BAND):
            self.__init__();return False
        if (g["mode"]!=mode or g["target"]!=target or not healthy(g["report"])
                or report<g["report"] or report-g["report"]>MAX_GAP):
            g.update(mode=mode,target=target,since=report,report=report,active=False)
        g["report"]=report
        g["active"]=report-g["since"]>=MIN_OVER
        return g["active"]


class TemperatureGuard:
    """Per-mode/value HA delivery circuit; never treats echo as device confirmation."""
    def __init__(self):
        self.state={"mode":None,"identity":None,"failures":{},"pending":None,"last":None}
    @staticmethod
    def key(value):
        return format(float(value),".6f")
    def mode(self,value):
        if self.state["mode"]!=value:
            identity=self.state.get("identity")
            self.__init__()
            self.state.update(mode=value,identity=identity)
    def bind(self,identity):
        if identity is not None and self.state.get("identity")!=identity:
            self.__init__()
            self.state["identity"]=identity
            return True
        return False
    def permits(self,now,value):
        entry=self.state["failures"].get(self.key(value),{})
        p=self.state.get("pending")
        return (entry.get("count",0)<3 and now>=entry.get("retry_at",0)
                and not (p and p.get("expected")==value))
    def record(self,now,mode,before,value):
        self.mode(mode)
        self.state["pending"]={"at":now,"before":before,"expected":value,"phase":"requested",
                               "last_report":None,"echo_at":None}
    def defer(self,now,reason):
        # Transport uncertainty must not exhaust the per-value rejection budget.
        p=self.state.get("pending")
        if not p:return
        k=self.key(p["expected"]);e=self.state["failures"].get(k,{"count":0})
        self.state["failures"][k]={**e,"retry_at":max(e.get("retry_at",0),now+180),"reason":reason}
        self.state["last"]={**p,"phase":"unverified","reason":reason}
        p["unknown"]=True
        if reason!="observation_unverified":p["restart_unknown"]=True
    def fail(self,now,reason):
        p=self.state["pending"]
        if not p:return
        k=self.key(p["expected"]); e=self.state["failures"].get(k,{"count":0})
        n=min(3,e["count"]+1)
        self.state["failures"][k]={"count":n,"retry_at":now+60*n,"reason":reason}
        self.state["last"]={**p,"phase":"isolated" if n>=3 else "backoff","reason":reason}
        self.state["pending"]=None
    def observe(self,now,actual,proof=None):
        p=self.state.get("pending")
        if not p:return
        if (not healthy(p.get("at")) or not healthy(p.get("expected"))
                or p.get("phase") not in ("requested","ha_echo","ha_stable")):
            self.state["pending"]=None
            return
        report=proof.get("reported") if isinstance(proof,dict) else None
        last=p.get("last_report")
        if (not healthy(report) or not healthy(actual) or not -10<=now-report<=MAX_GAP
                or report<=p["at"] or (last is not None and (not healthy(last) or report<=last))):
            if now-p["at"]>=180 and (last is None or not healthy(last) or now-last>MAX_GAP) and not p.get("unknown"):
                self.defer(now,"observation_unverified")
            return
        # Only distinct post-request HA reports can evaluate the request.
        # A gap restarts the matching window, not the rejection budget.
        gap=healthy(last) and report-last>MAX_GAP
        p["last_report"]=report
        if actual==p["expected"]:
            if p["phase"]=="requested" or gap or p.get("unknown") or not healthy(p.get("echo_at")):
                p.update(phase="ha_echo",echo_at=report,unknown=False,restart_unknown=False)
            elif report-p["echo_at"]>=300:
                p["phase"]="ha_stable"
                self.state["last"]={**p,"phase":"ha_observed_not_device_confirmed"}
                # Keep tracking late reversion until a new legal intent supersedes.
        elif p["phase"] in ("ha_echo","ha_stable") and not p.get("restart_unknown"):
            self.fail(now,"ha_reverted_after_echo")
        elif p.get("unknown"):
            # A connection gap creates ambiguity: do not score a value failure.
            # A fresh mismatch now permits a normal retry after transport backoff.
            self.defer(now,"observation_unverified")
            self.state["pending"]=None
        elif p.get("before") is not None and actual!=p["before"]:
            self.fail(now,"external_or_unattributed_change")
        elif report-p["at"]>=180:
            self.fail(now,"ha_echo_timeout")
    def public(self):
        return {"mode":self.state["mode"],"failures":self.state["failures"].copy(),
                "pending":dict(self.state["pending"]) if self.state["pending"] else None,
                "last":self.state["last"]}


class FanGuard:
    """A HA cache match is an echo. Require a later distinct HA report and
    a stability window; even then it is only HA-stable, never device-verified.
    Failure/override budget survives all controller ticks and process restarts.
    """
    def __init__(self):
        self.state={"phase":"idle","failures":0,"reverts":0,"at":0}
    def suspend(self,why):
        self.state.update(phase="suspended",reason=why)
    def fail(self,now,why,revert=False):
        g=self.state
        if g["phase"] in ("backoff","suspended"):
            return
        n=g.get("failures",0)+1
        g.update(failures=n,reverts=g.get("reverts",0)+int(revert),reason=why)
        if n>=2:
            self.suspend(why)
        else:
            g.update(phase="backoff",retry_at=now+600)
    def record(self,now,before,expected):
        g=self.state
        g.update(phase="pending",before=before,expected=expected,at=now,
                 first_echo=None,last_report=None,reports=0,reason="awaiting_ha_echo")
    def observe(self,now,actual,proof,fixed):
        g=self.state
        phase=g.get("phase","idle")
        previous=g.get("last_actual")
        g["last_actual"]=actual
        if phase=="idle":
            if previous is not None and actual!=previous and (actual in fixed or previous in fixed):
                self.suspend("external_unattributed_change")
            return
        if phase=="suspended":
            return
        if not healthy(now) or now<g.get("at",0):
            self.suspend("clock_reversed");return
        expected=g.get("expected")
        # Any different fixed level after our echo is an external change;
        # never tug-of-war with a manual user or another controller.
        if actual in fixed and actual!=expected and (
                phase in ("echo","ha_stable","backoff") or actual!=g.get("before")):
            self.suspend("external_fixed_override");return
        if actual==expected:
            if phase in ("pending","backoff"):
                g.update(phase="echo",first_echo=now,last_report=None,reports=0,reason="ha_echo_only")
            when=proof.get("reported") if isinstance(proof,dict) else None
            if healthy(when) and g["at"]<=when<=now+10 and (
                    g["last_report"] is None or when>g["last_report"]):
                g.update(last_report=when,reports=g["reports"]+1)
            if g["phase"]=="ha_stable" and (
                    not healthy(g.get("last_report")) or now-g["last_report"]>MAX_GAP):
                self.fail(now,"ha_report_stale");return
            if g["phase"]=="echo":
                if (g.get("reports",0)>=2 and now-g["first_echo"]>=FAN_STABLE
                        and now-g["last_report"]<=MAX_GAP):
                    g.update(phase="ha_stable",reason="ha_stable_not_device_confirmed")
                elif now-g["first_echo"]>FAN_STABLE+FAN_TIMEOUT:
                    self.fail(now,"ha_echo_unverified")
            return
        if phase in ("echo","ha_stable"):
            self.fail(now,"ha_value_reverted",revert=True)
        elif phase=="pending" and now-g["at"]>=FAN_TIMEOUT:
            self.fail(now,"ha_echo_timeout")
    def permits(self,now,actual,expected):
        g=self.state
        if g.get("phase")=="backoff" and not healthy(g.get("retry_at")):
            self.suspend("invalid_fan_state");return False
        if actual==expected or g["phase"]=="suspended":
            return False
        if g["phase"] in ("pending","echo"):
            return False
        if g["phase"]=="ha_stable" and actual!=g.get("expected"):
            return False
        if g["phase"]=="backoff" and now<g.get("retry_at",now+1):
            return False
        return True
    def public(self):
        return {k:v for k,v in self.state.items() if k in ("phase","failures","reverts","reason","expected","retry_at","reports")}


def reported_unprotected(attrs):
    # No assumptions about absent manufacturer-specific protection flags;
    # known non-normal states and reported faults always veto a request.
    for key in ("fault","error","alarm","defrost","protection","locked","is_locked"):
        value=attrs.get(key)
        if value is not None and value not in (False,0,"0","off","none","normal","ok",""):
            return False
    return True


def safe_action(mode,action,attrs):
    if mode not in ("heat","cool") or action!=("heating" if mode=="heat" else "cooling"):
        return False
    modes=attrs.get("hvac_modes")
    return (isinstance(modes,list) and "off" in modes and mode in modes
            and reported_unprotected(attrs))


class CoastGuard:
    """Persistent ownership over an explicit App off operation, not general on/off.
    HA context + matching subsequent report is HA-only evidence. If the integration
    cannot provide it, never auto-resume. Unknown operations are never replayed.
    """
    def __init__(self):
        self.state={"phase":"idle","stops":[],"mode":None,"mode_since":0,
                    "over_since":None,"over_report":None,"last_seen":0,
                    "off_confirmed_at":None,"off_confirmed_report":None}
    def active(self):
        return self.state.get("phase") in ("off_pending","off_accepted","coasting","resume_pending","resume_accepted")
    def controlled_mode(self,actual):
        g=self.state
        return g.get("mode") if actual=="off" and g["phase"] in ("off_accepted","coasting") else actual
    def lock(self,why):
        self.state.update(phase="locked",reason=why)
    def invalidate(self,why):
        if self.active():
            self.lock(why)
        else:
            self.state.update(mode_since=0,over_since=None,over_report=None)
    def restore(self,state):
        self.state=state
        if self.active():
            # A process restart cannot establish that an external change,
            # lost observation or failed persistence did not occur meanwhile.
            self.lock("interrupted_power_ownership_unknown")
    def observe(self,now,actual,proof):
        g=self.state
        phase=g["phase"]
        if g.get("last_seen") and now<g["last_seen"]:
            self.lock("clock_reversed");return
        if g.get("last_seen") and now-g["last_seen"]>MAX_GAP:
            if self.active():
                self.lock("observation_gap");return
            g.update(mode_since=0,over_since=None,over_report=None)
        g["last_seen"]=now
        if phase in ("off_accepted","coasting","resume_accepted"):
            expected="off" if phase!="resume_accepted" else g.get("mode")
            if (actual!=expected or not proof or proof.get("context")!=g.get("context")
                    or not healthy(proof.get("reported")) or not -10<=now-proof["reported"]<=MAX_GAP):
                self.lock("ownership_unverified_or_external_change");return
            if phase!="resume_accepted" and proof.get("action")!="off":
                self.lock("off_action_unverified");return
            if not healthy(g.get("at")) or not healthy(g.get("ack_report")):
                self.lock("ownership_time_unverified");return
            if now-g["at"]>MAX_COAST:
                self.lock("ownership_expired");return
            if phase=="coasting" and (not self.valid_off_anchor(now) or
                    proof["reported"]<g["off_confirmed_report"]):
                self.lock("off_observation_time_unverified");return
            if proof["reported"]>g.get("ack_report",now) and now-g.get("at",now)>=60:
                if phase=="off_accepted":
                    # Never start the minimum-off timer at intent. The first
                    # later corroborated HA observation bounds the interval
                    # conservatively; HA does not attest compressor stop.
                    g.update(phase="coasting",reason="ha_owned_off",
                             off_confirmed_at=max(now,g["at"],g["ack_report"],proof["reported"]),
                             off_confirmed_report=proof["reported"])
                elif phase=="resume_accepted":
                    g.update(phase="idle",reason="ha_resume_observed",mode_since=now,
                             over_since=None,over_report=None)
        elif phase=="idle":
            if actual!=g.get("mode") or not g.get("mode_since"):
                g.update(mode=actual,mode_since=now,over_since=None,over_report=None)
    def consider_off(self,now,mode,proof,attrs,target,temp,filtered,rate,report,minimum):
        g=self.state
        if (g["phase"]!="idle" or not proof or not healthy(proof.get("reported"))
                or not -10<=now-proof["reported"]<=MAX_GAP
                or not proof.get("context") or not safe_action(mode,proof.get("action"),attrs)
                or not healthy(report) or not -10<=now-report<=MAX_GAP
                or not minimum or min(signed(mode)*(temp-target),signed(mode)*(filtered-target))<.8):
            g.update(over_since=None,over_report=None)
            return False
        old=g.get("over_report")
        if old is None or report<old or report-old>MAX_GAP:
            g["over_since"]=report
        if old!=report:
            g["over_report"]=report
        g["stops"]=[x for x in g.get("stops",[]) if 0<=now-x<3600]
        # Do not assume the active heating slope will persist after shutting down.
        loss=max(.02,-signed(mode)*rate)
        coast_margin=min(signed(mode)*(temp-target),signed(mode)*(filtered-target))-loss*15-.1
        return (len(g["stops"])<2 and g.get("mode_since",now)+MIN_ON<=now
                and g["over_report"]-g["over_since"]>=MIN_OVER and coast_margin>=-BAND)
    def valid_off_anchor(self,now):
        g=self.state
        at,ack,report,anchor=(g.get(k) for k in
                               ("at","ack_report","off_confirmed_report","off_confirmed_at"))
        return (all(healthy(x) for x in (now,at,ack,report,anchor))
                and at-1<=ack<report<=anchor and anchor>=at
                and anchor<=now+10)
    def minimum_off_ready(self,now):
        if self.state["phase"]!="coasting":
            return False
        if not self.valid_off_anchor(now):
            self.lock("off_observation_time_unverified");return False
        return now-self.state["off_confirmed_at"]>=MIN_OFF
    def consider_resume(self,now,mode,target,temp,filtered,rate,report):
        g=self.state
        if g["phase"]!="coasting":
            return False
        if not healthy(report) or not -10<=now-report<=MAX_GAP:
            self.lock("temperature_not_fresh");return False
        if not self.minimum_off_ready(now):
            if g["phase"]=="coasting" and forecast(mode,target,temp,filtered,rate)<-BAND:
                g["reason"]="minimum_off_interval_comfort_risk"
            return False
        return forecast(mode,target,temp,filtered,rate)<=-BAND
    def record(self,now,actual,value,context):
        g=self.state
        if value=="off":
            if g["phase"]!="idle" or actual not in ("heat","cool"):
                raise ValueError("invalid off intent")
            g.update(phase="off_pending",mode=actual,at=now,previous_context=context,
                     off_confirmed_at=None,off_confirmed_report=None)
            g["stops"].append(now)
        else:
            if (g["phase"]!="coasting" or actual!="off" or value!=g["mode"]
                    or context!=g.get("context") or not self.minimum_off_ready(now)):
                raise ValueError("invalid resume intent")
            g.update(phase="resume_pending",at=now,previous_context=context)
    def ack(self,now,ac,value,response):
        g=self.state
        if g["phase"]!=("off_pending" if value=="off" else "resume_pending"):
            self.lock("unexpected_response");return
        actual=[x for x in response if isinstance(x,dict) and x.get("entity_id")==ac] if isinstance(response,list) else []
        if len(actual)!=1:
            self.lock("service_response_not_owned");return
        x=actual[0]
        ctx=(x.get("context") or {}).get("id") if isinstance(x.get("context"),dict) else None
        reported=stamp(x.get("last_reported") or x.get("last_changed"))
        changed=stamp(x.get("last_changed"))
        if (x.get("state")!=value or not isinstance(ctx,str) or not ctx or ctx==g.get("previous_context")
                or changed is None or reported is None or not g["at"]-1<=changed<=now+10
                or not changed<=reported<=now+10):
            self.lock("service_response_unverified");return
        g.update(phase="off_accepted" if value=="off" else "resume_accepted",
                 context=ctx,ack_report=reported,reason="ha_response_only")
    def public(self):
        # Never expose context identifiers in diagnostics/export.
        return {k:v for k,v in self.state.items() if k in ("phase","reason","mode","at","off_confirmed_at")}
