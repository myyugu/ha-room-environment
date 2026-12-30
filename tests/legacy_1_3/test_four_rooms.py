"""End-to-end simulated HA; no credentials, external HTTP or production DB."""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import sqlite3
import tempfile
import socket
from threading import Event, Thread
import time
import unittest
from unittest.mock import patch
from test_app import server, states, CFG, sample_response

UTC=timezone.utc
START=datetime(2026,1,1,12,0,tzinfo=UTC)


class FourRooms(unittest.TestCase):
    def setUp(self):
        self.now=START
        self.s={}
        self.reports={}
        self.calls=[]
        self.block=None
        self.error=None
        self.entered=Event()
        self.release=Event()
        self.fast=Event()
        self.cfg={}
        for i in range(1,5):
            c=dict(CFG,ac=f"climate.a{i}",temp=f"sensor.t{i}",rh=f"sensor.h{i}",
                   occupancy=[f"binary_sensor.b{i}"],name=f"Room {i}",eco=100)
            self.cfg[f"r{i}"]=c
            for src,dst in zip([CFG["ac"],CFG["temp"],CFG["rh"],CFG["occupancy"][0]],
                               [c["ac"],c["temp"],c["rh"],c["occupancy"][0]]):
                s=states(START)[src]
                s.update(entity_id=dst,last_updated=(START-timedelta(hours=4)).isoformat(),
                         last_reported=(START-timedelta(hours=4)).isoformat())
                if dst.startswith("binary"):
                    s.update(state="off",last_changed=(START-timedelta(hours=1)).isoformat())
                if dst.startswith("climate"):
                    s["attributes"].update(current_temperature=22,temperature=22)
                self.s[dst]=s
        self.tmp=tempfile.TemporaryDirectory()
        self.db=Path(self.tmp.name)/"data.db"
        self.m=server.Manager(self.db,self.fake)
        self.m.conf["rooms"]=self.cfg
        self.clock=patch("server.time.time",side_effect=lambda:self.now.timestamp())
        self.clock.start()
        self.mono=patch("server.time.monotonic",side_effect=lambda:self.now.timestamp())
        self.mono.start()

    def tearDown(self):
        self.release.set()
        self.join()
        self.clock.stop()
        self.mono.stop()
        self.m.db.close()
        self.tmp.cleanup()

    def join(self):
        with self.m.lock:
            workers=list(self.m.busy.values())
        for worker in workers:
            worker.join(3)
            self.assertFalse(worker.is_alive())

    def fake(self,path,body=None,*,dispatch=None):
        if path==self.error:
            if dispatch:
                dispatch(lambda:None)
            raise TimeoutError()
        if path=="config":
            return dict(unit_system={"temperature":"°C"},time_zone="UTC")
        if path=="states":
            return list(self.s.values())
        if path=="template":
            assert "s.last_reported" in body["template"]
            assert len(body["variables"]["ids"])==8
            data=sample_response(self.s,body,self.now)
            for r in data["rows"]:
                if not r.get("missing"):
                    r.update(reported=self.now.isoformat())
                r.update(self.reports.get(r["id"],{}))
            return data
        if path.startswith("states/"):
            ac=path.split("/")[-1]
            if self.block==("read",ac):
                self.entered.set()
                self.release.wait(3)
            return self.s[ac]
        if path.startswith("services/"):
            ac=body["entity_id"]
            dispatch(lambda:self.calls.append((ac,path)))
            if ac=="climate.a4":
                self.fast.set()
            if self.block==("write",ac):
                self.entered.set()
                self.release.wait(3)
            return []
        raise AssertionError(path)

    def sample(self,t=0,wait=True):
        self.now=START+timedelta(seconds=t)
        self.m.cycle(wait=wait)
        return self.m.public()

    def change(self,action,key="r1"):
        return self.m.configure(dict(action=action,key=key,rev=self.m.conf["rev"]))

    def seconds(self,key="r1"):
        return self.m.public()["eco_days"][key].get("2026-01-01",0)

    def demand(self):
        for c in self.cfg.values():
            self.s[c["ac"]]["attributes"]["temperature"]=26

    def test_stable_reading_with_cached_rest_time_for_six_hours(self):
        self.m.db.execute("PRAGMA synchronous=OFF")  # Disposable acceleration for 1444 simulated samples.
        for t in range(0,21601,60):
            for c in self.cfg.values():
                self.s[c["occupancy"][0]]["last_changed"]=START.isoformat()
            data=self.sample(t)
            for row in data["rows"].values():
                self.assertEqual((row["temp"],row["rh"]),(18,55))
                self.assertIsNone(row["sensors"]["temp"]["device_sample"])
                self.assertEqual(row["sensors"]["temp"]["age_s"],0)
                self.assertGreater(row["sensors"]["rh"]["rest_delta_s"],3600)
        self.assertEqual(len(data["rows"]),4)

    def test_missing_conflict_offline_and_stale_do_not_block_other_rooms(self):
        self.s["sensor.t1"]["state"]="17"
        self.sample()
        i=self.m.controllers["r1"].integral
        self.assertGreater(i,0)
        self.reports["sensor.t1"]=dict(value="18")
        self.reports["sensor.h2"]=dict(missing=True)
        self.reports["sensor.t3"]=dict(reported=(START-timedelta(seconds=1741)).isoformat())
        self.reports["sensor.h4"]=dict(reported=None)
        self.s["climate.a4"]["state"]="cool"
        count=len(self.calls)
        rows=self.sample(60)["rows"]
        self.assertEqual(rows["r1"]["sensors"]["temp"]["issue"],"同轮读数不一致")
        self.assertEqual(rows["r1"]["integral"],i)
        self.assertTrue(rows["r2"]["humidity_warning"])
        self.assertEqual(rows["r2"]["status"],"active")
        self.assertIn("30分钟",rows["r3"]["reason"])
        self.assertIn("时间",rows["r4"]["reason"])
        self.assertEqual(len(self.calls),count)
        self.reports.clear()
        self.assertEqual(self.sample(120)["rows"]["r1"]["temp"],17)

    def test_boundaries_and_no_request_time_fallback(self):
        for i,age in enumerate((1800,1801,-11,0),1):
            self.reports[f"sensor.t{i}"]=dict(reported=(START-timedelta(seconds=age)).isoformat())
        rows=self.sample()["rows"]
        self.assertEqual([rows[f"r{i}"]["temp"] for i in range(1,5)],[18,None,None,18])
        self.error="template"
        self.demand()
        rows=self.sample(120)["rows"]
        self.assertTrue(all(x.get("frozen") for x in rows.values()))
        self.assertFalse(self.calls)

    def test_pause_while_rechecking_cancels_writes(self):
        self.demand()
        self.block=("read","climate.a1")
        self.sample(wait=False)
        self.assertTrue(self.entered.wait(1))
        self.assertTrue(self.fast.wait(1))
        started=time.perf_counter()
        reply=self.change("pause")
        self.assertLess(time.perf_counter()-started,1)
        self.assertTrue(reply["paused"])
        before=len(self.calls)
        self.release.set()
        self.join()
        self.assertEqual(len(self.calls),before)
        self.assertNotIn("climate.a1",[a for a,_ in self.calls])

    def wire(self,stop_at):
        """Use production request serialization and a private socket pair for room 1."""
        client,self.peer=socket.socketpair()
        self.addCleanup(client.close)
        self.addCleanup(self.peer.close)
        self.peer.settimeout(2)
        self.writing=Event()
        self.waiting=Event()
        self.received=b""
        self.respond=Event()
        self.addCleanup(self.respond.set)
        case=self

        class LocalConnection(server.http.client.HTTPConnection):
            def connect(self):
                self.sock=client
                if stop_at=="connect":
                    case.entered.set()
                    case.release.wait(4)
                if stop_at=="connect_error":
                    raise ConnectionRefusedError()

            def send(self,data):
                if not case.writing.is_set():
                    case.writing.set()
                    if stop_at=="before_first_byte":
                        case.entered.set()
                        case.release.wait(4)
                elif stop_at=="body_error":
                    raise BrokenPipeError()
                super().send(data)

            def getresponse(self):
                with case.peer.makefile("rb") as f:
                    request=f.readline()
                    headers=server.http.client.parse_headers(f)
                    case.received=request+f.read(int(headers["Content-Length"]))
                case.waiting.set()
                case.respond.wait(4)
                case.peer.sendall(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\n[]")
                return super().getresponse()

        self.enterContext(patch.dict(server.os.environ,SUPERVISOR_TOKEN="demo"))
        self.enterContext(patch.object(server.http.client,"HTTPConnection",LocalConnection))

        def route(path,body=None,*,dispatch=None):
            if dispatch and body["entity_id"]=="climate.a1":
                return server.api(path,body,dispatch=dispatch)
            return self.fake(path,body,dispatch=dispatch)
        self.m.call=route

    def cancelled_before_send(self,action,kind):
        self.wire("connect")
        self.demand()
        if kind=="fan_mode":
            self.cfg["r1"].update(fan=True,night="11:00",morning="14:00",night_guard=False)
            self.s["climate.a1"]["attributes"].update(temperature=22,fan_mode="boost")
        self.sample(wait=False)
        self.assertTrue(self.entered.wait(2))
        self.assertTrue(self.fast.wait(2))
        self.assertNotIn("r1",[f["room"] for f in self.m.public()["inflight"]])
        reply=self.change(action)
        self.assertTrue(reply["paused"] or not reply["rooms"]["r1"]["enabled"])
        self.assertNotIn("r1",[f["room"] for f in reply["inflight"]])
        # Even a quick resume must not resurrect the old intent.
        self.change("resume" if action=="pause" else "toggle")
        self.release.set()
        self.join()
        self.assertFalse(self.writing.is_set())
        self.assertEqual(self.peer.recv(1),b"")
        self.assertFalse(self.m.db.execute("SELECT 1 FROM delivery WHERE ac='climate.a1'").fetchone())
        row=self.m.history("r1")[-1]
        self.assertEqual(row["requests"][kind]["phase"],"cancelled")
        self.assertNotIn("set_"+kind+"_sent",row)

    def test_pause_cancels_prepared_temperature_before_first_http_byte(self):
        self.cancelled_before_send("pause","temperature")

    def test_room_pause_cancels_prepared_fan_before_first_http_byte(self):
        self.cancelled_before_send("toggle","fan_mode")

    def test_pause_cannot_ack_between_durable_record_and_first_byte(self):
        self.wire("before_first_byte")
        self.demand()
        self.sample(wait=False)
        self.assertTrue(self.entered.wait(2))
        self.assertTrue(self.fast.wait(2))
        with self.m.lock:
            self.assertTrue(self.m.db.execute("SELECT 1 FROM delivery WHERE ac='climate.a1'").fetchone())
        self.assertNotIn("r1",[f["room"] for f in self.m.public()["inflight"]])
        self.assertFalse(self.change("toggle","r4")["rooms"]["r4"]["enabled"])
        result=[]
        started=Event()
        done=Event()
        def pause():
            started.set()
            result.append(self.change("pause"))
            done.set()
        worker=Thread(target=pause,daemon=True)
        worker.start()
        self.assertTrue(started.wait(1))
        self.assertFalse(done.wait(.1))
        self.release.set()
        self.assertTrue(self.waiting.wait(2))
        worker.join(2)
        self.assertTrue(done.is_set())
        self.assertTrue(result[0]["paused"])
        self.assertEqual([v["room"] for v in result[0]["inflight"]],["r1"])
        request,body=self.received.split(b"\r\n")
        self.assertEqual(request,b"POST /core/api/services/climate/set_temperature HTTP/1.1")
        self.assertEqual(json.loads(body),dict(entity_id="climate.a1",temperature=22))
        self.respond.set()
        self.join()
        self.assertFalse(self.m.public()["inflight"])
        self.assertEqual(self.peer.recv(1),b"")

    def test_connect_error_does_not_create_pending_request(self):
        self.wire("connect_error")
        self.demand()
        row=self.sample()["rows"]["r1"]
        self.assertFalse(self.writing.is_set())
        self.assertEqual(row["requests"]["temperature"]["phase"],"not_sent")
        self.assertFalse(row["temperature_pending"])
        self.assertFalse(self.m.public()["inflight"])

    def test_incomplete_http_body_is_uncertain_and_not_replayed(self):
        self.wire("body_error")
        self.demand()
        row=self.sample()["rows"]["r1"]
        self.assertTrue(self.peer.recv(1024).startswith(b"POST "))
        self.assertNotIn("set_temperature_sent",row)
        self.assertFalse(self.m.public()["inflight"])
        self.assertIn("发送失败",row["reason"])
        self.assertTrue(row["temperature_pending"])
        self.m.call=self.fake
        self.sample(120)
        self.assertNotIn("climate.a1",[ac for ac,_ in self.calls])

    def test_active_request_visible_pause_blocks_second_action_no_duplicate(self):
        self.demand()
        self.cfg["r1"].update(fan=True,night="11:00",morning="14:00")
        self.s["climate.a1"]["attributes"]["fan_mode"]="boost"
        self.block=("write","climate.a1")
        self.sample(wait=False)
        self.assertTrue(self.entered.wait(1))
        self.assertTrue(self.fast.wait(1))
        self.assertIn("r1",[f["room"] for f in self.change("toggle")["inflight"]])
        self.change("toggle")
        self.sample(1,wait=False)
        self.release.set()
        self.join()
        self.assertFalse(self.m.public()["inflight"])
        self.assertEqual([p for a,p in self.calls if a=="climate.a1"],["services/climate/set_temperature"])
        self.sample(60)
        for ac in self.cfg.values():
            self.assertEqual(self.calls.count((ac["ac"],"services/climate/set_temperature")),1)
        self.assertIn(("climate.a1","services/climate/set_fan_mode"),self.calls)

    def test_failed_room_does_not_block_others_or_repeat(self):
        self.demand()
        self.error="states/climate.a1"
        rows=self.sample()["rows"]
        self.assertEqual(len(self.calls),3)
        self.assertEqual(rows["r1"]["status"],"issue")
        self.sample(1)
        self.assertEqual(len(self.calls),3)

    def test_counts_and_no_estimated_gaps(self):
        self.sample()
        self.sample(60)
        self.assertEqual([self.seconds(k) for k in self.cfg],[60]*4)
        self.s["climate.a1"]["state"]="off"
        self.s["binary_sensor.b2"]["state"]="unavailable"
        self.s["sensor.t3"]["state"]="unavailable"
        self.s["climate.a4"]["attributes"]["hvac_action"]="idle"
        self.sample(120)
        self.sample(180)
        self.assertEqual([self.seconds(k) for k in self.cfg],[60]*4)
        self.assertEqual(self.m.rows["r3"]["temp"],None)
        self.s["climate.a1"]["state"]="heat"
        self.sample(240)
        self.sample(300)
        self.assertEqual(self.seconds(),120)
        self.sample(480)
        self.assertEqual(self.seconds(),120)
        self.change("pause")
        self.sample(500)
        self.change("resume")
        self.sample(520)
        self.assertEqual(self.seconds(),120)
        self.sample(580)
        self.assertEqual(self.seconds(),180)
        self.error="states"
        with self.assertRaises(TimeoutError):
            self.sample(600)
        self.error=None
        self.sample(640)
        self.assertEqual(self.seconds(),180)

    def test_late_confirmation_from_comfort_cannot_start_eco_clock(self):
        self.demand()
        self.s["binary_sensor.b1"]["state"]="on"
        self.sample()
        cmd=self.m.controllers["r1"].commands["temperature"]
        self.assertNotIn("eco_target",cmd)
        self.s["climate.a1"]["attributes"]["temperature"]=cmd["expected"]
        self.s["binary_sensor.b1"]["state"]="off"
        row=self.sample(60)["rows"]["r1"]
        self.assertTrue(row["eco"])
        self.assertEqual(row["feedback"]["temperature"]["phase"],"confirmed")
        self.assertFalse(row["eco_verified"])

    def test_action_must_agree_with_mode_when_available(self):
        for i,action in enumerate(("heating",None,"unknown","cooling"),1):
            self.s[f"climate.a{i}"]["attributes"]["hvac_action"]=action
        self.sample()
        self.sample(60)
        self.assertEqual([self.seconds(k) for k in self.cfg],[60,0,0,0])

    def test_restart_legacy_database_and_history(self):
        self.m.db.close()
        with sqlite3.connect(self.db) as db:
            for table in ("delivery","eco_daily","eco_watermark"):
                db.execute("DROP TABLE "+table)
            prefs=dict(self.m.conf)
            for c in prefs["rooms"].values():
                c["occupancy"]=c["occupancy"][0]
                c.pop("night_guard")
            db.execute("INSERT INTO prefs VALUES(1,?)",(json.dumps(prefs),))
            db.execute("INSERT INTO log VALUES('r1',?,?)",(START.timestamp()-60,'{"legacy":true}'))
        db.close()
        self.m=server.Manager(self.db,self.fake)
        self.sample()
        self.sample(60)
        self.assertTrue(self.m.history("r1")[0]["legacy"])
        self.assertEqual(self.seconds(),60)
        self.m.db.close()
        self.m=server.Manager(self.db,self.fake)
        self.sample(120)
        self.assertEqual(self.seconds(),60)
        self.sample(180)
        self.assertEqual(self.seconds(),120)
        self.sample(16*86400)
        self.assertEqual(self.m.db.execute("SELECT seconds FROM eco_daily WHERE room='r1' AND day='2026-01-01'").fetchone()[0],120)
        self.assertFalse(self.m.db.execute("SELECT 1 FROM log WHERE entry LIKE '%legacy%'").fetchone())

    def test_local_midnight_backward_clock_and_no_overlap(self):
        zone=timezone(timedelta(hours=8))
        start=int(datetime(2026,1,1,23,59,40,tzinfo=zone).timestamp())
        row=dict(time=start,status="active",regulating=True,eco=True,mode="heat",temp=19,base=20,
                 target=18,setting=21,proposal=21,presence="off")
        for offset in (0,60,30,60,120):
            self.m.ledger.observe("r1",dict(row,time=start+offset),zone)
        self.assertEqual(self.m.ledger.recent("r1",datetime(2026,1,2).date()),
                         {"2026-01-01":20,"2026-01-02":100})

    def test_no_credit_unconfirmed_or_paused(self):
        self.demand()
        self.sample()
        self.sample(60)
        self.assertEqual(self.seconds(),0)
        self.s["climate.a1"]["attributes"]["temperature"]=22
        self.sample(120)
        self.sample(180)
        self.assertEqual(self.seconds(),60)
        self.change("toggle")
        self.sample(240)
        self.assertEqual(self.seconds(),60)
        self.assertEqual(self.seconds("r2"),0)

    def test_two_minute_pi_clock_and_unchanged_curve(self):
        sampled=[t for t in (0,60,118,180,240) if "output" in self.sample(t)["rows"]["r1"]]
        self.assertEqual(sampled,[0,118,240])

    def test_timeout_then_late_ack_or_restart_never_blindly_repeats(self):
        self.demand()
        with self.m.db:
            self.m.db.execute("INSERT INTO prefs VALUES(1,?)",(json.dumps(self.m.conf),))
        self.error="services/climate/set_temperature"
        rows=self.sample()["rows"]
        self.assertTrue(all("调用失败" in r["reason"] for r in rows.values()))
        self.m.db.close()
        self.m=server.Manager(self.db,self.fake)
        self.error=None
        self.sample(120)
        self.assertFalse(self.calls)
        for c in self.cfg.values():
            self.s[c["ac"]]["attributes"]["temperature"]=22
        rows=self.sample(180)["rows"]
        self.assertFalse(self.calls)
        self.assertTrue(all(r["feedback"]["temperature"]["phase"]=="recovered" for r in rows.values()))

    def test_rest_value_matches_but_report_is_missing(self):
        self.demand()
        self.reports["sensor.t1"]=dict(reported=None)
        self.reports["sensor.t2"]=dict(reported="bad-date")
        self.reports["sensor.t3"]=dict(unit="°F")
        self.reports["sensor.t4"]=dict(value="unavailable")
        rows=self.sample()["rows"]
        self.assertFalse(self.calls)
        self.assertTrue(all(r["temp"] is None and r["sensors"]["temp"]["issue"] for r in rows.values()))

    def test_expiry_between_snapshot_and_dispatch(self):
        self.demand()
        self.reports["sensor.t1"]=dict(reported=(START-timedelta(seconds=1799)).isoformat())
        self.block=("read","climate.a1")
        self.sample(wait=False)
        self.assertTrue(self.entered.wait(1))
        self.now+=timedelta(seconds=3)
        self.release.set()
        self.join()
        self.assertNotIn("climate.a1",[ac for ac,_ in self.calls])
        self.assertIn("采样过期",self.m.public()["rows"]["r1"]["reason"])

    def test_template_transport_shape(self):
        import sampling
        with patch.dict(server.os.environ,SUPERVISOR_TOKEN="demo"), patch.object(server.http.client,"HTTPConnection") as http:
            res=http.return_value.getresponse.return_value
            res.status=200
            res.read.return_value=b'{"at":"2026-01-01T12:00:00+00:00","rows":[]}'
            body={"template":sampling.TEMPLATE,"variables":{"ids":["sensor.t1"]}}
            self.assertEqual(server.api("template",body)["rows"],[])
            args=http.return_value.request.call_args.args
            self.assertEqual(args[:2],("POST","/core/api/template"))
            self.assertEqual(json.loads(args[2]),body)
            self.assertNotIn("sensor.t1",sampling.TEMPLATE)
