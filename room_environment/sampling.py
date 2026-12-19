"""Read HA's actual state properties, independently of cached REST serialization."""
from datetime import datetime
from math import isfinite

TEMPLATE="""{% set ns = namespace(rows=[]) %}
{% for id in ids %}
{% set s = states[id] %}
{% if s is none %}
{% set ns.rows = ns.rows + [dict(id=id, missing=true)] %}
{% else %}
{% set ns.rows = ns.rows + [dict(id=id, value=s.state, unit=s.attributes.get('unit_of_measurement'), kind=s.attributes.get('device_class'), updated=s.last_updated.isoformat(), reported=s.last_reported.isoformat())] %}
{% endif %}
{% endfor %}
{{ dict(at=now().isoformat(), rows=ns.rows) | to_json }}"""
MAX_AGE=1800
FUTURE=10


def stamp(text):
    try:
        t=datetime.fromisoformat(text)
        if t.tzinfo is not None:
            return t.timestamp()
    except (ValueError,TypeError,OverflowError,OSError):
        pass
    return None


def measurement(a,unit):
    if a.get("unit_of_measurement")!=unit:
        return False
    if unit=="°C":
        return a.get("device_class") in (None,"temperature")
    return unit=="%" and a.get("device_class")=="humidity"


def batch(call,rooms,states,clock):
    """Overlay only the bound measurement channels. Missing proof never becomes a new report."""
    ids=sorted({c[k] for c in rooms.values() for k in ("temp","rh") if c[k]})
    if not ids:
        return states
    try:
        data=call("template",{"template":TEMPLATE,"variables":{"ids":ids}})
        at=stamp(data["at"])
        if at is None or abs(clock()-at)>10:
            raise ValueError("clock")
        live={r["id"]:r for r in data["rows"]}
        if len(live)!=len(data["rows"]) or set(live)-set(ids):
            raise ValueError("entity list")
        error=None
    except Exception as exc:
        live={}
        error="模板核验失败 · "+type(exc).__name__
    result=states.copy()
    for eid in ids:
        rest=states.get(eid,{})
        raw=live.get(eid,{})
        d=dict(rest_reported=rest.get("last_reported"),rest_updated=rest.get("last_updated"),
               rest_value=rest.get("state"),reported=raw.get("reported"),updated=raw.get("updated"),
               source="HA last_reported",device_sample=None)
        attrs=rest.get("attributes",{})
        issue=error
        if not issue:
            if not rest or raw.get("missing") or not raw:
                issue="缺少实体"
            elif raw.get("value") in (None,"unknown","unavailable"):
                issue="实体不可用"
            elif (rest.get("state")!=raw["value"] or attrs.get("unit_of_measurement")!=raw.get("unit")
                    or attrs.get("device_class")!=raw.get("kind")):
                issue="同轮读数不一致"
            else:
                report=stamp(raw.get("reported"))
                updated=stamp(raw.get("updated"))
                previous=stamp(rest.get("last_reported"))
                d["rest_delta_s"]=round(report-previous,2) if None not in (report,previous) else None
                if report is None or updated is None:
                    issue="报告时间缺失或无效"
                elif updated>report or (previous is not None and report<previous):
                    issue="报告时间倒退"
        d["issue"]=issue
        result[eid]=dict(rest,last_reported=raw.get("reported"),diagnostic=d)
    return result


def read(states,eid,now,unit,lo,hi):
    s=states.get(eid,{})
    d=dict(s.get("diagnostic",{}))
    d.update(value=s.get("state"),reported=s.get("last_reported"),
             unit=s.get("attributes",{}).get("unit_of_measurement"))
    when=stamp(d["reported"])
    d["age_s"]=round(now-when,2) if when is not None else None
    issue=d.get("issue")
    if not eid:
        issue="未绑定"
    elif not s:
        issue="缺少实体"
    elif not issue:
        if s.get("state") in (None,"unknown","unavailable"):
            issue="实体不可用"
        elif not measurement(s.get("attributes",{}),unit):
            issue="单位或类别错误"
        elif when is None:
            issue="报告时间缺失或无效"
        elif now-when < -FUTURE:
            issue="报告时间超前"
        elif now-when>MAX_AGE:
            issue="超过30分钟未报告"
        else:
            try:
                value=float(s["state"])
                if not isfinite(value) or not lo<=value<=hi:
                    raise ValueError
                return value,dict(d,issue=None)
            except (ValueError,TypeError,OverflowError):
                issue="数值无效或越界"
    return None,dict(d,issue=issue)


def usable_at(row,now):
    required=["temp","rh"] if row["mode"]=="cool" else ["temp"]
    for key in required:
        d=row["sensors"][key]
        t=stamp(d.get("reported"))
        if d.get("issue") or t is None or not -FUTURE<=now-t<=MAX_AGE:
            return False
    return True
