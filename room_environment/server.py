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
from eco import Ledger
from controller import Room, DEFAULT, check, quiet, measurement, fan_choices, fan_mapping
from presence import kind, paired_sources, sources

HERE=Path(__file__).parent
ALLOWED="172.30.32.2"
FILES={"/":("index.html","text/html"),"/ui.js":("ui.js","text/javascript"),
       "/style.css":("style.css","text/css")}


class DispatchCancelled(Exception):
    """No HTTP service request was written."""


def api(path,body=None,*,dispatch=None):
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
            today=datetime.fromtimestamp(time.time(),self.zone).date() if self.zone else None
            days={k:self.ledger.recent(k,today) for k in self.conf["rooms"]} if today else {}
            return dict(today=today.isoformat() if today else None,eco_days=days,
                        inflight=list(self.inflight.values()),**self.conf,defaults=DEFAULT,rows=dict(self.rows),devices=self.devices,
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
        else:
            cfg=None
        if action in ("pause","resume"):
            gates=self.write_gates.values()
        elif isinstance(key,str) and key in self.write_gates:
            gates=(self.write_gates[key],)
        else:
            raise ValueError("无效房间")
        # Lock order is always room gate(s) in numeric order, then state.
        # Never wait for a socket while holding the shared state lock.
        with ExitStack() as stack:
            for gate in gates:
                stack.enter_context(gate)
            return self._configure(msg,action,key,cfg)

    def _configure(self,msg,action,key,cfg):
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
                    rooms[key]=cfg.copy()
                elif key in rooms and action=="delete":
                    if rooms[key]["ac"] in self.busy:
                        raise ValueError("请在本轮处理完成后删除房间")
                    del rooms[key]
                elif key in rooms and action=="toggle":
                    rooms[key]["enabled"]=not rooms[key]["enabled"]
                else:
                    raise ValueError("操作或房间无效")
            new["rev"]+=1
            with self.db:
                if action=="delete":
                    self.ledger.delete(key)
                    self.db.execute("DELETE FROM log WHERE room=?",(key,))
                self.db.execute("INSERT OR REPLACE INTO prefs VALUES(1,?)",(json.dumps(new),))
            old=self.conf["rooms"].get(key) if action=="save" else None
            for changed in (rooms if action in ("pause","resume") else [key]):
                self.generation[changed]=self.generation.get(changed,0)+1
                self.ledger.forget(changed)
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

    def _allowed(self,key,c,generation):
        if self.stop.is_set():
            return False
        active=self.conf["rooms"].get(key)
        return (self.generation.get(key,0)==generation and not self.conf["paused"]
                and active is not None and active["enabled"] and active["ac"]==c["ac"])

    def _persist(self,ac,mode,kind,cmd):
        self.db.execute("INSERT OR REPLACE INTO delivery VALUES(?,?,?,?)",
                        (ac,mode,kind,json.dumps(cmd)))

    def _recover(self,c,ctl,mode,now):
        # Survive pause, short disconnects and restart without replaying a write.
        for kind,raw in self.db.execute("SELECT kind,cmd FROM delivery WHERE ac=? AND mode=?",
                                         (c["ac"],mode)):
            cmd=json.loads(raw)
            if kind=="fan_mode" and not c["fan"]:
                continue
            if 0<=now-cmd["at"]<=1800:
                ctl.commands.setdefault(kind,cmd)
                if kind=="fan_mode":
                    ctl.fan_until=max(ctl.fan_until,cmd["at"]+300)

    def _validate_write(self,key,c,generation,row,zone,kind,value,attrs,now):
        if not self._allowed(key,c,generation):
            raise DispatchCancelled("暂停或配置变化，取消")
        if not sampling.usable_at(row,now) or not -10<=now-row["time"]<=30:
            raise DispatchCancelled("采样过期，取消")
        if kind=="fan_mode" and (not fan_mapping(c,attrs) or
                (value==c["high"] and quiet(c,datetime.fromtimestamp(now,zone)))):
            raise DispatchCancelled("时段或档位变化，跳过")

    def send(self,c,ctl,row,zone,key,generation):
        ac=c["ac"]
        for kind,attr,label in (("temperature","setting","reason"),("fan_mode","fan","fan_reason")):
            service="set_"+kind
            if service not in row:
                continue
            with self.lock:
                if not self._allowed(key,c,generation):
                    row[label]="暂停或配置变化，取消"
                    row["delivery_issue"]=True
                    continue
            value=row[service]
            stage="复核"
            try:
                actual=self.call("states/"+ac)
                a=actual.get("attributes",{})
                if actual["state"]!=row["mode"] or a.get(kind)!=row[attr]:
                    row[label]="设备状态变化，跳过"
                    row["delivery_issue"]=True
                    continue
                stage="连接"
                cmd=None
                with self.lock:
                    now=time.time()
                    self._validate_write(key,c,generation,row,zone,kind,value,a,now)
                    # A prepared intent is neither a pending ACK nor a restart retry.
                    row.setdefault("requests",{})[kind]=dict(phase="prepared",at=now,expected=value)

                def dispatch(write):
                    nonlocal stage,cmd
                    with self.write_gates[key]:
                        with self.lock:
                            now=time.time()
                            self._validate_write(key,c,generation,row,zone,kind,value,a,now)
                            stage="登记"
                            ctl.record(row,kind,value,now)
                            cmd=ctl.commands[kind]
                            with self.db:
                                self._persist(ac,row["mode"],kind,cmd)
                        # Pause cannot acknowledge between journaling and writing.
                        # Keep only this room's gate until the full POST is written.
                        stage="发送"
                        write()
                        stage="调用"
                        with self.lock:
                            self.inflight[ac]=dict(room=key,kind=kind,value=value,at=int(time.time()))
                            row[service+"_sent"]=True

                self.call("services/climate/"+service,{"entity_id":ac,kind:value},dispatch=dispatch)
                if kind=="fan_mode":
                    with self.lock:
                        ctl.fan_until=time.time()+300
                row[label]="已请求 "+str(value)+("°C" if kind=="temperature" else "")
            except DispatchCancelled as exc:
                row[label]=str(exc)
                row["delivery_issue"]=True
                row.setdefault("requests",{})[kind]=dict(phase="cancelled",expected=value)
            except Exception as exc:
                detail=str(exc) if re.fullmatch(r"HA HTTP [0-9]{3}",str(exc)) else type(exc).__name__
                error=stage+"失败 · "+detail
                row[label]=error
                row["delivery_issue"]=True
                with self.lock:
                    if stage=="连接":
                        row["requests"][kind].update(phase="not_sent",error=error)
                    elif stage in ("发送","调用"):
                        ctl.fail(cmd,time.time(),error)
                        if stage=="发送" or isinstance(exc,(TimeoutError,ConnectionError)):
                            cmd["retry_at"]=max(cmd["retry_at"],cmd["at"]+180)
                        row["requests"][kind]=cmd.copy()
                        with self.db:
                            self._persist(ac,row["mode"],kind,cmd)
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
        if row.get("mode") in ("off","dry","fan_only","auto","heat_cool"):
            return "standby"
        if (row.get("fan_invalid") or row.get("delivery_issue")
                or any("error" in cmd for cmd in ctl.commands.values())
                or not row.get("regulating")):
            return "issue"
        return "active"

    def _room(self,key,c,gen,states,local,mono,rev):
        ac=c["ac"]
        zone=local.tzinfo
        paused=not c["enabled"]
        try:
            with self.lock:
                if gen!=self.generation.get(key,0) or self.stop.is_set():
                    return
                ctl=self.controllers.setdefault(key,Room())
                mode=states.get(ac,{}).get("state")
                if not paused and mode in ("heat","cool"):
                    if ctl.mode is None:
                        ctl.mode=mode
                    if ctl.mode==mode:
                        self._recover(c,ctl,mode,local.timestamp())
                row=ctl.evaluate(c,states,local,mono)
                row["revision"]=rev
                if not paused and mode in ("heat","cool"):
                    with self.db:
                        for kind in row.get("feedback",{}):
                            if kind in ctl.commands:
                                self._persist(ac,mode,kind,ctl.commands[kind])
                            else:
                                self.db.execute("DELETE FROM delivery WHERE ac=? AND mode=? AND kind=?",
                                                (ac,mode,kind))
            if not paused:
                self.send(c,ctl,row,zone,key,gen)
            with self.lock:
                row["temperature_pending"]="temperature" in ctl.commands
                current=gen==self.generation.get(key,0)
                row["status"]="paused" if paused else self.status(row,ctl)
                if not current:
                    row["superseded"]=True
                if key not in self.conf["rooms"] or self.conf["rooms"][key]["ac"]!=ac:
                    return
                with self.db:
                    if current and not self.error and self.last==row["time"]:
                        self.ledger.observe(key,row,zone)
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
                    self.rows[key]=dict(time=int(local.timestamp()),status="issue",
                                        reason="本房间采样或存储异常 · "+type(exc).__name__)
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
            if settings.get("unit_system",{}).get("temperature")!="°C":
                raise ValueError("HA temperature unit must be Celsius")
            states=entities(self.call("states"))
            devices=inventory(states)
            states=sampling.batch(self.call,rooms,states,time.time)
            local=datetime.fromtimestamp(time.time(),zone)
            mono=time.monotonic()
        except Exception:
            with self.lock:
                self.ledger.anchor.clear()
                self.error="HA 采样失败，暂停本轮输出"
            raise
        jobs=[]
        with self.lock:
            if rev!=self.conf["rev"] or self.stop.is_set():
                self.ledger.anchor.clear()
                return
            self.devices=devices
            self.error=""
            self.zone=zone
            self.last=int(local.timestamp())
            with self.db:
                self.db.execute("DELETE FROM log WHERE stamp<?",(self.last-14*86400,))
            for key,c in rooms.items():
                ac=c["ac"]
                if ac in self.busy:
                    self.ledger.forget(key)
                    continue
                cfg=dict(c,enabled=c["enabled"] and not paused)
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
    with manager.lock:
        workers=list(manager.busy.values())
    for worker in workers:
        worker.join(7)
    server.server_close()
