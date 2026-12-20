"""Per-room PI and heating airflow policy. No credentials or HA I/O here."""
from datetime import datetime, time
from math import floor, isfinite
import re
from presence import fuse, kind, paired_sources, sources
from sampling import read, measurement, MAX_AGE

DEFAULT = dict(name="", ac="", temp="", rh="", occupancy=[], night_guard=True, enabled=True,
               heat=20., cool=26., humidity=55, eco=0, kp=1., ki=.5,
               fan=False, low="", medium="", high="", night="22:00", morning="07:00")


def num(v, lo=-100, hi=100):
    try:
        n = float(v)
        return n if isfinite(n) and lo <= n <= hi else None
    except (TypeError, ValueError):
        return None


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
                               ("rh","sensor","%")):
        eid=cfg[key]
        if not eid and key in ("occupancy","rh"):
            continue
        if not re.fullmatch(domain+r"\.[a-z0-9_]+",eid) or eid not in states:
            raise ValueError("请绑定有效实体 "+key)
        if unit and not measurement(states[eid]["attributes"],unit):
            raise ValueError("请核对传感器类别和单位 "+unit)
    if cfg["night"]==cfg["morning"] or not all(re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d",cfg[k])
                                                for k in ("night","morning")):
        raise ValueError("请设置不同的夜间开始和结束时间")
    if cfg["fan"] and not fan_mapping(cfg,states[cfg["ac"]]["attributes"]):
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


def fan_mapping(c,a):
    modes=a.get("fan_modes")
    choices=fan_choices(a)
    return (isinstance(modes,list) and a.get("fan_mode") in modes
            and all(c[k] in choices[k] for k in LEVELS))


def pi(c,mode,target,temp,rh,internal,integral,lo,hi):
    correction = sum(d for h,d in ((60,.5),(70,.3),(75,.3),(80,.4))
                     if mode=="cool" and rh>h)
    err=round(target-temp-correction,4)
    integral=round(max(-3,min(3,integral+err)),4)
    output=round(c["kp"]*err+c["ki"]*integral,5)
    offset=sum(output>=x for x in (-.8,-.2,.8,1.5))-2
    if mode=="heat" and output<=-1.8:
        offset=-3-floor(round(-1.8-output,5))
    proposal=max(lo,min(hi,floor(internal+offset+.5)))
    return dict(error=err,integral=integral,output=output,offset=offset,proposal=proposal)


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

    def reconfigure(self,old,new):
        # Same running AC. Keep in-flight confirmations for unchanged channels.
        if any(old[k]!=new[k] for k in ("temp","kp","ki")) or (
                self.mode=="cool" and old["rh"]!=new["rh"]):
            self.integral=self.deadline=0
        if old["occupancy"]!=new["occupancy"]:
            self.vacant=None
            self.vacancy_floor=0
        if any(old[k]!=new[k] for k in (*LEVELS,"fan","temp","night","morning")):
            self.stage=None
        if not new["fan"]:
            self.commands.pop("fan_mode",None)

    def record(self,row,kind,value,now,error=None):
        previous=self.commands.get(kind,{})
        attempt=previous.get("attempt",0)+1
        before=row.get("setting" if kind=="temperature" else "fan")
        cmd=dict(before=before,expected=value,at=now,attempt=attempt,phase="pending")
        if kind=="temperature" and row.get("eco"):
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
            value=values.get(kind)
            elapsed=max(0,now-cmd["at"])
            if value==cmd["expected"]:
                cmd["phase"]="recovered" if "error" in cmd or cmd["attempt"]>1 else "confirmed"
                del self.commands[kind]
            elif cmd["before"] is not None and value is not None and value!=cmd["before"]:
                # A third value invalidates the old request. Re-evaluate on the normal schedule.
                cmd["phase"]="changed"
                del self.commands[kind]
            elif cmd["phase"]=="pending" and elapsed>=180:
                self.fail(cmd,now,"回读失败，超时")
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

    def evaluate(self,c,states,local,monotonic=None):
        now=local.timestamp()
        tick=now if monotonic is None else monotonic
        ac=states.get(c["ac"],{})
        a=ac.get("attributes",{})
        mode=ac.get("state","missing")
        temp,td=read(states,c["temp"],now,"°C",5,40)
        rh,hd=read(states,c["rh"],now,"%",0,100)
        ids=sources(c)
        presence,last_motion,signal=fuse(ids,states,now,paired_sources(states) if ids else {})
        setting=num(a.get("temperature"),10,40)
        internal=num(a.get("current_temperature"),5,45)
        current=a.get("fan_mode")
        row=dict(time=int(now),temp=temp,rh=rh,mode=mode,setting=setting,internal=internal,
                 sensors=dict(temp=td,rh=hd),hvac_action=a.get("hvac_action","unsupported"),
                 humidity_warning=bool(c["rh"] and hd.get("issue")),
                 presence=presence,signal=signal,source_count=len(ids),fan=current,
                 night=quiet(c,local),reason="等待采样",
                 fan_reason="未启用",eco=False,target=None)
        if c["enabled"] and mode in ("missing","unavailable","unknown"):
            self.stage=None
            return dict(row,reason="空调不可用，暂停输出",fan_reason="等待空调恢复",frozen=True)
        if not c["enabled"] or mode not in ("heat","cool"):
            self.__init__()
            return dict(row,reason="已暂停" if not c["enabled"] else "等待制热或制冷")
        if self.last is not None and not 0<=now-self.last<=155:
            self.vacant=self.stage=None
        if self.last_valid is not None and not 0<=now-self.last_valid<=MAX_AGE:
            self.integral=self.deadline=0
        if mode!=self.mode:
            self.commands.clear()
            self.integral=self.deadline=0
            self.stage=None
        self.last,self.mode=now,mode
        self.feedback(now,dict(temperature=setting,fan_mode=current),row)
        protected=bool(row["night"] and c.get("night_guard",True))
        row["protected"]=protected
        if presence!="off" or protected:
            self.vacant=None
            self.vacancy_floor=now if protected or presence=="unknown" else 0
        else:
            self.vacant=max(last_motion,self.vacant or 0,self.vacancy_floor)
        row["inactive_min"]=int((now-self.vacant)/60) if self.vacant is not None else None
        k=c["eco"]
        eco=k>0 and self.vacant is not None and now-self.vacant>=(60-.4*k)*60
        base=c[mode]
        target=round(max(16,min(30,base+((-1 if mode=="heat" else 1)*k*.02 if eco else 0))),2)
        row.update(target=target,base=base,eco=target!=base)
        if temp is None or (mode=="cool" and rh is None):
            self.stage=None
            bad=td if temp is None else hd
            if bad["issue"]=="超过30分钟未报告":
                self.integral=self.deadline=0
            return dict(row,reason=("温度" if temp is None else "制冷湿度")+" · "+bad["issue"],
                        fan_reason="等待有效温度" if mode=="heat" and c["fan"] else "未启用",
                        frozen=True,integral=self.integral)
        self.last_valid=now
        if target!=self.target:
            if self.target is not None and not eco:
                self.deadline=0
            self.target,self.integral,self.stage=target,0,None
        lo=num(a.get("min_temp"),10,35)
        hi=num(a.get("max_temp"),15,40)
        step=num(a.get("target_temp_step",1),.1,1)
        waiting=self.waiting("temperature",now)
        if (None in (setting,internal,lo,hi,step) or not lo<=setting<=hi
                or max(16,lo)>min(30,hi) or abs(1/step-round(1/step))>.0001):
            row["reason"]="核对空调内温、设温和步长"
        else:
            row["regulating"]=True
            if waiting:
                row["reason"]=waiting
            elif tick>=self.deadline-2:
                result=pi(c,mode,target,temp,rh,internal,self.integral,max(16,lo),min(30,hi))
                self.integral=result["integral"]
                self.deadline=(self.deadline+120 if self.deadline and abs(tick-self.deadline)<=5 else tick+120)
                row.update(result,reason="保持设温")
                if result["proposal"]!=setting:
                    row["set_temperature"]=result["proposal"]
                else:
                    self.commands.pop("temperature",None)
            else:
                row["reason"]="等待下一次 PI 采样"
        if c["fan"] and mode=="heat":
            self.airflow(c,a,row,now)
        return row

    def airflow(self,c,a,row,now):
        if not fan_mapping(c,a):
            row["fan_reason"]="风档映射不可用"
            row["fan_invalid"]=True
            return
        cur=next((k for k in ("low","medium","high") if c[k]==row["fan"]),None)
        level=fan_level(round(row["target"]-row["temp"],3),cur,row["night"])
        if level!=self.stage:
            self.stage,self.since=level,now
        row["fan_level"]=level
        urgent=row["night"] and cur=="high"
        waiting=self.waiting("fan_mode",now)
        if cur==level and self.commands.get("fan_mode",{}).get("phase")!="pending":
            self.commands.pop("fan_mode",None)
            reason="保持风档"
        elif waiting:
            reason=waiting
        elif not urgent and (now-self.since<119 or now<self.fan_until-1):
            reason="等待换档"
        else:
            row["set_fan_mode"]=c[level]
            reason="夜间降档" if urgent else "调整风档"
        row["fan_reason"]=reason
