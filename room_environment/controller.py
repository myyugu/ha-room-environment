"""Per-room PI and heating airflow policy. No credentials or HA I/O here."""
from datetime import datetime, time
from math import floor, isfinite
import re
from presence import fuse, kind, paired_sources, sources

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
        if unit and states[eid]["attributes"].get("unit_of_measurement") != unit:
            raise ValueError("传感器单位不匹配 "+unit)
    if cfg["night"]==cfg["morning"] or not all(re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d",cfg[k])
                                                for k in ("night","morning")):
        raise ValueError("请设置不同的夜间开始和结束时间")
    if cfg["fan"] and not fan_mapping(cfg,states[cfg["ac"]]["attributes"]):
        raise ValueError("请核对空调支持的三个不同固定风档及当前风档")


def fan_mapping(c,a):
    names=[c[k] for k in ("low","medium","high")]
    modes=a.get("fan_modes") or []
    return (isinstance(modes,list) and len(set(names))==3 and a.get("fan_mode") in modes
            and all(n and n in modes and n.lower() not in ("off","auto","on","unknown","unavailable")
                    for n in names))


def fresh(s,now):
    try:
        t=datetime.fromisoformat(s.get("last_reported") or s["last_updated"]).timestamp()
        return -10 <= now-t <= 1800
    except (KeyError,ValueError,TypeError,AttributeError):
        return False


def sense(s,now,unit,lo,hi):
    if fresh(s,now) and s.get("attributes",{}).get("unit_of_measurement")==unit:
        return num(s.get("state"),lo,hi)


def pi(c,mode,target,temp,rh,internal,integral,lo,hi):
    correction = sum(d for h,d in ((60,.5),(70,.3),(75,.3),(80,.4))
                     if mode=="cool" and rh>h)
    err=round(target-temp-correction,4)
    integral=round(max(-3,min(3,integral+err)),4)
    output=round(c["kp"]*err+c["ki"]*integral,5)
    offset=sum(output>=x for x in (-.8,-.2,.8,1.5))-2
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
        self.since=self.fan_until=self.hold=self.fan_hold=0
        self.pending={}
        self.previous={}
        self.faults=set()

    def feedback(self,now,values):
        for kind,value in values.items():
            if kind in self.pending:
                expected,sent=self.pending[kind]
                if expected==value:
                    del self.pending[kind]
                elif now-sent>=180:
                    self.faults.add(kind)
                    del self.pending[kind]
            elif kind in self.previous and value!=self.previous[kind] and value is not None:
                if kind=="temperature":
                    self.hold=now+3600
                    self.integral=0
                else:
                    self.fan_hold=now+1800
        self.previous=values

    def evaluate(self,c,states,local):
        now=local.timestamp()
        ac=states.get(c["ac"],{})
        a=ac.get("attributes",{})
        mode=ac.get("state","missing")
        temp=sense(states.get(c["temp"]),now,"°C",5,40)
        rh=sense(states.get(c["rh"]),now,"%",0,100)
        ids=sources(c)
        presence,last_motion,signal=fuse(ids,states,now,paired_sources(states) if ids else {})
        setting=num(a.get("temperature"),10,40)
        internal=num(a.get("current_temperature"),5,45)
        current=a.get("fan_mode")
        row=dict(time=int(now),temp=temp,rh=rh,mode=mode,setting=setting,internal=internal,
                 presence=presence,signal=signal,source_count=len(ids),fan=current,
                 night=quiet(c,local),reason="等待采样",
                 fan_reason="未启用",eco=False,target=None)
        if not c["enabled"] or mode not in ("heat","cool"):
            self.__init__()
            return dict(row,reason="已暂停" if not c["enabled"] else "等待制热或制冷")
        if self.last is not None and not 0<=now-self.last<=155:
            self.vacant=self.stage=None
            self.integral=0
        if mode!=self.mode:
            self.previous.clear()
            self.pending.clear()
            self.integral=self.deadline=0
            self.stage=None
        self.last,self.mode=now,mode
        self.feedback(now,dict(temperature=setting,fan_mode=current))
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
        row.update(target=target,eco=target!=base)
        if target!=self.target:
            if self.target is not None and not eco:
                self.deadline=0
            self.target,self.integral,self.stage=target,0,None
        lo=num(a.get("min_temp"),10,35)
        hi=num(a.get("max_temp"),15,40)
        step=num(a.get("target_temp_step",1),.1,1)
        if temp is None or (mode=="cool" and rh is None):
            self.integral=0
            self.stage=None
            return dict(row,reason="温度无效或过期" if temp is None else "制冷需有效湿度")
        if (None in (setting,internal,lo,hi,step) or not lo<=setting<=hi
                or max(16,lo)>min(30,hi) or abs(1/step-round(1/step))>.0001):
            return dict(row,reason="核对空调内温、设温和步长")
        if "temperature" in self.faults:
            return dict(row,reason="调温回读失败，暂停后再启用")
        if now<self.hold:
            if c["fan"] and mode=="heat" and row["night"] and current==c["high"]:
                self.airflow(c,a,row,now)
            return dict(row,reason="手动调温优先")
        if "temperature" in self.pending:
            row["reason"]="等待温度回读"
        elif now>=self.deadline-1:
            result=pi(c,mode,target,temp,rh,internal,self.integral,max(16,lo),min(30,hi))
            self.integral=result["integral"]
            self.deadline=now+120
            row.update(result,reason="保持设温")
            if result["proposal"]!=setting:
                row["set_temperature"]=result["proposal"]
        else:
            row["reason"]="等待下一次 PI 采样"
        if c["fan"] and mode=="heat":
            self.airflow(c,a,row,now)
        return row

    def airflow(self,c,a,row,now):
        if not fan_mapping(c,a):
            row["fan_reason"]="风档映射不可用"
            return
        cur=next((k for k in ("low","medium","high") if c[k]==row["fan"]),None)
        level=fan_level(round(row["target"]-row["temp"],3),cur,row["night"])
        if level!=self.stage:
            self.stage,self.since=level,now
        row["fan_level"]=level
        urgent=row["night"] and cur=="high"
        if "fan_mode" in self.faults:
            reason="调风回读失败"
        elif "fan_mode" in self.pending:
            reason="等待风档回读"
        elif cur==level:
            reason="保持风档"
        elif not urgent and now<self.fan_hold:
            reason="手动调风优先"
        elif not urgent and (now-self.since<119 or now<self.fan_until-1):
            reason="等待换档"
        else:
            row["set_fan_mode"]=c[level]
            reason="夜间降档" if urgent else "调整风档"
        row["fan_reason"]=reason
