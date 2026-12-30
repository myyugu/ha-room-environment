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
    if unit=="°C" and a.get("unit_of_measurement")=="°F":
        return a.get("device_class") in (None,"temperature")
    if a.get("unit_of_measurement")!=unit:
        return False
    if unit=="°C":
        return a.get("device_class") in (None,"temperature")
    return unit=="%" and a.get("device_class")=="humidity"


CLIMATE_TEMPLATE="""{% set ns=namespace(rows=[]) %}
{% for id in ids %}{% set s=states[id] %}
{% if s is not none %}
{% set ns.rows=ns.rows+[dict(id=id,mode=s.state,fan=s.attributes.get('fan_mode'),target=s.attributes.get('temperature'),action=s.attributes.get('hvac_action'),context=s.context.id,reported=s.last_reported.isoformat(),updated=s.last_updated.isoformat())] %}
{% endif %}{% endfor %}{{ dict(at=now().isoformat(),rows=ns.rows)|to_json }}"""

def climate_batch(call,ids,states,clock):
    """Corroborate HA REST via state-machine template, never claim device-origin ACK."""
    if not ids:
        return states
    result=states.copy()
    try:
        data=call("template",{"template":CLIMATE_TEMPLATE,"variables":{"ids":sorted(ids)}})
        at=stamp(data["at"])
        if at is None or abs(clock()-at)>10:
            raise ValueError("clock")
        rows={r["id"]:r for r in data["rows"]}
        if len(rows)!=len(data["rows"]) or set(rows)-set(ids):
            raise ValueError("entity list")
    except Exception:
        rows={}
    for eid in ids:
        rest=states.get(eid,{})
        raw=rows.get(eid)
        a=rest.get("attributes",{})
        ctx=rest.get("context")
        proof=None
        if isinstance(raw,dict) and isinstance(ctx,dict):
            reported,updated=stamp(raw.get("reported")),stamp(raw.get("updated"))
            previous=stamp(rest.get("last_reported"))
            if (reported is not None and updated is not None and updated<=reported
                    and (previous is None or reported>=previous) and -10<=clock()-reported<=MAX_AGE
                    and isinstance(raw.get("context"),str) and raw["context"]
                    and raw["context"]==ctx.get("id") and rest.get("state")==raw.get("mode")
                    and a.get("fan_mode")==raw.get("fan") and a.get("temperature")==raw.get("target")
                    and a.get("hvac_action")==raw.get("action")):
                proof=dict(reported=reported,context=raw["context"],mode=raw["mode"],
                           fan=raw["fan"],target=raw["target"],action=raw["action"])
        result[eid]=dict(rest,ac_diagnostic=proof)
    return result

def batch(call,rooms,states,clock):
    """Overlay only the bound measurement channels. Missing proof never becomes a new report."""
    ids=sorted({c[k] for c in rooms.values() for k in ("temp","rh","outdoor") if c.get(k)})
    climate_ids={c["ac"] for c in rooms.values() if c.get("ac")}
    if not ids:
        return climate_batch(call,climate_ids,states,clock)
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
    return climate_batch(call,climate_ids,result,clock)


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
                if d["unit"]=="°F":
                    value=round((value-32)/1.8,6)
                if not isfinite(value) or not lo<=value<=hi:
                    raise ValueError
                return value,dict(d,issue=None)
            except (ValueError,TypeError,OverflowError):
                issue="数值无效或越界"
    return None,dict(d,issue=issue)


def usable_at(row,now):
    required=["temp","rh"] if row.get("requires_rh",row["mode"]=="cool") else ["temp"]
    for key in required:
        d=row["sensors"][key]
        t=stamp(d.get("reported"))
        if d.get("issue") or t is None or not -FUTURE<=now-t<=MAX_AGE:
            return False
    return True
