"""Standalone HAOS app. All persistent state stays in the app's /data."""
import http.client
import json
import os
import re
import sqlite3
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from controller import Room, DEFAULT, check, quiet, measurement, fan_choices, fan_mapping
from presence import kind, paired_sources, sources

HERE=Path(__file__).parent
ALLOWED="172.30.32.2"
FILES={"/":("index.html","text/html"),"/ui.js":("ui.js","text/javascript"),
       "/style.css":("style.css","text/css")}


def api(path,body=None):
    conn=http.client.HTTPConnection("supervisor",80,timeout=6)
    try:
        headers={"Authorization":"Bearer "+os.environ["SUPERVISOR_TOKEN"],
                 "Content-Type":"application/json"}
        conn.request("GET" if body is None else "POST","/core/api/"+path,
                     None if body is None else json.dumps(body).encode(),headers)
        res=conn.getresponse()
        if res.status not in (200,201):
            raise RuntimeError("HA HTTP "+str(res.status))
        return json.loads(res.read())
    finally:
        conn.close()


def entities(rows):
    return {s["entity_id"]:s for s in rows
            if s["entity_id"].startswith(("sensor.","climate.")) or kind(s)}


def inventory(states):
    options=[]
    pairs=paired_sources(states)
    paired=set(pairs.values())
    for eid,s in sorted(states.items()):
        a=s.get("attributes",{})
        unit=next((u for u in ("°C","%") if measurement(a,u)),None)
        domain=eid.split(".")[0]
        typ=kind(s)
        if not typ and domain!="climate" and (domain!="sensor" or unit not in ("°C","%")):
            continue
        options.append(dict(id=eid,name=a.get("friendly_name",eid),unit=unit,kind=typ,
                            auxiliary=eid in paired,paired=eid in pairs,
                            domain=domain,levels=fan_choices(a) if domain=="climate" else None))
    return options


class Manager:
    def __init__(self,path,request=api):
        self.call=request
        self.db=sqlite3.connect(path,check_same_thread=False)
        self.lock=threading.RLock()
        self.wake=threading.Event()
        self.stop=threading.Event()
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS prefs(id INTEGER PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS log(room TEXT, stamp INTEGER, entry TEXT);
        CREATE INDEX IF NOT EXISTS by_room ON log(room,stamp);
        """)
        stored=self.db.execute("SELECT value FROM prefs WHERE id=1").fetchone()
        self.conf=json.loads(stored[0]) if stored else {"paused":False,"rooms":{},"rev":0}
        for room in self.conf["rooms"].values():
            room["occupancy"]=sources(room)
            room.setdefault("night_guard", True)
        self.controllers={}
        self.rows={}
        self.devices=[]
        self.error="正在连接 HA"
        self.last=0

    def public(self):
        with self.lock:
            return dict(**self.conf,defaults=DEFAULT,rows=dict(self.rows),devices=self.devices,
                        error=self.error,last=self.last)

    def configure(self,msg):
        if not isinstance(msg,dict):
            raise ValueError("请求格式有误")
        action=msg.get("action")
        key=msg.get("key","")
        if action=="save":
            states=entities(self.call("states"))
            cfg=msg.get("config")
            check(cfg,states)
        with self.lock:
            new=json.loads(json.dumps(self.conf))
            rooms=new["rooms"]
            if action!="pause" and msg.get("rev")!=new["rev"]:
                raise ValueError("配置已变化，请刷新后再试")
            if action in ("pause","resume"):
                new["paused"]=action=="pause"
            else:
                if not isinstance(key,str) or not re.fullmatch(r"r(?:[1-9]|1[0-2])",key):
                    raise ValueError("无效房间")
                if action=="save":
                    if any(c["ac"]==cfg["ac"] for k,c in rooms.items() if k!=key):
                        raise ValueError("该空调已绑定，不能重复控制")
                    rooms[key]=cfg.copy()
                elif key in rooms and action=="delete":
                    del rooms[key]
                    with self.db:
                        self.db.execute("DELETE FROM log WHERE room=?",(key,))
                elif key in rooms and action=="toggle":
                    rooms[key]["enabled"]=not rooms[key]["enabled"]
                else:
                    raise ValueError("操作或房间无效")
            new["rev"]+=1
            with self.db:
                self.db.execute("INSERT OR REPLACE INTO prefs VALUES(1,?)",(json.dumps(new),))
            old=self.conf["rooms"].get(key) if action=="save" else None
            self.conf=new
            if action in ("pause","resume"):
                self.controllers.clear()
                self.rows.clear()
            else:
                if (old and old["enabled"] and cfg["enabled"] and old["ac"]==cfg["ac"]
                        and key in self.controllers):
                    self.controllers[key].reconfigure(old,cfg)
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

    def send(self,c,ctl,row,zone):
        for kind,attr,label in (("temperature","temperature","reason"),
                                ("fan_mode","fan_mode","fan_reason")):
            service="set_"+kind
            if service not in row:
                continue
            value=row[service]
            stage="复核"
            try:
                actual=self.call("states/"+c["ac"])
                a=actual.get("attributes",{})
                if (self.stop.is_set() or actual["state"]!=row["mode"] or
                        a.get(attr)!=row["setting" if kind=="temperature" else "fan"]):
                    row[label]="设备状态变化，跳过"
                    continue
                if kind=="fan_mode":
                    if not fan_mapping(c,a) or (
                        value==c["high"] and quiet(c,datetime.now(zone))):
                        row[label]="时段或档位变化，跳过"
                        continue
                stage="调用"
                self.call("services/climate/"+service,{"entity_id":c["ac"],kind:value})
                sent=time.time()
                ctl.record(row,kind,value,sent)
                if kind=="fan_mode":
                    ctl.fan_until=sent+300
                row[label]="已请求 "+str(value)+("°C" if kind=="temperature" else "")
                row[service+"_sent"]=True
                print("climate", service, "requested",flush=True)
            except Exception as exc:
                # Only carry a known status or class into the room log, never a raw response.
                detail=str(exc) if re.fullmatch(r"HA HTTP [0-9]{3}",str(exc)) else type(exc).__name__
                error=stage+"失败 · "+detail
                ctl.record(row,kind,value,time.time(),error)
                row[label]=error
                print("climate",service,type(exc).__name__,flush=True)

    @staticmethod
    def status(row,ctl):
        if row.get("mode") in ("off","dry","fan_only","auto","heat_cool"):
            return "standby"
        if (row.get("fan_invalid") or any("error" in cmd for cmd in ctl.commands.values())
                or not (row.get("manual") or row.get("regulating"))):
            return "issue"
        return "manual" if row.get("manual") else "active"

    def cycle(self):
        with self.lock:
            rev=self.conf["rev"]
        settings=self.call("config")
        zone=timezone.utc if settings["time_zone"]=="UTC" else ZoneInfo(settings["time_zone"])
        if settings.get("unit_system",{}).get("temperature")!="°C":
            raise ValueError("HA temperature unit must be Celsius")
        states=entities(self.call("states"))
        with self.lock:
            self.devices=inventory(states)
            self.error=""
            self.last=int(time.time())
            keys=list(self.conf["rooms"])
            with self.db:
                self.db.execute("DELETE FROM log WHERE stamp<?",(self.last-14*86400,))
        for key in keys:
            with self.lock:
                if self.conf["rev"]!=rev or self.stop.is_set():
                    break
                c=self.conf["rooms"][key]
                paused=self.conf["paused"] or not c["enabled"]
                ctl=self.controllers.setdefault(key,Room())
                try:
                    row=ctl.evaluate(dict(c,enabled=not paused),states,datetime.now(zone))
                    if not paused:
                        self.send(c,ctl,row,zone)
                except Exception as exc:
                    print("room",key,type(exc).__name__,flush=True)
                    row=dict(time=int(time.time()),reason="设备数据异常，跳过本轮")
                row["status"]="paused" if paused else self.status(row,ctl)
                self.rows[key]=row
                with self.db:
                    self.db.execute("INSERT INTO log VALUES(?,?,?)",
                                    (key,row["time"],json.dumps(row,ensure_ascii=False)))

    def run(self):
        while not self.stop.is_set():
            self.wake.clear()
            start=time.monotonic()
            try:
                self.cycle()
            except Exception as exc:
                print("cycle",type(exc).__name__,flush=True)
                with self.lock:
                    self.error="本轮已中止，请检查 HA 连接、时区、摄氏度单位和应用存储"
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
        if path=="/status":
            return self.reply(200,self.server.manager.public())
        if re.fullmatch("/history/r(?:[1-9]|1[0-2])",path):
            return self.reply(200,self.server.manager.history(path.split("/")[-1]))
        self.reply(404,{})

    def do_POST(self):
        if (self.client_address[0]!=ALLOWED or self.path!="/configure"
                or self.headers.get("X-Room-UI")!="1"
                or self.headers.get_content_type()!="application/json"):
            return self.reply(403,{})
        try:
            length=int(self.headers.get("Content-Length","0"))
            if not 0<length<=8192:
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
    server.server_close()
