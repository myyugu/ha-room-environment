"""Per-room PI and heating airflow policy. No credentials or HA I/O here."""
from datetime import datetime, time
from math import floor, isfinite, exp
import re
import profiles
from presence import fuse, kind, paired_sources, sources
from sampling import read, measurement, MAX_AGE, stamp
from guards import TemperatureGuard, FanGuard, ReturnGuard, CoastGuard, OvershootGuard, forecast, signed, BAND, reported_unprotected

DEFAULT = dict(**profiles.EXTRA,name="", ac="", temp="", rh="", occupancy=[], night_guard=True, enabled=True,
               heat=20., cool=26., humidity=55, eco=0, kp=1., ki=.5,
               fan=False, low="", medium="", high="", night="22:00", morning="07:00")


def num(v, lo=-100, hi=100):
    try:
        n = float(v)
        return n if isfinite(n) and lo <= n <= hi else None
    except (TypeError, ValueError):
        return None


def opening(s):
    return (s.get("entity_id","").startswith("binary_sensor.") and
            s.get("attributes",{}).get("device_class") in ("window","door","opening"))


def check(cfg, states):
    if not isinstance(cfg, dict) or set(cfg) != set(DEFAULT):
        raise ValueError("请刷新页面，再检查设置")
    if not all(isinstance(cfg[k], str) and len(cfg[k]) <= 180 for k,v in DEFAULT.items()
               if isinstance(v,str)):
        raise ValueError("字段类型或长度有误")
    if not 1 <= len(cfg["name"].strip()) <= 20:
        raise ValueError("房间名请填写 1–20 个字符")
    if any(type(cfg[k]) is not bool for k in ("enabled","fan","night_guard")):
        raise ValueError("开关无效")
    profiles.validate(cfg)
    if cfg["opening"] and not opening(states.get(cfg["opening"],{})):
        raise ValueError("请重新选择门窗")
    ids=cfg["occupancy"]
    if (not isinstance(ids,list) or len(ids)>16 or
            any(not isinstance(e,str) or not kind(states.get(e,{})) for e in ids)
            or len(set(ids))!=len(ids)):
        raise ValueError("请重新选择有效的人在传感器，最多 16 个")
    for key,lo,hi in (("heat",16,28),("cool",16,30),("humidity",30,80),
                      ("eco",0,100),("kp",0,3),("ki",0,1)):
        if type(cfg[key]) not in (int,float) or num(cfg[key],lo,hi) is None:
            raise ValueError("参数超出范围 "+key)
    for key, domain, unit in (("ac","climate",None),("temp","sensor","°C"),
                               ("rh","sensor","%"),("outdoor","sensor","°C")):
        eid=cfg[key]
        if not eid and key in ("occupancy","rh","outdoor"):
            continue
        if not re.fullmatch(domain+r"\.[a-z0-9_]+",eid) or eid not in states:
            raise ValueError("请绑定有效实体 "+key)
        if unit and not measurement(states[eid]["attributes"],unit):
            raise ValueError("请核对传感器类别和单位 "+unit)
    if cfg["power_coast"]:
        modes=states[cfg["ac"]]["attributes"].get("hvac_modes")
        if not isinstance(modes,list) or "off" not in modes or not {"heat","cool"}.intersection(modes):
            raise ValueError("正式版不支持自动启停")
    if cfg["outdoor"] and cfg["outdoor"]==cfg["temp"]:
        raise ValueError("室外温度计不能与室内温度计相同")
    if cfg["night"]==cfg["morning"] or not all(re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d",cfg[k])
                                                for k in ("night","morning")):
        raise ValueError("请设置不同的夜间开始和结束时间")
    if (cfg["fan"] or cfg["cool_fan"]) and not fan_mapping(cfg,states[cfg["ac"]]["attributes"]):
        raise ValueError("请核对空调支持的三个不同固定风档及当前风档")


LEVELS=("low","medium","high")
FIXED={
    "low":("low","quiet","silent","min","minimum","lowfan","低","低风","低速","低风速","微风","静音","弱风"),
    "medium":("medium","med","mid","middle","mediumfan","中","中风","中速","中风速"),
    "high":("high","boost","turbo","max","maximum","highfan","高","高风","高速","高风速","强风"),
}


def fan_choices(a):
    """Never infer fixed speed or its order from the HA list position."""
    choices={k:[] for k in LEVELS}
    modes=a.get("fan_modes") or []
    numbered={}
    for name in modes if isinstance(modes,list) else ():
        if not isinstance(name,str):
            continue
        token=re.sub(r"[\s_-]","",name.casefold())
        for level in LEVELS:
            if token in FIXED[level]:
                choices[level].append(name)
        match=re.fullmatch(r"(?:fan|speed|level|风速|档位)?([1-9]\d?)(?:档|挡|级)?",token)
        if match:
            numbered[int(match[1])]=name
    if len(numbered)>=3:
        order=sorted(numbered)
        choices["low"].append(numbered[order[0]])
        choices["medium"].extend(numbered[i] for i in order[1:-1])
        choices["high"].append(numbered[order[-1]])
    return choices


def fixed_candidate(name):
    """Exclude automatic, off and non-speed modes, even in compound labels."""
    if not isinstance(name,str):
        return False
    token=re.sub(r"[\W_]","",name.casefold())
    return bool(token) and not any(x in token for x in (
        "auto","off","smart","eco","sleep","natural","breeze","stop","智能","自动","关闭","关","自然","睡眠","节能"))


def fan_mapping(c,a):
    if not profiles.supports(a,profiles.FAN_MODE):
        return False
    modes=a.get("fan_modes")
    if c.get("custom_fan"):
        slots=[c[k] for k in LEVELS]
        # Never allow reversing speeds whose meaning is already known.
        if any(c[level] in values for other,values in fan_choices(a).items()
               for level in LEVELS if level!=other):
            return False
        return (isinstance(modes,list) and a.get("fan_mode") in modes and len(set(slots))==3
                and all(v in modes and fixed_candidate(v) for v in slots))
    choices=fan_choices(a)
    return (isinstance(modes,list) and a.get("fan_mode") in modes
            and all(c[k] in choices[k] for k in LEVELS))


def clamp(value,lo,hi):
    return max(lo,min(hi,value))


def pi(c,mode,target,temp,rh,internal,integral,lo,hi,*,advance=None,bias=0):
    # Temperature-domain error. No independent override controller: trend is
    # supplied through the estimated room temperature; bias is a slow optional
    # calibration of the AC/room sensor difference, never the AC reading itself.
    correction = sum(d for h,d in ((60,.5),(70,.3),(75,.3),(80,.4))
                     if mode=="cool" and c.get("comfort",True) and c.get("basis")!="direct" and rh is not None and rh>h)
    err=round(target-temp-correction,4)
    if c.get("basis")=="direct":
        return dict(error=err,integral=0,output=0,offset=0,raw_proposal=target,proposal=clamp(target,lo,hi))
    reference=target+(bias if c.get("basis")=="internal" else 0)
    limit=c.get("limit",3)
    integral=clamp(integral,-limit,limit)
    amount=c.get("period",120)/120 if advance is None else advance
    candidate=clamp(integral+err*amount,-limit,limit)
    lower,upper=lo-reference,hi-reference
    cap=c.get("max_offset",0)
    if cap:
        # Clamp the PI contribution, not the device/user absolute bounds.
        lower,upper=max(lower,-cap),min(upper,cap)
    proposed=c["kp"]*err+c["ki"]*candidate
    # Conditional integration: when the same-direction integral increment would
    # demand an unavailable output, do not wind up. Opposite error may unwind.
    if proposed>upper and candidate>integral:
        candidate=min(candidate,0) if integral<0 else integral
    elif proposed<lower and candidate<integral:
        candidate=max(candidate,0) if integral>0 else integral
    integral=round(candidate,4)
    output=round(c["kp"]*err+c["ki"]*integral,5)
    offset=clamp(output,-cap,cap) if cap else output
    raw=clamp(reference+offset,lo,hi)
    proposal=clamp(raw if c.get("native_step") else floor(raw+.5),lo,hi)
    return dict(error=err,integral=integral,output=output,offset=round(offset,5),
                raw_proposal=raw,proposal=proposal)


class Estimate:
    """Cautious per-room measurement tracking using distinct HA report stamps.
    A reported timestamp is not proof of the physical sampling instant.
    """
    def __init__(self):
        self.at=self.raw=self.value=None
        self.rate=0.
        self.pending=None

    def update(self,raw,at):
        if at is None:
            return None,"报告时间缺失或无效"
        if self.at is None or at-self.at>MAX_AGE:
            self.at,self.raw,self.value=at,raw,raw
            self.rate=0.
            self.pending=None
            return raw,""
        if at<self.at:
            return None,"报告时间倒退"
        if at==self.at:
            if self.pending or raw!=self.raw:
                return None,"室温突跳待核验"
            return self.prediction(),""
        delta=at-self.at
        jump=abs(raw-self.raw)>min(3.0,max(1.5,.015*delta))
        if self.pending:
            previous,stamp0=self.pending
            if at<=stamp0:
                return None,"室温突跳待核验"
            if abs(raw-previous)>.7 and abs(raw-self.raw)>1.5:
                self.pending=(raw,at)
                return None,"室温突跳待核验"
            self.pending=None
            if abs(raw-self.raw)>1.5:
                # A second independent, consistent report accepts the step.
                # Do not continue to use a stale pre-step estimate.
                self.at,self.raw,self.value=at,raw,raw
                self.rate=0.
                return raw,"室温突跳已复核"
        elif jump:
            self.pending=(raw,at)
            return None,"室温突跳待核验"
        old=self.value
        alpha=1-exp(-delta/120)
        self.value+=alpha*(raw-self.value)
        # No rate prediction across very long gaps; bound the lead correction.
        self.rate=(.5*self.rate+.5*(self.value-old)/delta) if delta<=300 else 0.
        self.at,self.raw=at,raw
        return self.prediction(),""

    def prediction(self):
        return self.value+clamp(240*self.rate,-.65,.65)

def quiet(c,local):
    start,end=map(time.fromisoformat,(c["night"],c["morning"]))
    t=local.time()
    return start<=t<end if start<end else t>=start or t<end


def fan_level(gap,current,night):
    if gap<=.3:
        return "low"
    if not night and (gap>=1.5 or (current=="high" and gap>1)):
        return "high"
    return "medium" if gap>=.5 or current in ("high","medium") else "low"


class Room:
    def __init__(self):
        self.mode=self.target=self.vacant=self.last=None
        self.vacancy_floor=0
        self.integral=0
        self.deadline=0
        self.stage=None
        self.since=self.fan_until=0
        self.commands={}
        self.last_valid=None
        self.last_sent=0
        self.estimate=Estimate()
        self.last_pi_report=None
        self.bias=0.
        self.bias_initialized=False
        self.eco_delta=None
        self.fan_guard=FanGuard()
        self.temperature_guard=TemperatureGuard()
        self.return_guard=ReturnGuard()
        self.power_guard=CoastGuard()
        self.overshoot_guard=OvershootGuard()
        self.shadow_guard=CoastGuard()
        self.safety_loaded=False

    def reset_control(self):
        fan,recovery,power,loaded,temperature=self.fan_guard,self.return_guard,self.power_guard,self.safety_loaded,self.temperature_guard
        self.__init__()
        self.fan_guard,self.return_guard,self.power_guard,self.safety_loaded,self.temperature_guard=fan,recovery,power,loaded,temperature

    def reconfigure(self,old,new):
        # Same running AC. Keep in-flight confirmations for unchanged channels.
        if any(old[k]!=new[k] for k in ("temp","kp","ki","basis","period","limit","comfort","native_step","plan","max_offset","lower","upper")) or (
                self.mode=="cool" and old["rh"]!=new["rh"]):
            self.integral=self.deadline=0
            self.estimate=Estimate()
            self.last_pi_report=None
            self.bias=0.
            self.bias_initialized=False
            self.overshoot_guard=OvershootGuard()
            self.shadow_guard=CoastGuard()
        if old["occupancy"]!=new["occupancy"]:
            self.vacant=None
            self.vacancy_floor=0
        if any(old[k]!=new[k] for k in (*LEVELS,"fan","cool_fan","night_low","temp","night","morning")):
            self.stage=None
        if not new["fan"] and not new["cool_fan"]:
            self.commands.pop("fan_mode",None)

    def record(self,row,kind,value,now,error=None):
        if kind not in ("temperature","fan_mode"):
            raise ValueError("Stable release does not dispatch mode commands")
        previous=self.commands.get(kind,{})
        attempt=previous.get("attempt",0)+1
        before=row.get({"temperature":"setting","fan_mode":"fan","hvac_mode":"mode"}[kind])
        if kind=="fan_mode":
            self.fan_guard.record(now,before,value)
        elif kind=="hvac_mode":
            self.power_guard.record(now,before,value,(row.get("_ac_proof") or {}).get("context"))
        cmd=dict(before=before,expected=value,at=now,attempt=attempt,phase="pending")
        if kind=="temperature":
            self.temperature_guard.record(now,row["mode"],before,value)
            self.return_guard.sent(row["mode"],row["setting"],value,now)
        if kind=="temperature" and row.get("eco"):
            self.temperature_guard.state["pending"].update(eco_target=row["target"],eco_base=row["base"])
            cmd["eco_target"]=row["target"]
            cmd["eco_base"]=row["base"]
        self.commands[kind]=cmd
        if error:
            self.fail(cmd,now,error)
        row.setdefault("requests",{})[kind]=cmd.copy()

    @staticmethod
    def fail(cmd,now,error):
        cool=cmd["attempt"]>=3
        cmd.update(phase="cooldown" if cool else "retry",error=error,
                   retry_at=now+(900 if cool else 60*cmd["attempt"]))

    def feedback(self,now,values,row):
        """Reconcile only our requests. A state change does not identify its author."""
        for kind,cmd in list(self.commands.items()):
            # Fan and power use persistent, channel-specific observation/ownership.
            if kind!="temperature":
                self.commands.pop(kind,None)
                continue
            value=values.get(kind)
            elapsed=max(0,now-cmd["at"])
            if value==cmd["expected"]:
                cmd["phase"]="ha_echo"
                del self.commands[kind]
            elif cmd["before"] is not None and value is not None and value!=cmd["before"]:
                # A third value invalidates the old request. Re-evaluate on the normal schedule.
                cmd["phase"]="changed"
                del self.commands[kind]
            elif cmd["phase"]=="pending" and elapsed>=180:
                self.fail(cmd,now,"回读失败，超时")
                del self.commands[kind]
            elif cmd["phase"]=="cooldown" and now>=cmd["retry_at"]:
                cmd["phase"]="expired"
                del self.commands[kind]
            row.setdefault("feedback",{})[kind]=dict(cmd,actual=value,elapsed=round(elapsed,1))

    def waiting(self,kind,now):
        cmd=self.commands.get(kind)
        if not cmd:
            return None
        if cmd["phase"]=="pending":
            return "等待温度回读" if kind=="temperature" else "等待风档回读"
        if now<cmd["retry_at"]:
            return cmd["error"]+(" · 冷却中" if cmd["phase"]=="cooldown" else " · 等待重试")
        return None

    def select_mode(self,mode):
        if mode!=self.mode:
            self.commands.clear()
            self.integral=self.deadline=0
            self.stage=None
            self.estimate=Estimate()
            self.last_pi_report=None
            self.bias=0.
            self.bias_initialized=False
            self.eco_delta=None
            self.mode=mode

    def evaluate(self,c,states,local,monotonic=None,unit="°C"):
        c=profiles.effective(c,local)
        now=local.timestamp()
        tick=now if monotonic is None else monotonic
        ac=states.get(c["ac"],{})
        raw=ac.get("attributes",{})
        a=profiles.climate(raw,unit)
        actual_mode=ac.get("state","missing")
        proof=ac.get("ac_diagnostic")
        power_requested=False  # Stable release: no automatic mode control.
        power_allowed=(power_requested and c.get("power_coast_verified") is True and
                       c.get("_power_qualified") is True and c["enabled"] and not c["observe"]
                       and not c.get("_ownership_issue"))
        shadow=power_requested and not power_allowed and c["enabled"] and not c.get("_ownership_issue")
        if power_allowed:
            if not reported_unprotected(raw):
                self.power_guard.invalidate("reported_device_protection")
                power_allowed=False
            else:
                previous_power=self.power_guard.state["phase"]
                self.power_guard.observe(now,actual_mode,proof)
                if previous_power=="resume_accepted" and self.power_guard.state["phase"]=="idle":
                    self.return_guard.state.update(active=True,since=now,last_boost=0)
        else:
            self.power_guard.invalidate("not_enabled_or_unqualified")
        if shadow and reported_unprotected(raw):
            self.shadow_guard.observe(now,actual_mode,proof)
        else:
            self.shadow_guard.invalidate("shadow_unavailable")
        mode=self.power_guard.controlled_mode(actual_mode) if power_allowed else actual_mode
        temp,td=read(states,c["temp"],now,"°C",5,40)
        rh,hd=read(states,c["rh"],now,"%",0,100)
        outdoor,od=read(states,c.get("outdoor",""),now,"°C",-60,65)
        ids=sources(c)
        presence,last_motion,signal=fuse(ids,states,now,paired_sources(states) if ids else {})
        setting=num(a.get("temperature"),-50,80)
        internal=num(a.get("current_temperature"),5,45)
        current=a.get("fan_mode")
        needs_rh=mode=="cool" and c["comfort"] and c["basis"]!="direct" and rh is not None
        row=dict(unit=unit,basis=c["basis"],slot=c.get("slot"),eco_factor=c["eco"],requires_rh=needs_rh,
                 observe=c["observe"],time=int(now),temp=temp,rh=rh,mode=actual_mode,setting=setting,internal=internal,
                 _ac_proof=proof,power_guard=self.power_guard.public(),fan_guard=self.fan_guard.public(),
                 power_qualification="qualified" if power_allowed else "shadow" if power_requested else "disabled",
                 sensors=dict(temp=td,rh=hd,outdoor=od),outdoor=outdoor,hvac_action=a.get("hvac_action","unsupported"),
                 humidity_warning=bool(c["rh"] and hd.get("issue")),
                 humidity_degraded=mode=="cool" and c["comfort"] and c["basis"]!="direct" and rh is None,
                 internal_degraded=c["basis"]=="internal" and internal is None,
                 presence=presence,signal=signal,source_count=len(ids),fan=current,
                 night=quiet(c,local),reason="等待采样",
                 fan_reason="未启用",eco=False,target=None)
        if c["opening"] and c["enabled"]:
            contact=states.get(c["opening"],{})
            if not opening(contact) or contact.get("state")!="off":
                self.stage=None
                self.power_guard.invalidate("opening_or_unknown")
                self.shadow_guard.invalidate("opening_or_unknown")
                self.overshoot_guard=OvershootGuard()
                return dict(row,reason="门窗开启或未知，暂停输出",frozen=True,power_guard=self.power_guard.public())
        if c["enabled"] and mode in ("missing","unavailable","unknown"):
            self.stage=None
            self.power_guard.invalidate("ac_unavailable")
            self.shadow_guard.invalidate("ac_unavailable")
            self.overshoot_guard=OvershootGuard()
            return dict(row,reason="空调不可用，暂停输出",fan_reason="等待空调恢复",frozen=True,power_guard=self.power_guard.public())
        if not c["enabled"] or mode not in ("heat","cool"):
            self.reset_control()
            reason=("空调状态未核实 · 请手动核对空调" if self.power_guard.state["phase"]=="locked"
                    else "已暂停" if not c["enabled"] else "等待制热或制冷")
            return dict(row,reason=reason,power_guard=self.power_guard.public())
        if self.last is not None and not 0<=now-self.last<=155:
            self.vacant=self.stage=None
        if self.last_valid is not None and not 0<=now-self.last_valid<=MAX_AGE:
            self.integral=self.deadline=0
            self.estimate=Estimate()
            self.last_pi_report=None
        self.select_mode(mode)
        self.last=now
        if not c["observe"]:
            self.temperature_guard.mode(mode)
            self.temperature_guard.observe(now,setting,proof)
        row["temperature_guard"]=self.temperature_guard.public()
        self.feedback(now,dict(temperature=setting),row)
        if "temperature" in self.commands and self.commands["temperature"]["phase"]!="pending":
            self.commands.pop("temperature",None)
        if (c["fan"] if mode=="heat" else c["cool_fan"]):
            if not c["observe"]:
                try:
                    self.fan_guard.observe(now,current,proof,{c[k] for k in LEVELS})
                except (TypeError,ValueError,KeyError,OverflowError):
                    self.fan_guard=FanGuard()
                    self.fan_guard.suspend("invalid_fan_state")
            row["fan_guard"]=self.fan_guard.public()
        protected=bool(row["night"] and c.get("night_guard",True))
        row["protected"]=protected
        if presence!="off" or protected:
            self.vacant=None
            self.vacancy_floor=now if protected or presence=="unknown" else 0
        else:
            self.vacant=max(last_motion,self.vacant or 0,self.vacancy_floor)
        row["inactive_min"]=int((now-self.vacant)/60) if self.vacant is not None else None
        delta=profiles.savings(c,None if self.vacant is None else (now-self.vacant)/60)
        base=c[mode]
        direction=-1 if mode=="heat" else 1
        # Optional outside temperature limits away setback when recovery
        # demand is high; never changes occupied comfort or PI output limits.
        # Full existing setback up to 10°C adverse difference, gradually
        # taper toward half at 25°C; absent/stale data uses existing policy.
        adverse=max(0,direction*(outdoor-base)) if outdoor is not None else 0
        outdoor_factor=max(.5,1-max(0,adverse-10)/30)
        delta*=outdoor_factor
        # Ramp the setback according to the actual time since its eligibility.
        # Immediate restoration (presence/unknown/night), no delay on comfort.
        # Deep-away extra 2°C has its own ramp starting at 120 minutes.
        wanted=delta
        minutes=row["inactive_min"]
        if delta and minutes is not None:
            threshold=c["away_minutes"] if c["eco_policy"]=="custom" else 60-.4*c["eco"]
            main=delta
            extra=0.
            if c["eco_policy"]=="deep" and minutes>=120:
                extra=2*outdoor_factor
                main=max(0,delta-extra)
            delta=min(main,.25*(1+floor(max(0,minutes-threshold)/5)))+min(extra,.25*(1+floor(max(0,minutes-120)/5)))
        row["eco_requested_delta"]=round(wanted,4)
        row["outdoor_factor"]=outdoor_factor
        eco=delta>0
        target=round(max(16,min(30,base+direction*delta)),6) if eco else base
        relaxed=eco and direction*(target-base)>0
        row.update(target=target if relaxed else base,base=base,eco=relaxed)
        target=row["target"]
        if not c["observe"]:
            if self.eco_delta and not relaxed:
                self.return_guard.state["eco"]=True
            self.return_guard.transition(relaxed,now)
        if temp is None:
            self.stage=None
            bad=td if temp is None else hd
            self.power_guard.invalidate("sensor_unavailable")
            self.shadow_guard.invalidate("sensor_unavailable")
            self.overshoot_guard=OvershootGuard()
            row["power_guard"]=self.power_guard.public()
            if bad["issue"]=="超过30分钟未报告":
                self.integral=self.deadline=0
            return dict(row,reason=("温度" if temp is None else "制冷湿度")+" · "+bad["issue"],
                        fan_reason="等待有效温度" if mode=="heat" and c["fan"] else "未启用",
                        frozen=True,integral=self.integral)
        self.last_valid=now
        report=stamp(td.get("reported"))
        adjusted,note=self.estimate.update(temp,report)
        row.update(control_temp=round(adjusted,4) if adjusted is not None else None,
                   filtered_temp=round(self.estimate.value,4) if adjusted is not None else None,
                   temp_rate_c_per_min=round(self.estimate.rate*60,4) if adjusted is not None else None,
                   temp_quality=note or "正常")
        if adjusted is None:
            self.stage=None
            self.power_guard.invalidate("sensor_step_unconfirmed")
            self.shadow_guard.invalidate("sensor_step_unconfirmed")
            self.overshoot_guard=OvershootGuard()
            return dict(row,reason=note,frozen=True,integral=self.integral,power_guard=self.power_guard.public())
        # Native OFF owned by this App is a supervised passive interval, not a
        # normal heat/cool row. No PI, fan, or energy-duration credit while off.
        if actual_mode=="off":
            row["coast_mode"]=mode
            row["reason"]="空调关闭 · 请手动选择运行模式"
            if power_allowed and self.power_guard.consider_resume(now,mode,target,temp,
                                    self.estimate.value,self.estimate.rate*60,report):
                row["power_resume_permitted"]=True
                row["set_hvac_mode"]=mode
                row["reason"]="正式版不恢复运行模式"
            row["power_guard"]=self.power_guard.public()
            return row
        if self.power_guard.state["phase"]=="resume_accepted":
            return dict(row,reason="等待恢复模式的独立HA回读",power_guard=self.power_guard.public())
        # Preserve learned plant offset across target/schedule/eco transitions,
        # but restart PI schedule on a return to comfort or explicit change.
        # Gradual eco entry doesn't reset the accumulated bias each minute.
        if c["observe"]:
            self.overshoot_guard=OvershootGuard()
        overshoot=(not c["observe"] and self.overshoot_guard.observe(mode,target,temp,
                       self.estimate.value,self.estimate.rate*60,report,now))
        row["overshoot_guard"]=bool(overshoot)
        changed=target!=self.target
        if changed:
            if self.target is not None and (not eco or self.eco_delta==0):
                self.deadline=0
            self.target,self.stage=target,None
        self.eco_delta=delta
        lo=num(a.get("min_temp"),-50,80)
        hi=num(a.get("max_temp"),-50,80)
        step=num(a.get("target_temp_step",1),.01,5)
        waiting=self.waiting("temperature",now)
        if (a.get("hvac_modes") is not None and
                (not isinstance(a["hvac_modes"],list) or mode not in a["hvac_modes"])):
            row["reason"]="设备不支持当前模式"
        elif not profiles.supports(a,profiles.TARGET_TEMPERATURE):
            row["reason"]="不支持单一目标温度"
        elif (None in (setting,lo,hi,step) or not lo<=setting<=hi
                or profiles.quantize(c,a,unit,target) is None
                or (not c["native_step"] and unit=="°C" and abs(1/step-round(1/step))>.0001)):
            row["reason"]="核对空调内温、设温和步长"
        else:
            row["regulating"]=True
            if waiting:
                row["reason"]=waiting
            elif now-self.last_sent<c["min_interval"]:
                row["reason"]="等待最小指令间隔"
            elif c["observe"] or tick>=self.deadline-2:
                # Activation starts a new controller. Compute its first decision
                # on this sample, without reusing an earlier preview or integral.
                seed=0 if c["observe"] else self.integral
                dt=0 if self.last_pi_report is None or note=="室温突跳已复核" else max(0,min(c["period"],report-self.last_pi_report))
                # Only distinct sensor reports advance integral; cap the time
                # represented by one observation at one configured PI period.
                # At a restart/resume, avoid a large gratuitous write if the
                # present legal setpoint is already keeping the room near its
                # comfort target and corroborates a plausible AC-room bias.
                initial=0.
                if (c["basis"]=="internal" and not self.bias_initialized and not eco and internal is not None
                        and abs(target-temp)<=.3 and abs(setting-target)<=4
                        and abs((setting-target)-(internal-temp))<=1
                        and max(c["lower"],lo)<=setting<=min(c["upper"],hi)):
                    initial=setting-target
                if not self.bias_initialized and not c["observe"]:
                    self.bias=initial
                    self.bias_initialized=True
                # Slowly calibrate AC-room bias from independent reports. Do
                # not learn during a rapid room transient or use the immediate
                # AC reading as a setpoint. Allow learning with a large steady
                # error, since it may be caused by the very bias we estimate.
                recovery=self.return_guard.state["active"] and not c["observe"]
                recovery_margin=forecast(mode,target,temp,self.estimate.value,self.estimate.rate*60)
                # Do not recalibrate the plant bias during a comfort-return
                # transition. Freeze integral on a hold, not merely clear it.
                if (not recovery and not overshoot and c["basis"]=="internal" and internal is not None
                        and abs(self.estimate.rate)*60<=.15 and dt):
                    desired=clamp(internal-self.estimate.value,-6,6)
                    self.bias+=clamp((desired-self.bias)*(1-exp(-dt/1200)),-.3*dt/120,.3*dt/120)
                bias=initial if c["observe"] else self.bias
                result=pi(c,mode,target,adjusted,rh,internal,seed,max(c["lower"],lo),min(c["upper"],hi),
                          advance=0 if c["observe"] or (recovery and recovery_margin>=-BAND) else dt/120,bias=bias)
                native=profiles.quantize(c,a,unit,result["proposal"])
                result["proposal"]=profiles.celsius(native,unit)
                # Directional Schmitt margin reduces dithering around a native
                # quantisation boundary; does not cap large-error corrections.
                step_c=step/(1.8 if unit=="°F" else 1)
                if not c["native_step"]:
                    step_c=max(1,step_c)
                legal_current=profiles.celsius(profiles.quantize(c,a,unit,setting),unit)==setting
                if (c["basis"]!="direct" and abs(result["error"])<=1 and legal_current
                        and abs(result["raw_proposal"]-setting)<step_c/2+.10):
                    result["proposal"]=setting
                if recovery:
                    unguarded=result["proposal"]
                    limited,decision=self.return_guard.limit(mode,target,temp,self.estimate.value,
                       self.estimate.rate*60,setting,unguarded,step/(1.8 if unit=="°F" else 1),now,legal_current)
                    if limited is not None:
                        limited=profiles.celsius(profiles.quantize(c,a,unit,limited),unit)
                    decision["limited"]=limited
                    row["recovery"]=decision
                    if limited!=unguarded:
                        # Do not integrate against a deliberately suppressed output.
                        result["integral"]=self.integral
                    result["proposal"]=limited
                    if (decision["reason"]=="recovery_hold" and
                            now-self.return_guard.state["since"]>=600 and
                            abs(unguarded-setting)<=step_c and abs(temp-target)<=.3):
                        self.return_guard.state["active"]=False
                if overshoot and legal_current:
                    # At the minimum leave it there; otherwise take one native
                    # step towards minimum demand if PI would not reduce enough.
                    bound=lo if mode=="heat" else hi
                    minimum=profiles.celsius(profiles.quantize(c,a,unit,bound),unit)
                    softer=setting-signed(mode)*step/(1.8 if unit=="°F" else 1)
                    softer=profiles.celsius(profiles.quantize(c,a,unit,softer),unit)
                    current=result["proposal"]
                    if current is None or signed(mode)*(current-softer)>1e-6:
                        result["proposal"]=softer
                        result["integral"]=self.integral
                        if row.get("recovery"):
                            row["recovery"]["limited"]=softer
                    row["overshoot_minimum"]=minimum
                if not c["observe"]:
                    self.integral=result["integral"]
                    self.last_pi_report=report
                    self.deadline=(self.deadline+c["period"] if self.deadline and abs(tick-self.deadline)<=5 else tick+c["period"])
                row.update(result,reason="持续过冲 · 降低最低需求方向" if overshoot else "保持设温",
                           pi_advance_s=round(dt,2),ac_bias=round(bias,4))
                if result["proposal"] is not None and result["proposal"]!=setting:
                    if c["observe"] or self.temperature_guard.permits(now,result["proposal"]):
                        row["set_temperature"]=result["proposal"]
                    else:
                        row["temperature_isolated"]=result["proposal"]
                        row["reason"]="温度请求暂缓或隔离"
                        self.integral=seed
                else:
                    self.commands.pop("temperature",None)
                    if row.get("recovery",{}).get("reason") in ("coast_to_comfort","recovery_interval"):
                        row["reason"]="舒适目标已恢复 · 暂缓增强需求"
            else:
                row["reason"]="等待下一次 PI 采样"
        row.setdefault("ac_bias",round(self.bias,4))
        if row.get("regulating") and relaxed:
            # Same-state comfort reference, not a measured counterfactual or
            # electricity saving. For duration evidence insist on a real
            # directionally reduced HA setpoint relative to this reference.
            reference=pi(c,mode,base,adjusted,rh,internal,self.integral,max(c["lower"],lo),min(c["upper"],hi),
                         advance=0,bias=self.bias)
            comfort=profiles.celsius(profiles.quantize(c,a,unit,reference["proposal"]),unit)
            row["comfort_reference"]=comfort
            row["eco_effective"]=(comfort is not None and direction*(setting-comfort)>1e-5)
        if (power_allowed or shadow) and row.get("regulating"):
            guard=self.power_guard if power_allowed else self.shadow_guard
            bound=lo if mode=="heat" else hi
            minimum=profiles.celsius(profiles.quantize(c,a,unit,bound),unit)
            at_min=(minimum is not None and setting==minimum and "temperature" not in self.commands
                    and "set_temperature" not in row)
            if guard.consider_off(now,mode,proof,raw,target,temp,self.estimate.value,
                                  self.estimate.rate*60,report,at_min):
                if power_allowed:
                    row["power_off_permitted"]=True
                    row["set_hvac_mode"]="off"
                    row["reason"]="已达到最小设温需求"
                else:
                    row["suggest_hvac_mode"]="off"
        row["power_guard"]=self.power_guard.public()
        if row.get("regulating") and "set_hvac_mode" not in row and (c["fan"] if mode=="heat" else c["cool_fan"]):
            self.airflow(c,a,row,now)
        if c["observe"]:
            if "proposal" in row:
                row["preview"]=row["proposal"]
            for kind in ("temperature","fan_mode","hvac_mode"):
                if "set_"+kind in row:
                    row["suggest_"+kind]=row.pop("set_"+kind)
        return row

    def airflow(self,c,a,row,now):
        if not fan_mapping(c,a):
            row["fan_reason"]="风档映射不可用"
            row["fan_invalid"]=True
            return
        cur=next((k for k in LEVELS if c[k]==row["fan"]),None)
        previous=next((k for k in LEVELS if c[k]==self.fan_guard.state.get("expected")),None)
        gap=(row["target"]-row.get("control_temp",row["temp"]))*(1 if row["mode"]=="heat" else -1)
        level=fan_level(round(gap,3),self.stage or previous or cur,row["night"])
        cap="low" if row["night"] and c["night_low"] else c.get("cap","high")
        if LEVELS.index(level)>LEVELS.index(cap):
            level=cap
        if level!=self.stage:
            self.stage,self.since=level,now
        desired=c[level]
        row.update(fan_level=level,fan_target=desired,fan_feedback_issue=row["fan"]!=desired)
        urgent=row["night"] and (cur=="high" or (c["night_low"] and cur=="medium"))
        retry=self.fan_guard.state.get("expected")==desired
        if self.fan_guard.state["phase"]=="suspended":
            reason="风档安全状态异常 · 请核对"
            row["fan_invalid"]=True
        elif cur==level:
            reason="保持风档（HA回读非实机确认）"
        elif not self.fan_guard.permits(now,row["fan"],desired):
            reason="风档反馈不一致 · 等待120秒重发"
        elif not retry and not urgent and (now-self.since<119 or now<self.fan_until-1):
            reason="等待换档"
        else:
            row["set_fan_mode"]=desired
            reason="风档反馈不一致 · 重发目标风档" if retry else "夜间降档" if urgent else "调整风档"
        row["fan_guard"]=self.fan_guard.public()
        row["fan_reason"]=reason
