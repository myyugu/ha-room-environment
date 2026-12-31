"""Standalone HAOS app. All persistent state stays in the app's /data."""
import http.client
import json
import os
import re
import sqlite3
import threading
import time
from contextlib import ExitStack
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

import sampling
import profiles
from controller import opening, fixed_candidate
from eco import Ledger
from controller import Room, DEFAULT, check, quiet, measurement, fan_choices, fan_mapping
from guards import TemperatureGuard, FanGuard, ReturnGuard, CoastGuard, safe_action, forecast, signed, MIN_ON, MIN_OVER, MAX_GAP, BAND, healthy, reported_unprotected
from presence import kind, paired_sources, sources

HERE=Path(__file__).parent
ALLOWED="172.30.32.2"
FILES={"/i18n.js":("i18n.js","text/javascript"),"/":("index.html","text/html"),"/ui.js":("ui.js","text/javascript"),
       "/style.css":("style.css","text/css")}


class DispatchCancelled(Exception):
    """No HTTP service request was written."""


def api(path,body=None,*,dispatch=None):
    if path.startswith("services/") and path not in ("services/climate/set_temperature","services/climate/set_fan_mode"):
        raise ValueError("Stable release permits only temperature and fan service writes")
    conn=http.client.HTTPConnection("supervisor",80,timeout=6)
    try:
        headers={"Authorization":"Bearer "+os.environ["SUPERVISOR_TOKEN"],
                 "Content-Type":"application/json"}
        args=("GET" if body is None else "POST","/core/api/"+path,
              None if body is None else json.dumps(body).encode(),headers)
        if path.startswith("services/"):
            if dispatch is None:
                raise ValueError("service writes require a dispatch gate")
            # DNS and connect are cancellable preparation. Never reconnect inside
            # the write gate. HTTPConnection.request writes headers and body.
            conn.connect()
            conn.auto_open=False
            dispatch(lambda: conn.request(*args))
        else:
            conn.request(*args)
        res=conn.getresponse()
        if res.status not in (200,201):
            raise RuntimeError("HA HTTP "+str(res.status))
        return json.loads(res.read())
    finally:
        conn.close()


def entities(rows):
    return {s["entity_id"]:s for s in rows
            if s["entity_id"].startswith(("sensor.","climate.")) or kind(s) or opening(s)}


def inventory(states,unit_system="°C"):
    options=[]
    pairs=paired_sources(states)
    paired=set(pairs.values())
    for eid,s in sorted(states.items()):
        a=s.get("attributes",{})
        unit=next((u for u in ("°C","%") if measurement(a,u)),None)
        domain=eid.split(".")[0]
        typ=kind(s)
        if not opening(s) and not typ and domain!="climate" and (domain!="sensor" or unit not in ("°C","%")):
            continue
        cap=None
        if domain=="climate":
            attrs=profiles.climate(a,unit_system)
            modes=a.get("hvac_modes")
            fan=a.get("fan_modes")
            cap=dict(internal=5<=attrs.get("current_temperature")<=45 if attrs.get("current_temperature") is not None else False,
                     modes=modes if isinstance(modes,list) else [],
                     low=a.get("min_temp"),high=a.get("max_temp"),step=a.get("target_temp_step"),
                     setting=a.get("temperature"),current=s.get("state"),
                     ready=profiles.quantize(DEFAULT,attrs,unit_system,20) is not None
                           and attrs.get("temperature") is not None,
                     speeds=[v for v in fan if fixed_candidate(v)] if isinstance(fan,list) else [],
                     fan_read=a.get("fan_mode") is not None and profiles.supports(a,profiles.FAN_MODE))
        options.append(dict(id=eid,cap=cap,opening=opening(s),native_unit=a.get("unit_of_measurement"),name=a.get("friendly_name",eid),unit=unit,kind=typ,
                            auxiliary=eid in paired,paired=eid in pairs,
                            domain=domain,levels=fan_choices(a) if domain=="climate" else None))
    return options


class Manager:
    def __init__(self,path,request=api):
        self.call=request
        self.db=sqlite3.connect(path,check_same_thread=False)
        self.lock=threading.RLock()
        self.ownership_gate=threading.RLock()
        self.write_gates={f"r{i}":threading.Lock() for i in range(1,13)}
        self.wake=threading.Event()
        self.stop=threading.Event()
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS prefs(id INTEGER PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS log(room TEXT, stamp INTEGER, entry TEXT);
        CREATE INDEX IF NOT EXISTS by_room ON log(room,stamp);
        """)
        self.db.execute('''CREATE TABLE IF NOT EXISTS delivery(
            ac TEXT, mode TEXT, kind TEXT, cmd TEXT, PRIMARY KEY(ac,mode,kind))''')
        self.ledger=Ledger(self.db)
        self.zone=None
        self.generation={}
        self.busy={}
        self.inflight={}
        # Preserve a legacy projection for downgrade. A legacy write supersedes
        # this snapshot, never reapply an earlier automation over a newer edit.
        self.db.executescript("""
          CREATE TABLE IF NOT EXISTS prefs_v2(id INTEGER PRIMARY KEY, projection TEXT, value TEXT);
          CREATE TABLE IF NOT EXISTS last_command(
              ac TEXT, kind TEXT, stamp REAL, PRIMARY KEY(ac,kind));
          CREATE TABLE IF NOT EXISTS changes(stamp INTEGER, rev INTEGER, action TEXT, room TEXT);
          CREATE TABLE IF NOT EXISTS safety(ac TEXT, kind TEXT, value TEXT, PRIMARY KEY(ac,kind));
          CREATE TABLE IF NOT EXISTS power_qual(room TEXT PRIMARY KEY, ac TEXT NOT NULL, identity TEXT NOT NULL);
        """)
        stored=self.db.execute("SELECT value FROM prefs WHERE id=1").fetchone()
        self.conf=json.loads(stored[0]) if stored else {"paused":False,"rooms":{},"rev":0}
        if stored:
            full=self.db.execute("SELECT value FROM prefs_v2 WHERE id=1 AND projection=?",stored).fetchone()
            if full:
                self.conf=json.loads(full[0])
        self.unit="°C"
        migrating=bool(stored and self.conf.get("schema",1)==1)
        if self.conf.get("schema",1) not in (1,2):
            raise ValueError("Unsupported configuration schema")
        self.conf.update(schema=2)
        self.conf.setdefault("holds",{})
        self.conf.setdefault("overrides",{})
        for room in self.conf["rooms"].values():
            room["occupancy"]=sources(room)
            room.setdefault("night_guard", True)
            for k,v in profiles.EXTRA.items():
                room.setdefault(k,v)
            room["power_coast"]=room["power_coast_verified"]=False
            if migrating:
                room["observe"]=True
        if migrating:
            self.conf["paused"]=True
            self.conf["rev"]=self.conf.get("rev",0)+1
            with self.db:
                self.db.execute("DELETE FROM power_qual")
                self.db.execute("DELETE FROM safety WHERE kind='power'")
                self.db.execute("DELETE FROM delivery WHERE kind='hvac_mode'")
                self._store(self.conf,"migration","")
        else:
            with self.db:
                self.db.execute("DELETE FROM power_qual")
                self.db.execute("DELETE FROM safety WHERE kind='power'")
                self.db.execute("DELETE FROM delivery WHERE kind='hvac_mode'")
        self.controllers={}
        self.rows={}
        self.devices=[]
        self.error="正在连接 HA"
        self.ownership={}
        self.last=0

    def _store(self,new,action,key):
        now=time.time()
        new["holds"]={k:t for k,t in new["holds"].items() if t>now}
        new["overrides"]={k:o for k,o in new["overrides"].items() if o["until"]>now}
        legacy=dict(paused=new["paused"],rev=new["rev"],rooms={})
        for k,c in new["rooms"].items():
            plain={field:v for field,v in c.items() if field not in profiles.EXTRA}
            # An old controller cannot implement these policies safely.
            if (any(c[f]!=default for f,default in profiles.EXTRA.items())
                    or k in new["holds"] or k in new["overrides"]):
                plain["enabled"]=False
            legacy["rooms"][k]=plain
        projection=json.dumps(legacy)
        self.db.execute("INSERT OR REPLACE INTO prefs VALUES(1,?)",(projection,))
        self.db.execute("INSERT OR REPLACE INTO prefs_v2 VALUES(1,?,?)",(projection,json.dumps(new)))
        self.db.execute("INSERT INTO changes VALUES(?,?,?,?)",
                        (int(time.time()),new["rev"],action,key if key in self.write_gates else None))

    def public(self):
        with self.lock:
            today=datetime.fromtimestamp(time.time(),self.zone).date() if self.zone else None
            days={k:self.ledger.recent(k,today) for k in self.conf["rooms"]} if today else {}
            strategy_days={k:self.ledger.recent(k,today,strategy=True) for k in self.conf["rooms"]} if today else {}
            return dict(today=today.isoformat() if today else None,eco_days=days,eco_strategy_days=strategy_days,
                        time_zone=str(self.zone) if self.zone else None,version="2.0.2",
                        changes=self.db.execute("SELECT * FROM changes ORDER BY rowid DESC LIMIT 20").fetchall(),
                        inflight=list(self.inflight.values()),**self.conf,unit=self.unit,defaults={**DEFAULT,**profiles.NEW},rows=dict(self.rows),devices=self.devices,
                        error=self.error,last=self.last)

    def areas(self):
        """Optional suggestions only. No entity names interpolated in the template."""
        with self.lock:
            ids=[d["id"] for d in self.devices if d["domain"]=="climate" or d["unit"] or d["kind"]]
        if not ids:
            return {}
        template="""{% set ns=namespace(pairs=[]) %}
{% for id in ids %}{% set area=area_name(id) %}
{% if area %}{% set ns.pairs=ns.pairs+[[id,area]] %}{% endif %}{% endfor %}
{{ dict(ns.pairs) | to_json }}"""
        data=self.call("template",{"template":template,"variables":{"ids":ids[:400]}})
        return {k:data[k] for k in ids if isinstance(data.get(k),str)}

    def identities(self, ids):
        """Resolve registry ownership, including parent climate devices, fail closed per entity.
        HA has no generic trustworthy same-device channel indicator. Independent
        registry devices (including siblings under a non-climate hub) can coexist.
        """
        ids=sorted(set(ids))
        if not ids:
            return {}
        template="""{% set ns=namespace(records=[]) %}
{% for id in ids %}
{% set d=device_id(id) %}
{% set chain=namespace(parent=device_attr(d,'via_device_id') if d else none, ids=[]) %}
{% for i in range(16) %}{% if chain.parent %}
{% set chain.ids=chain.ids+[chain.parent] %}
{% set chain.parent=device_attr(chain.parent,'via_device_id') %}
{% endif %}{% endfor %}
{% set ns.records=ns.records+[[id,[d,chain.ids,chain.parent]]] %}
{% endfor %}{{ dict(ns.records) | to_json }}"""
        try:
            data=self.call("template",{"template":template,"variables":{"ids":ids}})
        except Exception:
            return {}
        if not isinstance(data,dict):
            return {}
        out={}
        for eid in ids:
            v=data.get(eid)
            if (isinstance(v,list) and len(v)==3 and isinstance(v[0],str) and v[0]
                    and isinstance(v[1],list) and all(isinstance(x,str) and x for x in v[1])
                    and not v[2] and len(set(v[1]))==len(v[1]) and v[0] not in v[1]):
                out[eid]=(v[0],tuple(v[1]))
        return out

    @staticmethod
    def ownership_issues(rooms, identities):
        issues={}
        for key,c in rooms.items():
            if c["ac"] not in identities:
                issues[key]="空调归属未核实，仅观察"
        keys=list(rooms)
        for i,key in enumerate(keys):
            a=rooms[key]["ac"]
            for other in keys[i+1:]:
                b=rooms[other]["ac"]
                if a==b or (a in identities and b in identities and
                    (identities[a][0]==identities[b][0] or identities[a][0] in identities[b][1]
                     or identities[b][0] in identities[a][1])):
                    issues[key]=issues[other]="空调归属冲突，仅观察"
        return issues

    def discover(self):
        """Read live HA registry links in bounded batches, outside control locks."""
        with self.lock:
            rev=self.conf["rev"]
            bound={c["ac"] for c in self.conf["rooms"].values()}
        states=entities(self.call("states"))
        devices=[d for d in inventory(states,self.unit) if d["domain"]=="climate" or d["unit"]
                 or (d["kind"] in ("event","binary","duration") and not d["auxiliary"])]
        template="""{% set ns=namespace(records=[]) %}
{% for id in ids %}{% set a=area_id(id) %}
{% set ns.records=ns.records+[[id,[a,area_name(id) if a else none,device_id(id)]]] %}
{% endfor %}{{ dict(ns.records) | to_json }}"""
        links={}
        ids=[d["id"] for d in devices]
        for i in range(0,len(ids),100):
            batch=ids[i:i+100]
            data=self.call("template",{"template":template,"variables":{"ids":batch}})
            if not isinstance(data,dict) or set(data)!=set(batch):
                raise ValueError("区域查询不完整，请重新扫描")
            for eid,v in data.items():
                if not isinstance(v,list) or len(v)!=3 or any(x is not None and not isinstance(x,str) for x in v):
                    raise ValueError("区域查询不完整，请重新扫描")
                links[eid]=v
        climate_devices={links[d["id"]][2] for d in devices if d["domain"]=="climate"}-{None,""}
        groups={}
        unassigned=0
        for d in devices:
            eid=d["id"]
            area,name,device=links[eid]
            if d["domain"]=="climate":
                a=states[eid]["attributes"]
                if (eid in bound or not profiles.supports(a,profiles.TARGET_TEMPERATURE)
                        or (d["cap"]["modes"] and not {"heat","cool"}.intersection(d["cap"]["modes"]))):
                    continue
                if not area or not name:
                    unassigned+=1
                    continue
                role="ac"
            elif not area or not name or device in climate_devices:
                continue
            else:
                role={"°C":"temp","%":"rh"}.get(d["unit"],"occupancy")
            group=groups.setdefault(area,dict(area=area,name=name,ac=[],temp=[],rh=[],occupancy=[]))
            if group["name"]!=name:
                raise ValueError("区域信息已变化，请重新扫描")
            group[role].append(eid)
        rooms=sorted((g for g in groups.values() if g["ac"]),key=lambda g:g["name"])
        for g in rooms:
            # An over-limit list must not silently ignore individual presence sources.
            g["overflow"]=len(g["occupancy"])>16
            if g["overflow"]:
                g["occupancy"]=[]
            g["humidity_by_temp"]={}
            for temp in g["temp"]:
                device=links[temp][2]
                same=[eid for eid in g["rh"] if device and links[eid][2]==device]
                if len(same)==1:
                    g["humidity_by_temp"][temp]=same[0]
        return dict(rev=rev,rooms=rooms,unassigned=unassigned),states

    def import_rooms(self,msg):
        picks=msg.get("config")
        if not isinstance(picks,list) or not 1<=len(picks)<=12:
            raise ValueError("请选择 1–12 个房间")
        with self.lock:
            if msg.get("rev")!=self.conf["rev"]:
                raise ValueError("配置已变化，请刷新后再试")
        snapshot,states=self.discover()
        groups={g["area"]:g for g in snapshot["rooms"]}
        changed="区域信息已变化，请重新扫描"
        pending=[]
        for p in picks:
            if (not isinstance(p,dict) or set(p)!={"area","name","ac","temp","rh","occupancy"}
                    or any(not isinstance(p[k],str) for k in ("area","name","ac","temp","rh"))):
                raise ValueError(changed)
            g=groups.pop(p["area"],None)
            if (not g or p["name"]!=g["name"] or p["ac"] not in g["ac"] or p["temp"] not in g["temp"]
                    or (p["rh"] and p["rh"] not in g["rh"]) or p["occupancy"]!=g["occupancy"]):
                raise ValueError(changed)
            ac=p["ac"]
            attrs=states[ac]["attributes"]
            cap=inventory({ac:states[ac]},self.unit)[0]["cap"]
            cfg={**DEFAULT,**profiles.NEW,"name":p["name"].strip()[:20],"ac":ac,"temp":p["temp"],
                 "rh":p["rh"],"occupancy":g["occupancy"],"basis":"internal" if cap["internal"] else "target",
                 "observe":True,"fan":False,"cool_fan":False,"eco":0}
            for level,choices in fan_choices(attrs).items():
                if len(choices)==1:
                    cfg[level]=choices[0]
            check(cfg,states)
            pending.append(cfg)
        # Only previously unused slots. Serialize the record with final dispatch.
        with self.ownership_gate, self.lock:
            if self.conf["rev"]!=msg["rev"]:
                raise ValueError("配置已变化，请刷新后再试")
            new=json.loads(json.dumps(self.conf))
            free=[k for k in self.write_gates if k not in new["rooms"]]
            if len(free)<len(pending):
                raise ValueError("最多添加 12 个房间")
            names={c["name"] for c in new["rooms"].values()}
            for key,cfg in zip(free,pending):
                base=cfg["name"]
                n=1
                while cfg["name"] in names:
                    n+=1
                    suffix=" "+str(n)
                    cfg["name"]=base[:20-len(suffix)]+suffix
                names.add(cfg["name"])
                new["rooms"][key]=cfg
            new["rev"]+=1
            with self.db:
                self._store(new,"import","")
            self.conf=new
            for key in free[:len(pending)]:
                self.generation[key]=self.generation.get(key,0)+1
                self.ledger.forget(key)
            self.wake.set()
            return self.public()

    def configure(self,msg):
        if not isinstance(msg,dict):
            raise ValueError("请求格式有误")
        action=msg.get("action")
        if action=="import":
            return self.import_rooms(msg)
        key=msg.get("key","")
        if action=="save":
            states=entities(self.call("states"))
            cfg=msg.get("config")
            check(cfg,states)
        else:
            cfg=None
        identity={}
        if action in ("save","activate","toggle","resume"):
            with self.lock:
                ids=[r["ac"] for r in self.conf["rooms"].values()]
            if cfg:
                ids.append(cfg["ac"])
            identity=self.identities(ids)
        if action in ("pause","resume"):
            key=""
            gates=self.write_gates.values()
        elif isinstance(key,str) and key in self.write_gates:
            gates=(self.write_gates[key],)
        else:
            raise ValueError("无效房间")
        # Lock order is always room gate(s) in numeric order, then state.
        # Never wait for a socket while holding the shared state lock.
        with self.ownership_gate, ExitStack() as stack:
            for gate in gates:
                stack.enter_context(gate)
            return self._configure(msg,action,key,cfg,identity)

    def _configure(self,msg,action,key,cfg,identity=None):
        with self.lock:
            new=json.loads(json.dumps(self.conf))
            rooms=new["rooms"]
            if action!="pause" and msg.get("rev")!=new["rev"]:
                raise ValueError("配置已变化，请刷新后再试")
            if action in ("pause","resume"):
                new["paused"]=action=="pause"
            else:
                if action=="save":
                    if any(c["ac"]==cfg["ac"] for k,c in rooms.items() if k!=key):
                        raise ValueError("该空调已绑定，不能重复控制")
                    cfg=json.loads(json.dumps(cfg))
                    prev=rooms.get(key)
                    # Rebinding can never inherit another device's qualification.
                    if prev and (prev["ac"]!=cfg["ac"] or prev["temp"]!=cfg["temp"]):
                        cfg["power_coast_verified"]=False
                    if (not prev or prev["observe"] or prev["ac"]!=cfg["ac"]
                            or prev["temp"]!=cfg["temp"] or prev["basis"]!=cfg["basis"]
                            or (cfg["power_coast"] and not prev.get("power_coast"))
                            or (cfg["power_coast_verified"] and not prev.get("power_coast_verified"))):
                        cfg["observe"]=True
                    rooms[key]=cfg
                    if key in self.ownership_issues(rooms,identity or {}):
                        cfg["observe"]=True
                        if cfg.get("power_coast_verified") and not (prev or {}).get("power_coast_verified"):
                            raise ValueError("空调设备归属未核实，不能启用自动控制")
                    new["overrides"].pop(key,None)
                elif key in rooms and action=="activate":
                    r=self.rows.get(key,{})
                    expected={k:r.get(k) for k in ("time","mode","unit","preview","target","fan_level")}
                    if (msg.get("config")!=expected or not rooms[key]["observe"] or new["paused"] or self.error
                            or r.get("status")!="observe" or not r.get("regulating")
                            or r.get("preview") is None or not 0<=time.time()-r["time"]<=180
                            or r.get("time")!=self.last or time.time()>=r.get("expires",float("inf"))
                            or not sampling.usable_at(r,time.time())):
                        raise ValueError("请等待有效的观察结果再启用")
                    if key in self.ownership_issues(rooms,identity or {}):
                        raise ValueError("空调归属未核实或冲突，仅观察")
                    rooms[key]["observe"]=False
                    rooms[key]["enabled"]=True
                elif key in rooms and action in ("hold","override"):
                    if not self.zone or new["paused"] or not rooms[key]["enabled"]:
                        raise ValueError("请先恢复房间并等待有效采样")
                    local=datetime.fromtimestamp(time.time(),self.zone)
                    opts=msg.get("config")
                    if not isinstance(opts,dict):
                        raise ValueError("请检查临时设置")
                    mins=opts.get("minutes")
                    if mins=="next":
                        _,until=profiles.slot(rooms[key],local)
                        if not until or until<=local.timestamp():
                            raise ValueError("未设置下一计划")
                    elif mins=="clock":
                        at=opts.get("at")
                        if not isinstance(at,str) or not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]",at):
                            raise ValueError("时间无效")
                        until=profiles.next_wall_time(local,at)
                    elif type(mins) is int and 1<=mins<=1440:
                        until=int(local.timestamp())+mins*60
                    else:
                        raise ValueError("时长应为 1–1440 分钟")
                    if action=="hold":
                        new["holds"][key]=until
                    else:
                        value=opts.get("target")
                        if type(value) not in (float,int) or not 16<=value<=30:
                            raise ValueError("目标范围 16–30°C")
                        row=self.rows.get(key,{})
                        mode=row.get("mode")
                        if (mode not in ("heat","cool") or self.error or opts.get("mode")!=mode
                                or opts.get("unit")!=self.unit or row.get("unit")!=self.unit
                                or row.get("time")!=self.last or not 0<=local.timestamp()-self.last<=180
                                or not row.get("regulating") or not sampling.usable_at(row,local.timestamp())
                                or (mode=="heat" and value>28)):
                            raise ValueError("请核对当前空调模式和目标")
                        new["overrides"][key]=dict(until=until,value=value,mode=mode)
                elif key in rooms and action=="clear_override":
                    new["overrides"].pop(key,None)
                elif key in rooms and action=="end_hold":
                    new["holds"].pop(key,None)
                elif key in rooms and action=="delete":
                    if rooms[key]["ac"] in self.busy:
                        raise ValueError("请在本轮处理完成后删除房间")
                    del rooms[key]
                    new["holds"].pop(key,None)
                    new["overrides"].pop(key,None)
                elif key in rooms and action=="toggle":
                    rooms[key]["enabled"]=not rooms[key]["enabled"]
                    if rooms[key]["enabled"] and key in self.ownership_issues(rooms,identity or {}):
                        rooms[key]["observe"]=True
                else:
                    raise ValueError("操作或房间无效")
            new["rev"]+=1
            with self.db:
                if action=="delete":
                    self.ledger.delete(key)
                    self.db.execute("DELETE FROM log WHERE room=?",(key,))
                    self.db.execute("DELETE FROM power_qual WHERE room=?",(key,))
                # Changing a room or pausing must revoke a previously owned off
                # action. Never carry power ownership across a manual change.
                affected=self.conf["rooms"] if action in ("pause","resume") else {key:self.conf["rooms"].get(key)}
                for changed,previous in affected.items():
                    if not previous:
                        continue
                    ac=previous["ac"]
                    ctl=self.controllers.get(changed) or Room()
                    self._load_safety(ac,ctl)
                    ctl.power_guard.invalidate("configuration_or_manual_control")
                    if action=="save" and cfg!=previous:
                        ctl.temperature_guard=TemperatureGuard()
                        self.db.execute("DELETE FROM delivery WHERE ac=? AND kind='temperature'",(ac,))
                    if action=="save" and cfg["ac"]==ac:
                        if cfg.get("power_coast") and (not previous.get("power_coast") or
                                (cfg.get("power_coast_verified") and not previous.get("power_coast_verified"))):
                            ctl.power_guard=CoastGuard()
                        if ((cfg["fan"] and not previous["fan"]) or
                                (cfg["cool_fan"] and not previous["cool_fan"])):
                            ctl.fan_guard=FanGuard()
                            self.db.execute("DELETE FROM delivery WHERE ac=? AND kind='fan_mode'",(ac,))
                    self._persist_safety(ac,ctl)
                if action=="save":
                    previous=self.conf["rooms"].get(key) or {}
                    if not cfg.get("power_coast_verified") or not cfg.get("power_coast"):
                        self.db.execute("DELETE FROM power_qual WHERE room=?",(key,))
                    elif not previous.get("power_coast_verified"):
                        device=(identity or {}).get(cfg["ac"])
                        if device is None:
                            raise ValueError("空调设备归属未核实，不能启用自动控制")
                        self.db.execute("INSERT OR REPLACE INTO power_qual VALUES(?,?,?)",
                                        (key,cfg["ac"],json.dumps(device)))
                self._store(new,action,key)
            old=self.conf["rooms"].get(key) if action=="save" else None
            for changed in (rooms if action in ("pause","resume") else [key]):
                self.generation[changed]=self.generation.get(changed,0)+1
                self.ledger.forget(changed)
            self.conf=new
            if action in ("pause","resume"):
                self.controllers.clear()
                self.rows.clear()
            else:
                if (old and old["observe"]==cfg["observe"] and old["enabled"] and cfg["enabled"] and old["ac"]==cfg["ac"]
                        and key in self.controllers):
                    self.controllers[key].reconfigure(old,cfg)
                elif action in ("activate","override","clear_override") and key in self.controllers:
                    # The presence sources and protection period did not change.
                    # Keep the vacancy start, but never reuse simulated PI or fan state.
                    previous=self.controllers[key]
                    fresh=self.controllers[key]=Room()
                    fresh.vacancy_floor=previous.vacancy_floor
                    fresh.vacant=previous.vacant
                else:
                    self.controllers.pop(key,None)
                self.rows.pop(key,None)
            self.wake.set()
            return self.public()

    def history(self,key):
        with self.lock:
            rows=self.db.execute("SELECT entry FROM log WHERE room=? AND stamp>=? ORDER BY stamp",
                                 (key,int(time.time())-86400))
            return [json.loads(r[0]) for r in rows]

    def _allowed(self,key,c,generation):
        if self.stop.is_set():
            return False
        active=self.conf["rooms"].get(key)
        return (self.generation.get(key,0)==generation and not self.conf["paused"]
                and active is not None and active["enabled"] and active["ac"]==c["ac"]
                and not active["observe"] and not c["observe"]
                and self.conf["holds"].get(key,0)<=time.time())

    def _persist(self,ac,mode,kind,cmd):
        if kind not in ("temperature","fan_mode"):
            raise DispatchCancelled("正式版不记录模式命令")
        self.db.execute("INSERT OR REPLACE INTO delivery VALUES(?,?,?,?)",
                        (ac,mode,kind,json.dumps(cmd)))

    def _qualified(self,key,c,identities):
        return False  # Stable release does not qualify automatic mode writes.

    def _load_safety(self,ac,ctl):
        if ctl.safety_loaded:
            return
        for kind,raw in self.db.execute("SELECT kind,value FROM safety WHERE ac=?",(ac,)):
            try:
                value=json.loads(raw)
                if not isinstance(value,dict):
                    raise ValueError("unsafe state")
                if kind=="fan":
                    ctl.fan_guard.restore(value)
                elif kind=="temperature":
                    if (not {"mode","failures","pending","last"}.issubset(value)
                            or value.get("mode") not in (None,"heat","cool") or not isinstance(value.get("failures"),dict)
                            or not all(isinstance(k,str) and isinstance(e,dict) and type(e.get("count")) is int
                                       and 0<=e["count"]<=3 and healthy(e.get("retry_at"))
                                       for k,e in value["failures"].items())
                            or value.get("pending") is not None and not isinstance(value["pending"],dict)):
                        raise ValueError("temperature guard state")
                    ctl.temperature_guard.state=value
                    if value.get("pending"):
                        ctl.temperature_guard.defer(time.time(),"restart_observation_unverified")
                        value["pending"]["restart_unknown"]=True
                elif kind=="return":
                    if (not set(ctl.return_guard.state).issubset(value)
                            or any(type(value[k]) is not bool for k in ("eco","active"))
                            or any(not healthy(value[k]) for k in ("since","at","last_boost"))):
                        raise ValueError("return state")
                    ctl.return_guard.state=value
                elif kind=="power":
                    if value.get("phase") not in ("idle","off_pending","off_accepted","coasting","resume_pending","resume_accepted","locked"):
                        raise ValueError("power state")
                    if (not set(ctl.power_guard.state).issubset(value) or not isinstance(value["stops"],list)
                            or len(value["stops"])>2 or any(not healthy(x) for x in value["stops"])
                            or any(not healthy(value[k]) for k in ("mode_since","last_seen"))):
                        raise ValueError("power state")
                    ctl.power_guard.restore(value)
            except (TypeError,ValueError,KeyError):
                if kind=="power":
                    ctl.power_guard=CoastGuard()
                    ctl.power_guard.lock("invalid_persisted_state")
                elif kind=="fan":
                    ctl.fan_guard=FanGuard()
                    ctl.fan_guard.suspend("invalid_persisted_state")
                elif kind=="temperature":
                    ctl.temperature_guard=TemperatureGuard()
                elif kind=="return":
                    ctl.return_guard=ReturnGuard()
                    ctl.return_guard.state["active"]=True
        # A pending old b4 fan write cannot become a fresh command on upgrade.
        if ctl.fan_guard.state["phase"]=="idle":
            prior=self.db.execute("SELECT cmd FROM delivery WHERE ac=? AND kind='fan_mode' ORDER BY rowid DESC LIMIT 1",(ac,)).fetchone()
            if prior:
                try:
                    cmd=json.loads(prior[0])
                    if healthy(cmd["at"]) and isinstance(cmd["expected"],str):
                        ctl.fan_guard.record(cmd["at"],cmd["before"],cmd["expected"])
                except (TypeError,ValueError,KeyError):
                    ctl.fan_guard.suspend("legacy_pending_unverified")
        ctl.safety_loaded=True

    def _revoke_power(self,ac,ctl,why):
        # Any *known* interruption revokes active power ownership, even short
        # gaps. If persistence fails, keep the in-memory lock; restart also
        # locks previously active ownership, so stale bytes cannot re-arm it.
        try:
            self._load_safety(ac,ctl)
        except Exception:
            ctl.power_guard=CoastGuard()
            ctl.power_guard.lock("safety_store_unavailable")
            ctl.safety_loaded=True
        if ctl.power_guard.active():
            ctl.power_guard.lock(why)
        ctl.power_guard.invalidate(why)
        ctl.shadow_guard.invalidate(why)
        ctl.temperature_guard.defer(time.time(),why)
        try:
            with self.db:
                self.db.execute("INSERT OR REPLACE INTO safety VALUES(?,?,?)",
                                (ac,"power",json.dumps(ctl.power_guard.state,allow_nan=False)))
                self.db.execute("INSERT OR REPLACE INTO safety VALUES(?,?,?)",
                                (ac,"temperature",json.dumps(ctl.temperature_guard.state,allow_nan=False)))
        except Exception:
            ctl.power_guard.lock("safety_store_unavailable")

    def _persist_safety(self,ac,ctl):
        for kind,guard in (("fan",ctl.fan_guard),("return",ctl.return_guard),("power",ctl.power_guard),("temperature",ctl.temperature_guard)):
            self.db.execute("INSERT OR REPLACE INTO safety VALUES(?,?,?)",
                            (ac,kind,json.dumps(guard.state,allow_nan=False)))
        # New channel ledgers replace the legacy transient fan/mode entries.
        self.db.execute("DELETE FROM delivery WHERE ac=? AND kind IN ('fan_mode','hvac_mode')",(ac,))

    def _recover(self,c,ctl,mode,now):
        # Survive pause, short disconnects and restart without replaying a write.
        for kind,raw in self.db.execute("SELECT kind,cmd FROM delivery WHERE ac=? AND mode=?",
                                         (c["ac"],mode)):
            cmd=json.loads(raw)
            if kind!="temperature":
                continue
            if kind=="temperature" and cmd["at"]<=now:
                ctl.last_sent=max(ctl.last_sent,cmd["at"])
                if 0<=now-cmd["at"]<=1800 and cmd.get("eco_target") is not None and not ctl.return_guard.state["active"]:
                    ctl.return_guard.state["eco"]=True
            if 0<=now-cmd["at"]<=1800:
                ctl.commands.setdefault(kind,cmd)
                if kind=="fan_mode":
                    ctl.fan_until=max(ctl.fan_until,cmd["at"]+c["fan_delay"]*60)

    def _validate_write(self,key,c,generation,row,zone,kind,value,attrs,now,ctl=None,proof=None):
        if kind not in ("temperature","fan_mode"):
            raise DispatchCancelled("正式版不支持自动启停或其他服务")
        if not self._allowed(key,c,generation):
            raise DispatchCancelled("暂停或配置变化，取消")
        if not sampling.usable_at(row,now) or not -10<=now-row["time"]<=30:
            raise DispatchCancelled("采样过期，取消")
        if row.get("unit","°C")!=self.unit or now>=c.get("_expires",float("inf")):
            raise DispatchCancelled("时段或单位变化，跳过")
        if kind=="temperature":
            if ctl and not ctl.temperature_guard.permits(now,value):
                raise DispatchCancelled("temperature_value_backoff_or_isolated")
            updated=profiles.climate(attrs,self.unit)
            if profiles.quantize(c,updated,self.unit,value)!=profiles.native(value,self.unit):
                raise DispatchCancelled("设温范围或步长变化，跳过")
            if ctl and ctl.return_guard.state["active"]:
                decision=row.get("recovery",{})
                if value!=row.get("proposal") or value!=decision.get("limited"):
                    raise DispatchCancelled("恢复阶段的最终原生输出不一致")
                if signed(row["mode"])*(value-row["setting"])>1e-6 and (
                        not healthy(decision.get("forecast_margin")) or decision["forecast_margin"]>=-BAND):
                    raise DispatchCancelled("恢复目标不需增强需求")
        if kind=="fan_mode" and (value not in {c[k] for k in ("low","medium","high")} or
                (ctl and not ctl.fan_guard.permits(now,row["fan"],value)) or not fan_mapping(c,attrs) or
                (quiet(c,datetime.fromtimestamp(now,zone)) and
                 (value==c["high"] or (c["night_low"] and value!=c["low"])))):
            raise DispatchCancelled("时段或档位变化，跳过")

    def _fresh_control_sample(self,c,row,key,actual):
        # Corroborate the final actuator action against a fresh independent HA
        # state read. No dispatch when a new measurement differs from the decision.
        sensor=self.call("states/"+c["temp"])
        fresh=sampling.batch(self.call,{key:dict(ac=c["ac"],temp=c["temp"],power_coast=True)},
                             {c["ac"]:actual,c["temp"]:sensor},time.time)
        temp,diag=sampling.read(fresh,c["temp"],time.time(),"°C",5,40)
        actual_stamp=sampling.stamp(diag.get("reported"))
        planned_stamp=sampling.stamp(row["sensors"]["temp"]["reported"])
        if temp is None or temp!=row.get("temp") or actual_stamp is None or planned_stamp is None or actual_stamp<planned_stamp:
            raise DispatchCancelled("独立温度读数变化，重新评估")
        return fresh[c["ac"]].get("ac_diagnostic")

    def send(self,c,ctl,row,zone,key,generation):
        ac=c["ac"]
        if "set_hvac_mode" in row:
            row.pop("set_hvac_mode",None)
            row["reason"]="正式版不支持自动启停"
            return
        channels=(("temperature","setting","reason"),("fan_mode","fan","fan_reason"))
        for kind,attr,label in channels:
            service="set_"+kind
            if service not in row:
                continue
            with self.lock:
                if not self._allowed(key,c,generation):
                    row["eco_control_interrupted"]=True
                    row[label]="暂停或配置变化，取消"
                    row["fan_delivery_issue" if kind=="fan_mode" else "delivery_issue"]=True
                    continue
            value=row[service]
            stage="复核"
            try:
                if c["opening"]:
                    contact=self.call("states/"+c["opening"])
                    if not opening(contact) or contact.get("state")!="off":
                        raise DispatchCancelled("门窗开启或未知，暂停输出")
                actual=self.call("states/"+ac)
                a=actual.get("attributes",{})
                native=row.get("unit","°C")
                actual_value=(profiles.celsius(a.get(kind),native) if kind=="temperature" else
                              actual["state"] if kind=="hvac_mode" else a.get(kind))
                payload=profiles.native(value,native) if kind=="temperature" else value
                requested_mode=value if kind=="hvac_mode" else row["mode"]
                if (actual["state"]!=row["mode"] or actual_value!=row[attr]
                        or (a.get("hvac_modes") is not None and requested_mode not in a["hvac_modes"])):
                    if (actual["state"]!=row["mode"]
                            or (kind=="temperature" and actual_value is None)
                            or (a.get("hvac_modes") is not None and requested_mode not in a["hvac_modes"])):
                        row["eco_control_interrupted"]=True
                    row[label]="设备状态变化，跳过"
                    row["fan_delivery_issue" if kind=="fan_mode" else "delivery_issue"]=True
                    continue
                proof=None
                if kind=="hvac_mode" or (kind=="temperature" and ctl.return_guard.state["active"]):
                    proof=self._fresh_control_sample(c,row,key,actual)
                with self.lock:
                    ownership_revision=self.conf["rev"]
                    owners={k:dict(v) for k,v in self.conf["rooms"].items()}
                identity=self.identities([v["ac"] for v in owners.values()])
                if key in self.ownership_issues(owners,identity):
                    raise DispatchCancelled("空调归属未核实或冲突，仅观察")
                if kind=="hvac_mode":
                    with self.lock:
                        if not self._qualified(key,c,identity):
                            raise DispatchCancelled("设备现场资格未确认或身份发生变化")
                stage="连接"
                cmd=None
                with self.lock:
                    now=time.time()
                    self._validate_write(key,c,generation,row,zone,kind,value,a,now,ctl,proof)
                    # A prepared intent is neither a pending ACK nor a restart retry.
                    row.setdefault("requests",{})[kind]=dict(phase="prepared",at=now,expected=value)

                def dispatch(write):
                    nonlocal stage,cmd
                    with self.ownership_gate, self.write_gates[key]:
                        with self.lock:
                            now=time.time()
                            if ownership_revision!=self.conf["rev"]:
                                raise DispatchCancelled("配置变化，重新核实空调归属")
                            self._validate_write(key,c,generation,row,zone,kind,value,a,now,ctl,proof)
                            stage="登记"
                            ctl.record(row,kind,value,now)
                            cmd=ctl.commands[kind]
                            if kind=="temperature":
                                ctl.last_sent=now
                            with self.db:
                                if kind=="temperature":
                                    self._persist(ac,row["mode"],kind,cmd)
                                self._persist_safety(ac,ctl)
                                self.db.execute("INSERT OR REPLACE INTO last_command VALUES(?,?,?)",
                                                (ac,kind,now))
                        # Pause cannot acknowledge between journaling and writing.
                        # Keep only this room's gate until the full POST is written.
                        stage="发送"
                        write()
                        stage="调用"
                        with self.lock:
                            self.inflight[ac]=dict(room=key,kind=kind,value=value,at=int(time.time()))
                            row[service+"_sent"]=True

                response=self.call("services/climate/"+service,{"entity_id":ac,kind:payload},dispatch=dispatch)
                with self.lock:
                    if self.generation.get(key,0)==generation:
                        if kind=="fan_mode":
                            ctl.fan_until=time.time()+c["fan_delay"]*60
                        elif kind=="hvac_mode":
                            if self._allowed(key,c,generation):
                                ctl.power_guard.ack(time.time(),ac,value,response)
                            else:
                                ctl.power_guard.lock("control_changed_during_response")
                            with self.db:
                                self._persist_safety(ac,ctl)
                row[label]="已请求 "+str(payload)+(native if kind=="temperature" else "")
                if kind=="fan_mode" and row.get("fan_feedback_issue"):
                    row[label]="风档反馈不一致 · 已请求 "+str(payload)
            except DispatchCancelled as exc:
                # A single temperature candidate may be isolated between PI
                # evaluation and dispatch. Keep the strategy running if this
                # specific guard is the only reason for cancellation.
                if not (kind=="temperature" and str(exc)=="temperature_value_backoff_or_isolated"):
                    row["eco_control_interrupted"]=True
                row[label]=str(exc)
                row["fan_delivery_issue" if kind=="fan_mode" else "delivery_issue"]=True
                row.setdefault("requests",{})[kind]=dict(phase="cancelled",expected=value)
                if kind=="hvac_mode":
                    with self.lock:
                        if self.generation.get(key,0)==generation:
                            if ctl.power_guard.active():
                                ctl.power_guard.lock("dispatch_revalidation_failed")
                            if ctl.power_guard.state["phase"]=="locked":
                                with self.db:
                                    self._persist_safety(ac,ctl)
            except Exception as exc:
                # api() preserves non-2xx HA responses as RuntimeError
                # with an exact status string. Only an explicit rejection of
                # a submitted setpoint/fan value (400/422) can be local; failed
                # reads, authorization, missing entities, server/transport
                # failures, or unclassified errors cannot establish continuity.
                http_error=(re.fullmatch(r"HA HTTP ([0-9]{3})",str(exc))
                            if isinstance(exc,RuntimeError) else None)
                local_rejection=(stage=="调用" and http_error is not None
                                 and int(http_error.group(1)) in (400,422))
                if not local_rejection:
                    row["eco_control_interrupted"]=True
                detail=str(exc) if re.fullmatch(r"HA HTTP [0-9]{3}",str(exc)) else type(exc).__name__
                error=stage+"失败 · "+detail
                row[label]=error
                row["fan_delivery_issue" if kind=="fan_mode" else "delivery_issue"]=True
                with self.lock:
                    if kind=="hvac_mode":
                        if self.generation.get(key,0)==generation:
                            if ctl.power_guard.active():
                                ctl.power_guard.lock("hvac_write_unknown_or_failed")
                            with self.db:
                                self._persist_safety(ac,ctl)
                        row.setdefault("requests",{}).setdefault(kind,{}).update(phase="unverified",error=error)
                    elif kind=="fan_mode":
                        if self.generation.get(key,0)==generation:
                            if stage in ("发送","调用"):
                                ctl.fan_guard.fail(time.time(),"fan_write_unknown")
                            elif stage=="连接":
                                ctl.fan_guard.record(time.time(),row.get("fan"),value)
                                ctl.fan_guard.fail(time.time(),"fan_connection_failed")
                            elif stage=="复核":
                                ctl.fan_guard.record(time.time(),row.get("fan"),value)
                                ctl.fan_guard.fail(time.time(),"fan_revalidation_failed")
                            with self.db:
                                self._persist_safety(ac,ctl)
                        row.setdefault("requests",{}).setdefault(kind,{}).update(phase="unverified",error=error)
                    elif stage=="连接":
                        if kind=="temperature":
                            ctl.temperature_guard.record(time.time(),row["mode"],row.get("setting"),value)
                            ctl.temperature_guard.defer(time.time(),"connection_not_sent")
                            ctl.temperature_guard.state["pending"]=None
                            with self.db:
                                self._persist_safety(ac,ctl)
                        row["requests"][kind].update(phase="not_sent",error=error)
                    elif stage in ("发送","调用"):
                        ctl.fail(cmd,time.time(),error)
                        ctl.temperature_guard.defer(time.time(),"write_response_unknown")
                        if stage=="发送" or isinstance(exc,(TimeoutError,ConnectionError)):
                            cmd["retry_at"]=max(cmd["retry_at"],cmd["at"]+180)
                        row["requests"][kind]=cmd.copy()
                        with self.db:
                            self._persist(ac,row["mode"],kind,cmd)
                            self._persist_safety(ac,ctl)
                    elif stage=="复核":
                        ctl.record(row,kind,value,time.time(),error)
                    else:
                        ctl.commands.pop(kind,None)
                        raise
            finally:
                with self.lock:
                    self.inflight.pop(ac,None)

    @staticmethod
    def status(row,ctl):
        if row.get("power_guard",{}).get("phase")=="locked":
            return "issue"
        if row.get("mode") in ("off","dry","fan_only","auto","heat_cool"):
            return "standby"
        if (row.get("delivery_issue") or row.get("temperature_isolated") is not None
                or any("error" in cmd for cmd in ctl.commands.values())
                or not row.get("regulating")):
            return "issue"
        return "active"

    def _room(self,key,c,gen,states,local,mono,rev):
        ac=c["ac"]
        zone=local.tzinfo
        paused=not c["enabled"]
        writable=not paused and not c["observe"]
        try:
            with self.lock:
                if gen!=self.generation.get(key,0) or self.stop.is_set():
                    return
                ctl=self.controllers.setdefault(key,Room())
                self._load_safety(ac,ctl)
                mode=states.get(ac,{}).get("state")
                if ctl.temperature_guard.bind(c.get("_temperature_identity")):
                    ctl.commands.pop("temperature",None)
                    with self.db:
                        self.db.execute("DELETE FROM delivery WHERE ac=? AND kind='temperature'",(ac,))
                if writable and mode in ("off","dry","fan_only","auto","heat_cool") and not ctl.power_guard.active():
                    ctl.temperature_guard.mode(None)
                if writable and mode in ("heat","cool"):
                    ctl.select_mode(mode)
                    self._recover(c,ctl,mode,local.timestamp())
                    for kind,stamp in self.db.execute("SELECT kind,stamp FROM last_command WHERE ac=?",(ac,)):
                        if kind=="temperature":
                            ctl.last_sent=max(ctl.last_sent,stamp)
                        else:
                            ctl.fan_until=max(ctl.fan_until,stamp+c["fan_delay"]*60)
                row=ctl.evaluate(c,states,local,mono,c.get("_unit",self.unit))
                if "_expires" in c:
                    row["expires"]=c["_expires"]
                row["revision"]=rev
                with self.db:
                    self._persist_safety(ac,ctl)
                if writable and mode in ("heat","cool"):
                    with self.db:
                        for kind in row.get("feedback",{}):
                            if kind in ctl.commands:
                                self._persist(ac,mode,kind,ctl.commands[kind])
                            else:
                                self.db.execute("DELETE FROM delivery WHERE ac=? AND mode=? AND kind=?",
                                                (ac,mode,kind))
            if writable:
                self.send(c,ctl,row,zone,key,gen)
            with self.lock:
                proof=row.pop("_ac_proof",None)
                row["temperature_reported"]=(proof or {}).get("reported")
                row["power_guard"]=ctl.power_guard.public()
                if ctl.power_guard.state["phase"]=="locked" and row.get("mode")=="off":
                    row["reason"]="空调状态未核实 · 请手动核对空调"
                row["fan_guard"]=ctl.fan_guard.public()
                row["temperature_guard"]=ctl.temperature_guard.public()
                p=ctl.temperature_guard.state.get("pending")
                row["temperature_pending"]=("temperature" in ctl.commands or bool(p and (p.get("phase")!="ha_stable" or p.get("unknown"))))
                current=gen==self.generation.get(key,0)
                row["status"]="paused" if paused else self.status(row,ctl)
                if c["observe"] and not paused and row["status"]=="active":
                    row["status"]="observe"
                if c.get("_ownership_issue") and not paused:
                    row["status"]="issue"
                    row["regulating"]=False
                    row["reason"]=c["_ownership_issue"]
                if not current:
                    row["superseded"]=True
                if key not in self.conf["rooms"] or self.conf["rooms"][key]["ac"]!=ac:
                    return
                with self.db:
                    if current and not self.error and self.last==row["time"]:
                        self.ledger.observe(key,row,zone,binding=(ac,c.get("_temperature_identity"),
                            c["temp"],c.get("rh"),c.get("outdoor"),c.get("opening"),tuple(sorted(sources(c)))))
                    else:
                        self.ledger.forget(key)
                    self.db.execute("INSERT INTO log VALUES(?,?,?)",
                                    (key,row["time"],json.dumps(row,ensure_ascii=False)))
                if current:
                    self.rows[key]=row
        except Exception as exc:
            with self.lock:
                self.ledger.forget(key)
                if gen==self.generation.get(key,0):
                    ctl=self.controllers.setdefault(key,Room())
                    self._revoke_power(ac,ctl,"room_sampling_or_storage_failed")
                    self.rows[key]=dict(time=int(local.timestamp()),status="issue",
                        power_guard=ctl.power_guard.public(),
                        reason=("本房间采样或存储异常 · 请手动核对设备状态" if
                                ctl.power_guard.state["phase"]=="locked" else
                                "本房间采样或存储异常 · "+type(exc).__name__))
            print("room",key,type(exc).__name__,flush=True)
        finally:
            with self.lock:
                self.busy.pop(ac,None)

    def cycle(self,wait=True):
        with self.lock:
            rev=self.conf["rev"]
            rooms=dict(self.conf["rooms"])
            paused=self.conf["paused"]
        try:
            settings=self.call("config")
            zone=timezone.utc if settings["time_zone"]=="UTC" else ZoneInfo(settings["time_zone"])
            unit=settings.get("unit_system",{}).get("temperature")
            if unit not in ("°C","°F"):
                raise ValueError("Unknown HA temperature unit")
            states=entities(self.call("states"))
            devices=inventory(states,unit)
            states=sampling.batch(self.call,rooms,states,time.time)
            identities=self.identities([c["ac"] for c in rooms.values()])
            ownership=self.ownership_issues(rooms,identities)
            local=datetime.fromtimestamp(time.time(),zone)
            mono=time.monotonic()
        except Exception:
            with self.lock:
                self.ledger.clear()
                for key,cfg in self.conf["rooms"].items():
                    ctl=self.controllers.setdefault(key,Room())
                    self._revoke_power(cfg["ac"],ctl,"ha_sampling_connection_failed")
                self.error="HA 采样失败，暂停本轮输出"
            raise
        jobs=[]
        with self.lock:
            if rev!=self.conf["rev"] or self.stop.is_set():
                self.ledger.clear()
                return
            self.devices=devices
            self.ownership=ownership
            self.unit=unit
            self.error=""
            self.zone=zone
            self.last=int(local.timestamp())
            with self.db:
                self.db.execute("DELETE FROM last_command WHERE stamp<?",(self.last-3600,))
                self.db.execute("DELETE FROM changes WHERE stamp<?",(self.last-14*86400,))
                self.db.execute("DELETE FROM log WHERE stamp<?",(self.last-14*86400,))
            for key,c in rooms.items():
                ac=c["ac"]
                if ac in self.busy:
                    self.ledger.forget(key)
                    continue
                hold=self.conf["holds"].get(key,0)>self.last
                cfg=dict(c,enabled=c["enabled"] and not paused and not hold,_unit=unit,
                         _power_qualified=self._qualified(key,c,identities),
                         _temperature_identity=json.dumps(identities[ac]) if ac in identities else None)
                if key in ownership:
                    cfg["observe"]=True
                    cfg["_ownership_issue"]=ownership[key]
                _,boundary=profiles.slot(c,local)
                if boundary:
                    cfg["_expires"]=boundary
                override=self.conf["overrides"].get(key)
                if override and self.last<override["until"]:
                    cfg["_override"]=override
                    cfg["_expires"]=min(override["until"],boundary or override["until"])
                args=(key,cfg,self.generation.get(key,0),states,local,mono,rev)
                thread=threading.Thread(target=self._room,args=args,daemon=True)
                self.busy[ac]=thread
                jobs.append(thread)
                thread.start()
        if wait:
            for job in jobs:
                job.join()
    def run(self):
        while not self.stop.is_set():
            self.wake.clear()
            start=time.monotonic()
            try:
                self.cycle(wait=False)
            except Exception as exc:
                print("cycle",type(exc).__name__,flush=True)
                with self.lock:
                    self.ledger.clear()
                    for key,cfg in self.conf["rooms"].items():
                        self._revoke_power(cfg["ac"],self.controllers.setdefault(key,Room()),
                                           "ha_cycle_interrupted")
                    self.error="本轮已中止，请检查 HA 连接、时区、温度单位和应用存储"
            self.wake.wait(max(1,60-(time.monotonic()-start)))


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def reply(self,status,data,mime="application/json"):
        body=data if isinstance(data,bytes) else json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type",mime+"; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Security-Policy","default-src 'self'; object-src 'none'; base-uri 'none'")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.client_address[0]!=ALLOWED:
            return self.reply(403,{})
        path=urlsplit(self.path).path
        if path in FILES:
            name,mime=FILES[path]
            return self.reply(200,(HERE/name).read_bytes(),mime)
        if path=="/discover":
            try:
                return self.reply(200,self.server.manager.discover()[0])
            except Exception:
                return self.reply(503,{"error":"区域查询不完整，请重新扫描"})
        if path=="/areas":
            try:
                return self.reply(200,self.server.manager.areas())
            except Exception:
                return self.reply(200,{})
        if path=="/status":
            return self.reply(200,self.server.manager.public())
        if re.fullmatch("/history/r(?:[1-9]|1[0-2])",path):
            return self.reply(200,self.server.manager.history(path.split("/")[-1]))
        self.reply(404,{})

    def do_POST(self):
        if (self.client_address[0]!=ALLOWED or self.path!="/configure"
                or self.headers.get("X-Room-UI")!="2.0.2"
                or self.headers.get_content_type()!="application/json"):
            return self.reply(403,{})
        try:
            length=int(self.headers.get("Content-Length","0"))
            if not 0<length<=24576:
                raise ValueError("配置长度无效")
            msg=json.loads(self.rfile.read(length))
            result=self.server.manager.configure(msg)
        except ValueError as exc:
            return self.reply(400,{"error":str(exc)[:120]})
        except Exception:
            return self.reply(503,{"error":"无法保存，请检查 HA 连接与应用存储"})
        self.reply(200,result)


if __name__=="__main__":
    import signal
    manager=Manager("/data/room_environment.sqlite3")
    server=ThreadingHTTPServer(("0.0.0.0",8099),Handler)
    server.manager=manager
    def shutdown(*args):
        manager.stop.set()
        manager.wake.set()
        threading.Thread(target=server.shutdown,daemon=True).start()
    signal.signal(signal.SIGTERM,shutdown)
    runner=threading.Thread(target=manager.run,daemon=True)
    runner.start()
    print("Room Environment ready on Ingress",flush=True)
    server.serve_forever()
    manager.stop.set()
    manager.wake.set()
    runner.join(7)
    with manager.lock:
        workers=list(manager.busy.values())
    for worker in workers:
        worker.join(7)
    server.server_close()
