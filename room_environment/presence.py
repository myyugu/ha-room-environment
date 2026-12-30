"""Conservative occupancy fusion. A motion event is not continuous presence."""
from datetime import datetime
import re


def kind(s):
    eid=s.get("entity_id","")
    domain=eid.partition(".")[0]
    dc=s.get("attributes",{}).get("device_class")
    if domain=="person":
        return "person"
    if domain=="binary_sensor" and dc is None:
        return "manual"
    if domain=="binary_sensor" and dc in ("occupancy","presence","motion"):
        return "binary"
    if domain=="event" and dc=="motion":
        return "event"
    if domain=="sensor" and re.search(r"(?:^|_)no_motion_duration(?:_p_\d+_\d+)?$",eid):
        return "duration"
    return None


def sources(config):
    value=config.get("occupancy",[])
    return ([value] if value else []) if isinstance(value,str) else value


def paired_sources(states):
    """Pair MIoT properties with their event only when the exact device stem matches."""
    stems={}
    for eid,s in states.items():
        if kind(s)=="duration":
            stem=eid.split(".",1)[1].split("_no_motion_duration")[0]
            stems[stem]=eid
    pairs={}
    for eid,s in states.items():
        if kind(s)=="event" and "_motion_detected_e_" in eid:
            stem=eid.split(".",1)[1].split("_motion_detected_e_")[0]
            if stem in stems:
                pairs[eid]=stems[stem]
    return pairs


def stamp(text,now):
    try:
        t=datetime.fromisoformat(text)
        if t.tzinfo is None:
            return None
        v=t.timestamp()
        return min(v,now) if v<=now+10 else None
    except (ValueError,TypeError,OverflowError):
        return None


def duration_start(s,now):
    """Recover last possible motion from a duration milestone, not a polling timestamp."""
    value=str(s.get("state","")).strip()
    t=stamp(s.get("last_changed"),now)
    if t is None:
        return None
    m=re.fullmatch(r"(\d{1,3})(?:\s*[~～-]\s*\d{1,3})?\s*(?:minutes?|分钟(?:以上)?(?:无人移动)?)",value,re.I)
    if not m or not 1<=int(m[1])<=180:
        return None
    return t-int(m[1])*60


def fuse(ids,states,now,pairs):
    """Any positive wins. An unknown blocks vacancy. Latest vacancy wins otherwise."""
    if not ids:
        return "unknown",None,"未绑定"
    starts=[]
    missing=False
    active=False
    for eid in ids:
        s=states.get(eid,{})
        typ=kind(s)
        value=s.get("state")
        t=None
        if typ=="person":
            if value=="home":
                active=True
                continue
            if value=="not_home":
                t=stamp(s.get("last_changed"),now)
        elif typ in ("binary","manual"):
            if value=="on":
                active=True
                continue
            if value=="off":
                t=stamp(s.get("last_changed") or s.get("last_updated"),now)
        elif typ=="event":
            t=stamp(value,now)
            # An old or delayed duration reading must never overrule newer motion.
            if t is not None and now-t<=86400 and eid in pairs:
                aux=duration_start(states[pairs[eid]],now)
                if aux is not None and aux>t+90:
                    t=aux
        elif typ=="duration":
            t=duration_start(s,now)
        if t is None or now-t>86400:
            missing=True
        elif typ=="event" and now-t<120:
            active=True
        else:
            starts.append(t)
    if active:
        return "on",None,"检测到活动"
    if missing or not starts:
        return "unknown",None,"信号缺失或过期"
    return "off",max(starts),"未检测到活动"
