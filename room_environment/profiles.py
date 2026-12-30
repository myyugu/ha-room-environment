"""2.0 policy. Temperatures in prefs, reports and PI are always Celsius.
Only the HA adapter deals with device-native units and quantisation.
"""
import math
import re
from functools import lru_cache
from datetime import datetime, timedelta

EXTRA = dict(opening="",outdoor="",observe=False, basis="internal", comfort=True, native_step=False,
             cool_fan=False, night_low=False, custom_fan=False, fan_delay=5, power_coast=False, power_coast_verified=False,
             eco_policy="slider", away_minutes=40, setback=1., plan=[],
             period=120, limit=3., max_offset=0., lower=16., upper=30., min_interval=0)
NEW = dict(observe=True, comfort=False, native_step=True, min_interval=60, kp=1.4, ki=.3, limit=3.)


def validate(c):
    if not isinstance(c["opening"],str):
        raise ValueError("请重新选择门窗")
    for k in ("observe","comfort","native_step","cool_fan","night_low","custom_fan","power_coast","power_coast_verified"):
        if type(c[k]) is not bool:
            raise ValueError("开关无效")
    if c["power_coast_verified"] or c["power_coast"]:
        raise ValueError("正式版不支持自动启停")
    if c["basis"] not in ("internal","target","direct") or c["eco_policy"] not in ("slider","custom","deep"):
        raise ValueError("控制方式无效")
    for k,lo,hi in (("fan_delay",2,60),("away_minutes",1,720),("setback",0,6),
                    ("period",60,600),("limit",0,10),("max_offset",0,30),
                    ("lower",16,30),("upper",16,30),("min_interval",0,1800)):
        if type(c[k]) not in (int,float) or not lo<=c[k]<=hi:
            raise ValueError("参数超出范围 "+k)
    if c["lower"]>=c["upper"] or c["period"]%60:
        raise ValueError("核对设温范围与采样周期")
    plan=c["plan"]
    if not isinstance(plan,list) or len(plan)>32:
        raise ValueError("计划最多 32 条")
    seen=set()
    for p in plan:
        if (not isinstance(p,dict) or set(p)!={"days","at","heat","cool","eco","cap"}
                or not isinstance(p["at"],str) or not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]",p["at"])
                or not isinstance(p["days"],list) or not 1<=len(p["days"])<=7
                or p["cap"] not in ("low","medium","high")
                or any(type(p[k]) not in (int,float) or not a<=p[k]<=b
                       for k,a,b in (("heat",16,28),("cool",16,30),("eco",0,100)))):
            raise ValueError("请检查计划时间、星期和目标")
        for d in p["days"]:
            if type(d) is not int or not 0<=d<=6 or (d,p["at"]) in seen:
                raise ValueError("星期无效或计划时间重复")
            seen.add((d,p["at"]))


def next_wall_time(local,at):
    """Resolve an HA-local time. Do not silently shift a nonexistent DST time."""
    wanted=datetime.strptime(at,"%H:%M").time()
    for day in (local.date(),local.date()+timedelta(days=1)):
        candidate=datetime.combine(day,wanted,local.tzinfo)
        for fold in (0,1):
            stamp=candidate.replace(fold=fold).timestamp()
            if stamp>local.timestamp() and datetime.fromtimestamp(stamp,local.tzinfo).time()==wanted:
                return int(stamp)
        if day>local.date() or wanted>local.time():
            break
    raise ValueError("时间无效")


def slot(c,local):
    """Resolve the weekly plan on the HA timeline, including repeated wall times."""
    if not c["plan"]:
        return None,None
    now=local.timestamp()
    events=[]
    for p in c["plan"]:
        for day in p["days"]:
            delta=(day-local.weekday())%7
            for offset in (delta-7,delta,delta+7):
                date=local.date()+timedelta(days=offset)
                events.append((_start(date,p["at"],local.tzinfo),date,p["at"],p))
    events.sort(key=lambda e:e[:3])
    i=next(i for i,event in enumerate(events) if event[0]>now)
    return events[i-1][3],events[i][0]


@lru_cache(maxsize=4096)
def _start(day,at,zone):
    """Once on fall-back. Fold skipped starts into the first real minute in spring."""
    wall=datetime.combine(day,datetime.strptime(at,"%H:%M").time())
    for _ in range(1441):
        stamp=int(wall.replace(tzinfo=zone,fold=0).timestamp())
        if datetime.fromtimestamp(stamp,zone).replace(tzinfo=None)==wall:
            return stamp
        wall+=timedelta(minutes=1)
    raise ValueError("时间无效")


def effective(c,local):
    p,_=slot(c,local)
    if p:
        c=dict(c,heat=p["heat"],cool=p["cool"],eco=p["eco"],cap=p["cap"],slot=p["at"])
    override=c.get("_override")
    if override and local.timestamp()<override["until"]:
        c=dict(c,**{override["mode"]:override["value"]})
    return c


def savings(c,minutes):
    if minutes is None or not c["eco"]:
        return 0
    if c["eco_policy"]=="custom":
        return c["setback"] if minutes>=c["away_minutes"] else 0
    k=c["eco"]
    if minutes<60-.4*k:
        return 0
    return k*.02+(2 if c["eco_policy"]=="deep" and minutes>=120 else 0)


def celsius(v,unit):
    if isinstance(v,bool):
        return None
    try:
        n=float(v)
    except (ValueError,TypeError,OverflowError):
        return None
    if not math.isfinite(n):
        return None
    if unit=="°F":
        return round((n-32)/1.8,6)
    return round(n,6) if unit=="°C" else None


def native(v,unit):
    return round(v*1.8+32,5) if unit=="°F" else v


# HA ClimateEntityFeature values. Some older adapters omit supported_features.
TARGET_TEMPERATURE=1
FAN_MODE=8


def supports(attrs,feature):
    flags=attrs.get("supported_features")
    return flags is None or (type(flags) is int and flags>=0 and bool(flags & feature))


def climate(attrs,unit):
    if unit not in ("°C","°F") or attrs.get("temperature_unit",unit)!=unit:
        return {}
    a=dict(attrs)
    for k in ("current_temperature","temperature","min_temp","max_temp"):
        a[k]=celsius(attrs.get(k),unit)
    return a


def quantize(c,a,unit,proposed):
    """Align to min_temp + N * step, never round beyond either limit."""
    if not supports(a,TARGET_TEMPERATURE):
        return None
    try:
        step=float(a.get("target_temp_step",1))
        lo,hi=a["min_temp"],a["max_temp"]
        if not (0.01<=step<=5 and lo<hi and -50<=lo<=80 and -50<=hi<=80):
            return None
        origin=native(lo,unit)
        first=math.ceil((native(max(lo,c["lower"]),unit)-origin)/step-1e-7)
        last=math.floor((native(min(hi,c["upper"]),unit)-origin)/step+1e-7)
        if first>last:
            return None
        pos=math.floor((native(proposed,unit)-origin)/step+.50000001)
        return round(origin+step*max(first,min(last,pos)),5)
    except (TypeError,ValueError,KeyError,OverflowError):
        return None
