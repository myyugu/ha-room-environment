"""B5 regressions: fictional HA service writes only; never a real device."""
import copy
import json
import sqlite3
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"room_environment"))
from controller import DEFAULT, Room
from guards import FanGuard, CoastGuard, ReturnGuard
from server import Manager, DispatchCancelled
import profiles

T0=datetime(2026,1,1,12,tzinfo=timezone.utc)
AC="climate.synthetic"
TEMP="sensor.synthetic"

class FakeHA:
    def __init__(self,mode="heat",setting=16):
        self.now=T0.timestamp();self.mode=mode;self.setting=setting;self.temp=22.5 if mode=="heat" else 23.5
        self.fan="auto";self.context="initial";self.action="heating" if mode=="heat" else "cooling"
        self.writes=[];self.unknown=False;self.protected=False;self.opening=False;self.ack_delay=0
        self.sensor_stamp=None;self.climate_stamp=None;self.reports=True
    def iso(self,when=None):
        return datetime.fromtimestamp(self.now if when is None else when,timezone.utc).isoformat()
    def state(self,eid):
        if eid==AC:
            reported=self.iso(self.climate_stamp)
            attrs=dict(temperature=self.setting,current_temperature=self.temp+1,min_temp=16,max_temp=30,target_temp_step=1,
                       supported_features=393,fan_mode=self.fan,fan_modes=["auto","low","medium","high"],
                       hvac_modes=["off","heat","cool"],hvac_action=self.action)
            if self.protected:attrs["defrost"]=True
            return dict(entity_id=eid,state=self.mode,attributes=attrs,context={"id":self.context},
                        last_reported=reported,last_changed=reported,last_updated=reported)
        if eid in (TEMP,"sensor.synthetic2"):
            reported=self.iso(self.sensor_stamp)
            return dict(entity_id=eid,state=str(self.temp),attributes={"device_class":"temperature","unit_of_measurement":"°C"},
                        last_reported=reported,last_updated=reported,last_changed=reported)
        return dict(entity_id=eid,state="on" if self.opening else "off",attributes={"device_class":"opening"})
    def call(self,path,body=None,*,dispatch=None):
        if path=="config":
            return {"time_zone":"UTC","unit_system":{"temperature":"°C"}}
        if path=="states":
            return [self.state(eid) for eid in (AC,TEMP,"sensor.synthetic2")]
        if path.startswith("states/"):
            return self.state(path[7:])
        if path=="template":
            rows=[]
            for eid in body["variables"]["ids"]:
                s=self.state(eid);a=s["attributes"]
                if eid==AC:
                    if not self.reports:continue
                    rows.append(dict(id=eid,mode=s["state"],fan=a["fan_mode"],target=a["temperature"],
                                     action=a["hvac_action"],context=self.context,reported=s["last_reported"],updated=s["last_updated"]))
                else:
                    rows.append(dict(id=eid,value=s["state"],unit=a["unit_of_measurement"],kind=a["device_class"],
                                     reported=s["last_reported"],updated=s["last_updated"]))
            return dict(at=self.iso(),rows=rows)
        if path.startswith("services/climate/"):
            kind=path.rsplit("/",1)[1][4:]
            assert dispatch
            def written():
                self.writes.append((kind,body[kind]))
                self.context="local-"+str(len(self.writes))
                if kind=="hvac_mode":
                    self.mode=body[kind]
                    self.action={"heat":"heating","cool":"cooling","off":"off"}[self.mode]
                elif kind=="fan_mode":self.fan=body[kind]
                elif kind=="temperature":self.setting=body[kind]
            dispatch(written)
            if self.unknown:return []
            response=self.state(AC)
            if kind=="hvac_mode" and body[kind]=="off" and self.ack_delay:
                response.update(last_changed=self.iso(self.now+self.ack_delay),
                                last_reported=self.iso(self.now+self.ack_delay))
            return [response]
        raise AssertionError("unexpected synthetic path: "+path)

class Fixture:
    def __init__(self,ha=None,db=":memory:",**cfg):
        self.ha=ha or FakeHA()
        self.cfg={**DEFAULT,**profiles.NEW,"name":"Synthetic","ac":AC,"temp":TEMP,
                  "basis":"target","eco":0,"heat":20,"cool":26,"kp":3,"ki":1,"observe":False,"native_step":True,
                  "night_guard":False,"power_coast":True,"power_coast_verified":True,
                  "fan":False,"cool_fan":False,**cfg}
        self.cfg["_power_qualified"]=self.cfg.get("power_coast") is True and self.cfg.get("power_coast_verified") is True
        self.manager=Manager(db,request=self.ha.call)
        self.manager.conf["rooms"]={"r1":{k:v for k,v in self.cfg.items() if not k.startswith("_")}}
        if self.cfg["_power_qualified"]:
            with self.manager.db:
                self.manager.db.execute("INSERT OR REPLACE INTO power_qual VALUES(?,?,?)",
                                        ("r1",AC,json.dumps((AC+"device",()))))
        self.manager.zone=timezone.utc
        self.manager.identities=lambda ids:{x:(x+"device",()) for x in ids}
    def step(self,m,temp=None):
        h=self.ha;h.now=(T0+timedelta(minutes=m)).timestamp()
        if temp is not None:h.temp=temp
        states={AC:h.state(AC),TEMP:h.state(TEMP)}
        if self.cfg["opening"]:states[self.cfg["opening"]]=h.state(self.cfg["opening"])
        from sampling import batch
        states=batch(h.call,{"r1":self.cfg},states,lambda:h.now)
        self.manager.last=int(h.now)
        self.manager.error=""
        with patch("server.time.time",return_value=h.now):
            self.manager._room("r1",self.cfg,0,states,datetime.fromtimestamp(h.now,timezone.utc),m*60,0)
        return self.manager.rows["r1"]
    def power(self):
        return [v for k,v in self.ha.writes if k=="hvac_mode"]

class GuardTests(unittest.TestCase):
    def test_fan_echo_revert_fixed_interval_no_cutoff(self):
        g=FanGuard()
        fixed={"low","medium","high"}
        g.record(10,"auto","low")
        g.observe(13,"low",{"reported":13},fixed)
        self.assertEqual(g.state["phase"],"matched")
        g.observe(14,"auto",{"reported":14},fixed)
        self.assertEqual(g.state["phase"],"mismatch")
        for t in range(130,130+120*140,120):
            self.assertFalse(g.permits(t-1,"auto","low"))
            self.assertTrue(g.permits(t,"auto","low"))
            g.record(t,"auto","low")
            g.observe(t+3,"low",{"reported":t+3},fixed)
            g.observe(t+4,"auto",{"reported":t+4},fixed)
            self.assertEqual(g.state["phase"],"mismatch")
        self.assertEqual(g.state["reverts"],141)
        self.assertFalse(g.permits(t+120,"low","low"))
        self.assertTrue(g.permits(t+4,"auto","medium"))
    def test_fan_matching_is_report_only(self):
        g=FanGuard();g.record(10,"auto","low")
        for t in (70,130,190,250,310,370):
            g.observe(t,"low",{"reported":70},{"low","medium","high"})
            self.assertEqual(g.state["phase"],"matched")
            self.assertFalse(g.permits(t,"low","low"))
            self.assertEqual(g.state["reason"],"ha_match_not_device_confirmed")
        g.observe(460,"medium",{"reported":460},{"low","medium","high"})
        self.assertEqual(g.state["phase"],"mismatch")
        self.assertTrue(g.permits(460,"medium","low"))
    def test_fan_restart_migrates_feedback_reversal_and_keeps_rate(self):
        g=FanGuard();g.restore(dict(phase="suspended",reason="ha_value_reverted",
            expected="low",before="auto",at=1000,failures=2,reverts=2))
        g.observe(1010,"auto",{},{"low","medium","high"})
        self.assertEqual(g.state["phase"],"mismatch")
        self.assertFalse(g.permits(1119,"auto","low"))
        self.assertTrue(g.permits(1120,"auto","low"))
        g.record(1120,"auto","low")
        h=FanGuard();h.restore(copy.deepcopy(g.state))
        self.assertFalse(h.permits(1239,"auto","low"))
        self.assertTrue(h.permits(1240,"auto","low"))
        h.fail(1121,"fan_write_unknown")
        self.assertFalse(h.permits(1239,"auto","low"))
        self.assertTrue(h.permits(1240,"auto","low"))
    def test_fan_manager_feedback_mismatch_continues_at_120s(self):
        h=FakeHA("heat",20)
        f=Fixture(h,fan=True,low="low",medium="medium",high="high",power_coast=False)
        times=[]
        for m in range(18):
            h.fan="auto"  # synthetic remote reverts every time
            before=len([v for k,v in h.writes if k=="fan_mode"])
            row=f.step(m,22.0)
            after=len([v for k,v in h.writes if k=="fan_mode"])
            if after>before:
                times.append(m)
                self.assertEqual(after-before,1)
                self.assertEqual(h.fan,"low")
            self.assertTrue(row["regulating"],row)
            self.assertEqual(row["fan_target"],"low")
            self.assertTrue(row["fan_feedback_issue"])
        self.assertGreaterEqual(len(times),6,times)
        self.assertTrue(all(b-a==2 for a,b in zip(times,times[1:])),times)
        n=len(h.writes)
        for m in range(18,23):
            h.fan="low"
            f.step(m,22.0)
        self.assertEqual(len([v for k,v in h.writes if k=="fan_mode"]),len(times))
        f.manager.conf["rooms"]["r1"]["enabled"]=False
        f.cfg["enabled"]=False
        h.fan="auto"
        f.step(23,22.0)
        self.assertEqual(len([v for k,v in h.writes if k=="fan_mode"]),len(times))
        self.assertEqual(f.power(),[])
        f.manager.db.close()
    def test_recovery_native_mirrors_and_limits(self):
        for mode,target,setting,temp,proposal in (("heat",20,17,20.5,20),("cool",26,29,25.5,26)):
            g=ReturnGuard();g.transition(True,100);g.transition(False,200)
            out,d=g.limit(mode,target,temp,temp,0,setting,proposal,1,200,True)
            self.assertEqual(out,setting);self.assertEqual(d["reason"],"coast_to_comfort")
            far=target-2 if mode=="heat" else target+2
            out,_=g.limit(mode,target,far,far,0,setting,proposal,1,260,True)
            self.assertNotEqual(out,setting);self.assertLessEqual(abs(out-setting),2)
    def test_temperature_value_guard_echo_revert_and_scope(self):
        from guards import TemperatureGuard
        g=TemperatureGuard();g.bind("device-a")
        for n in range(3):
            t=1000+n*600
            self.assertTrue(g.permits(t,16))
            g.record(t,"heat",17,16)
            g.observe(t+60,16,{"reported":t+60})
            self.assertEqual(g.state["pending"]["phase"],"ha_echo")
            g.observe(t+120,17,{"reported":t+120})
        self.assertFalse(g.permits(99999,16))
        self.assertTrue(g.permits(99999,18))
        self.assertEqual(g.state["failures"][g.key(16)]["reason"],"ha_reverted_after_echo")
        g.mode("cool");self.assertTrue(g.permits(99999,16))
        g.bind("device-b");self.assertFalse(g.state["failures"])
    def test_cached_echo_late_revert_and_unknown_transport(self):
        from guards import TemperatureGuard
        g=TemperatureGuard();g.record(1000,"heat",17,16)
        g.observe(1060,16,{"reported":1060})
        for t in range(1120,1421,60):g.observe(t,16,{"reported":1060})
        self.assertNotEqual(g.state["pending"]["phase"],"ha_stable")
        self.assertEqual(g.state["failures"][g.key(16)]["count"],0)
        self.assertFalse(g.permits(1421,16))
        g.observe(1480,17,{"reported":1480})
        self.assertEqual(g.state["failures"][g.key(16)]["count"],1)
        g.record(1600,"heat",17,16)
        for t in range(1660,2201,60):g.observe(t,None,None)
        self.assertEqual(g.state["failures"][g.key(16)]["count"],1)
        g.observe(2260,17,{"reported":2260})
        self.assertEqual(g.state["failures"][g.key(16)]["count"],1)
        self.assertTrue(g.permits(2441,16));self.assertTrue(g.permits(2260,18))
    def test_new_distinct_reports_stable_then_revert(self):
        from guards import TemperatureGuard
        g=TemperatureGuard();g.record(1000,"heat",17,16)
        for t in range(1060,1361,60):g.observe(t,16,{"reported":t})
        self.assertEqual(g.state["pending"]["phase"],"ha_stable")
        self.assertEqual(g.state["last"]["phase"],"ha_observed_not_device_confirmed")
        g.observe(1420,17,{"reported":1420})
        self.assertEqual(g.state["failures"][g.key(16)]["count"],1)
    def test_transport_loss_after_echo_not_value_refusal(self):
        from guards import TemperatureGuard
        g=TemperatureGuard();g.record(1000,"heat",17,16)
        g.observe(1060,16,{"reported":1060})
        g.defer(1090,"ha_sampling_connection_failed")
        g.observe(1120,17,{"reported":1120})
        self.assertEqual(g.state["failures"][g.key(16)]["count"],0)
        self.assertTrue(g.permits(1301,16))
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_delayed_ack_min_off_anchor_and_expiry(self):
        base=T0.timestamp();g=CoastGuard()
        g.record(base,"heat","off","before")
        changed=datetime.fromtimestamp(base+5,timezone.utc).isoformat()
        g.ack(base+5,AC,"off",[dict(entity_id=AC,state="off",context={"id":"owned"},
                                  last_changed=changed,last_reported=changed)])
        for n in range(1,11):
            t=base+60*n
            g.observe(t,"off",dict(context="owned",action="off",reported=t))
        self.assertEqual(g.state["phase"],"coasting")
        self.assertEqual(g.state["off_confirmed_at"],base+60)
        self.assertFalse(g.consider_resume(base+600,"heat",20,18.5,18.5,-.1,base+600))
        self.assertFalse(g.consider_resume(base+605,"heat",20,18.5,18.5,-.1,base+605))
        self.assertFalse(g.minimum_off_ready(base+659))
        g.observe(base+660,"off",dict(context="owned",action="off",reported=base+660))
        self.assertTrue(g.consider_resume(base+660,"heat",20,18.5,18.5,-.1,base+660))
        g.state["off_confirmed_at"]=None
        self.assertFalse(g.minimum_off_ready(base+661))
        self.assertEqual(g.state["phase"],"locked")
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_unknown_pending_restore_locks(self):
        g=CoastGuard();g.record(10,"heat","off","old")
        p=CoastGuard();p.restore(copy.deepcopy(g.state))
        self.assertEqual(p.state["phase"],"locked")

class ManagerTests(unittest.TestCase):
    def fixture(self,*args,**kwargs):
        f=Fixture(*args,**kwargs)
        self.addCleanup(f.manager.db.close)
        return f
    def prepare_coast(self,mode="heat",**cfg):
        h=FakeHA(mode,16 if mode=="heat" else 30)
        f=self.fixture(h,**cfg)
        for m in range(21):row=f.step(m)
        return f,row
    def test_repeated_clamped_temperature_real_manager_and_other_values(self):
        for mode,actual,failed,temp in (("heat",17,16,23),("cool",29,30,23)):
            h=FakeHA(mode,actual);f=self.fixture(h,power_coast=False)
            for minute in range(62):
                h.setting=actual
                row=f.step(minute,temp)
            requested=[v for k,v in h.writes if k=="temperature" and v==failed]
            self.assertEqual(len(requested),3,(mode,requested,row))
            self.assertTrue(row["temperature_guard"]["failures"])
            ctl=f.manager.controllers["r1"]
            self.assertFalse(ctl.temperature_guard.permits(h.now,failed))
            # A different device-native value remains eligible.
            self.assertTrue(ctl.temperature_guard.permits(h.now,20 if mode=="heat" else 26))
            other=18 if mode=="heat" else 29
            for minute in range(62,75):row=f.step(minute,other)
            self.assertTrue(any(k=="temperature" and v!=failed for k,v in h.writes),h.writes)
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_explicit_room_bounds_qualified_power(self):
        for mode,bound,roomtemp,options in (("heat",17,23,{"lower":17}),("cool",29,23,{"upper":29})):
            f=self.fixture(FakeHA(mode,bound),**options)
            for minute in range(21):row=f.step(minute,roomtemp)
            self.assertEqual(f.power(),["off"],row)
            self.assertNotIn(("temperature",16 if mode=="heat" else 30),f.ha.writes)
    def test_cached_echo_late_revert_actual_manager(self):
        h=FakeHA("heat",17);f=self.fixture(h,power_coast=False)
        failed=16;start=None;last=0
        for minute in range(121):
            n=sum(k=="temperature" and v==failed for k,v in h.writes)
            if n>last:start=minute;last=n
            if start is not None and minute-start<6:
                h.setting=failed;h.climate_stamp=(T0+timedelta(minutes=start)).timestamp()
            else:
                h.setting=17;h.climate_stamp=None
            row=f.step(minute,23)
        self.assertEqual(sum(k=="temperature" and v==failed for k,v in h.writes),3,row)
    def test_pure_temperature_actual_cycle_success_and_loss(self):
        h=FakeHA("heat",17);f=self.fixture(h,power_coast=False,fan=False,cool_fan=False)
        m=f.manager
        def cycle(t):
            h.now=(T0+timedelta(minutes=t)).timestamp()
            with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=t*60):
                m.cycle()
            return m.rows["r1"]
        for minute in range(12):row=cycle(minute)
        self.assertTrue(any(k=="temperature" for k,v in h.writes))
        self.assertEqual(row["temperature_guard"]["pending"]["phase"],"ha_stable")
        h.reports=False
        for minute in range(12,18):row=cycle(minute)
        self.assertIsNone(row["temperature_reported"])
        self.assertTrue(row["temperature_pending"])
        self.assertFalse(any(e["count"] for e in row["temperature_guard"]["failures"].values()))
        self.assertFalse(row["eco_verified"])
        h.reports=True
        for minute in range(18,26):row=cycle(minute)
        self.assertEqual(row["temperature_guard"]["pending"]["phase"],"ha_stable")
        self.assertFalse(row["temperature_pending"])
        m.db.close()
    def test_pure_temperature_actual_cycle_reject_and_late_revert(self):
        for cached in (False,True):
            h=FakeHA("heat",17);f=self.fixture(h,power_coast=False,fan=False,cool_fan=False)
            m=f.manager;last=0;start=None
            for minute in range(121):
                n=sum(k=="temperature" and v==16 for k,v in h.writes)
                if n>last:start=minute;last=n
                if cached and start is not None and minute-start<6:
                    h.setting=16;h.climate_stamp=(T0+timedelta(minutes=start)).timestamp()
                else:
                    h.setting=17;h.climate_stamp=None
                h.now=(T0+timedelta(minutes=minute)).timestamp()
                with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=minute*60):
                    m.cycle()
            self.assertEqual(sum(k=="temperature" and v==16 for k,v in h.writes),3)
            self.assertEqual(m.rows["r1"]["temperature_guard"]["failures"]["16.000000"]["count"],3)
            m.db.close()
    def test_eco_duration_actual_cycle_stops_on_stale_climate(self):
        class AwayHA(FakeHA):
            def call(self,path,body=None,*,dispatch=None):
                result=super().call(path,body,dispatch=dispatch)
                if path=="states":
                    result.append(dict(entity_id="binary_sensor.synthetic_presence",state="off",
                        attributes={"device_class":"occupancy"},last_changed=self.iso(T0.timestamp())))
                return result
        h=AwayHA("heat",20);h.temp=20
        f=self.fixture(h,power_coast=False,eco=100,occupancy=["binary_sensor.synthetic_presence"])
        m=f.manager;count=0
        for minute in range(100):
            if minute==60:h.climate_stamp=(T0+timedelta(minutes=59)).timestamp()
            h.now=(T0+timedelta(minutes=minute)).timestamp()
            with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=minute*60):
                m.cycle()
            row=m.rows["r1"]
            if minute<60:count+=row["eco_counted_s"]
            else:
                self.assertEqual(row["eco_counted_s"],0,row)
                self.assertFalse(row["eco_verified"],row)
        self.assertGreater(count,0)
        self.assertTrue(row["temperature_pending"])
        m.db.close()
    def test_fan_failure_does_not_block_observation_activation(self):
        h=FakeHA("heat",20);f=self.fixture(h,power_coast=False,fan=True,low="low",medium="medium",high="high")
        row=f.step(0,22)
        ctl=f.manager.controllers["r1"];ctl.fan_guard.suspend("ha_value_reverted")
        row=f.step(1,22)
        self.assertTrue(row.get("fan_invalid"))
        self.assertTrue(row["regulating"])
        self.assertEqual(f.manager.status(row,ctl),"active")
    def test_soft_escalation_when_pi_would_keep_warm_setting(self):
        h=FakeHA("heat",20);h.temp=21.4
        f=self.fixture(h,basis="internal",kp=1,ki=.5,limit=3,power_coast=False)
        for m in range(35):row=f.step(m,21.4)
        self.assertTrue(row.get("overshoot_guard"),row)
        self.assertEqual(h.setting,16)
        self.assertEqual(f.power(),[])
    def test_manually_off_or_reported_protection_never_power_write(self):
        h=FakeHA();h.mode="off";h.action="off"
        f=self.fixture(h)
        for m in range(35):row=f.step(m,18)
        self.assertEqual(f.power(),[])
        h=FakeHA();h.protected=True
        f=self.fixture(h)
        for m in range(40):row=f.step(m)
        self.assertEqual(f.power(),[])
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_pause_revokes_coast_ownership(self):
        f,row=self.prepare_coast()
        self.assertEqual(f.power(),["off"])
        f.manager.configure({"action":"pause"})
        ctl=Room();f.manager._load_safety(AC,ctl)
        self.assertEqual(ctl.power_guard.state["phase"],"locked")
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_late_resume_response_cannot_reanimate_locked_ownership(self):
        g=CoastGuard();g.record(10,"heat","off","before");g.lock("operator_pause")
        g.ack(20,AC,"off",[])
        self.assertEqual(g.state["phase"],"locked")
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_unconfirmed_qualification_is_shadow_only(self):
        f,row=self.prepare_coast(power_coast_verified=False)
        self.assertEqual(f.power(),[])
        self.assertEqual(row["power_qualification"],"shadow")
        self.assertEqual(row.get("suggest_hvac_mode"),"off")
    def test_missing_bound_qualification_and_truthy_invalid_flag_never_write(self):
        h=FakeHA();f=self.fixture(h)
        with f.manager.db:f.manager.db.execute("DELETE FROM power_qual")
        for m in range(30):row=f.step(m)
        self.assertEqual(f.power(),[])
        f,row=self.prepare_coast(power_coast="yes")
        self.assertEqual(f.power(),[])
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_known_short_connection_failure_revokes_off_and_late_restart(self):
        f,row=self.prepare_coast()
        f.step(21,22.25)
        self.assertEqual(f.power(),["off"])
        self.assertEqual(f.manager.controllers["r1"].power_guard.state["phase"],"coasting")
        def broken(*a,**kw):raise ConnectionError("synthetic")
        f.manager.call=broken
        with self.assertRaises(ConnectionError):
            f.manager.cycle()
        f.manager.call=f.ha.call
        for m in range(22,50):row=f.step(m,max(18,22.5-.25*(m-20)))
        self.assertEqual(f.power(),["off"])
        self.assertEqual(row["power_guard"]["phase"],"locked")
    def test_corrupt_fan_timestamp_isolated_from_temperature(self):
        h=FakeHA("heat",23)
        f=self.fixture(h,fan=True,low="low",medium="medium",high="high",power_coast=False)
        raw={"phase":"echo","before":"auto","expected":"low","at":T0.timestamp(),
             "failures":0,"reverts":0,"reports":1,"first_echo":T0.timestamp(),"last_report":"bad-timestamp"}
        with f.manager.db:f.manager.db.execute("INSERT INTO safety VALUES(?,?,?)",(AC,"fan",json.dumps(raw)))
        row=f.step(0)
        self.assertEqual(row["fan_guard"]["phase"],"suspended")
        self.assertTrue(any(k=="temperature" for k,v in h.writes),row)
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_persisted_active_off_on_process_restart_locks(self):
        g=CoastGuard()
        g.state.update(phase="coasting",context="prior",mode="heat",at=10,ack_report=20,last_seen=30)
        restored=CoastGuard()
        restored.restore(copy.deepcopy(g.state))
        self.assertEqual(restored.state["phase"],"locked")
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_actual_configure_cycle_qualification_and_identity_loss(self):
        h=FakeHA()
        m=Manager(":memory:",request=h.call)
        self.addCleanup(m.db.close)
        identity=(AC+"device",())
        m.identities=lambda ids:{x:identity for x in ids}
        c={**DEFAULT,**profiles.NEW,"name":"Synthetic","ac":AC,"temp":TEMP,
           "basis":"target","eco":0,"heat":20,"cool":26,"kp":3,"ki":1,
           "observe":False,"night_guard":False,"power_coast":True,"power_coast_verified":True}
        def cycle(t):
            h.now=(T0+timedelta(minutes=t)).timestamp()
            with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=t*60):
                m.cycle()
            return m.rows["r1"]
        with patch("server.time.time",return_value=h.now):
            m.configure({"action":"save","key":"r1","rev":m.conf["rev"],"config":c})
        self.assertTrue(m.conf["rooms"]["r1"]["observe"])
        self.assertTrue(m._qualified("r1",m.conf["rooms"]["r1"],{AC:identity}))
        for minute in range(21):row=cycle(minute)
        self.assertEqual(row["power_qualification"],"shadow")
        self.assertEqual(row.get("suggest_hvac_mode"),"off")
        self.assertFalse(h.writes)
        expected={k:row.get(k) for k in ("time","mode","unit","preview","target","fan_level")}
        with patch("server.time.time",return_value=h.now):
            m.configure({"action":"activate","key":"r1","rev":m.conf["rev"],"config":expected})
        for minute in range(21,42):row=cycle(minute)
        self.assertEqual([(k,v) for k,v in h.writes if k=="hvac_mode"],[("hvac_mode","off")])
        identity=("replacement-device",())
        row=cycle(42)
        self.assertEqual(row["power_qualification"],"shadow")
        self.assertEqual(row["power_guard"]["phase"],"locked")
        c=dict(m.conf["rooms"]["r1"],temp="sensor.synthetic2")
        with patch("server.time.time",return_value=h.now):
            m.configure({"action":"save","key":"r1","rev":m.conf["rev"],"config":c})
        self.assertFalse(m.conf["rooms"]["r1"]["power_coast_verified"])
        self.assertIsNone(m.db.execute("SELECT * FROM power_qual WHERE room='r1'").fetchone())
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_native_off_resume_and_minimum_interval(self):
        for mode in ("heat","cool"):
            f,row=self.prepare_coast(mode)
            self.assertEqual(f.power(),["off"],row)
            self.assertEqual(row["power_guard"]["phase"],"off_accepted")
            for m in range(21,30):
                t=22.5-(m-20)*.25 if mode=="heat" else 23.5+(m-20)*.25
                row=f.step(m,t)
                self.assertEqual(f.power(),["off"],row)
            for m in range(30,40):
                t=(20.2-(m-30)*.1 if mode=="heat" else 25.8+(m-30)*.1)
                row=f.step(m,t)
                if len(f.power())>1:break
            self.assertEqual(f.power(),["off",mode],row)
            self.assertEqual(row["power_guard"]["phase"],"resume_accepted")
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_delayed_off_ack_actual_dispatch_and_native_minimum(self):
        def start():
            h=FakeHA();h.ack_delay=5;f=self.fixture(h)
            for minute in range(21):row=f.step(minute)
            self.assertEqual(f.power(),["off"],row)
            for minute in range(21,31):
                row=f.step(minute,max(18.5,22.5-.35*(minute-20)))
            self.assertEqual(f.power(),["off"],row)
            self.assertEqual(f.manager.controllers["r1"].power_guard.state["off_confirmed_at"],
                             (T0+timedelta(minutes=21)).timestamp())
            return f,row
        f,row=start()
        # Real mock Manager.send rejects a stale early-resume decision, even
        # with an internally forged permission bit and fresh HA readbacks.
        from sampling import climate_batch
        proof=climate_batch(f.ha.call,{AC},{AC:f.ha.state(AC)},lambda:f.ha.now)[AC]["ac_diagnostic"]
        early=dict(row,set_hvac_mode="heat",power_resume_permitted=True,_ac_proof=proof)
        with patch("server.time.time",return_value=f.ha.now):
            f.manager.send(f.cfg,f.manager.controllers["r1"],early,timezone.utc,"r1",0)
        self.assertEqual(f.power(),["off"])
        self.assertEqual(f.manager.controllers["r1"].power_guard.state["phase"],"locked")
        f,row=start()
        row=f.step(31,18.5)
        self.assertEqual(f.power(),["off","heat"],row)
    def test_no_opt_in_and_untrusted_device(self):
        for options in ({"power_coast":False},{"observe":True}):
            f,row=self.prepare_coast(**options);self.assertEqual(f.power(),[])
        h=FakeHA();h.reports=False
        f=self.fixture(h)
        for m in range(40):f.step(m)
        self.assertEqual(f.power(),[])
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_unknown_ack_never_restarts(self):
        h=FakeHA();h.unknown=True
        f=self.fixture(h)
        for m in range(21):row=f.step(m)
        self.assertEqual(f.power(),["off"])
        self.assertEqual(row["power_guard"]["phase"],"locked")
        for m in range(21,50):row=f.step(m,max(18,22.5-.25*(m-20)))
        self.assertEqual(f.power(),["off"])
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_manual_context_revokes_resume(self):
        f,row=self.prepare_coast()
        f.ha.context="manual-context"
        f.step(21,22.3)
        for m in range(22,50):row=f.step(m,max(18,22.5-.25*(m-20)))
        self.assertEqual(f.power(),["off"])
        self.assertEqual(row["power_guard"]["phase"],"locked")
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_door_and_stale_temperature_no_resume(self):
        for issue in ("door","stale"):
            f,row=self.prepare_coast(opening="binary_sensor.synthetic_door")
            self.assertEqual(f.power(),["off"])
            if issue=="door":f.ha.opening=True
            else:f.ha.sensor_stamp=T0.timestamp()
            for m in range(21,50):row=f.step(m,max(18,22.5-.25*(m-20)))
            self.assertEqual(f.power(),["off"])
            self.assertEqual(row["power_guard"]["phase"],"locked")
    def test_temperature_pending_restart_does_not_replay_or_count_gap(self):
        from guards import TemperatureGuard
        with tempfile.TemporaryDirectory() as tmp:
            db=str(Path(tmp)/"fixture.sqlite");f=self.fixture(db=db)
            ctl=Room();t=T0.timestamp()
            ctl.temperature_guard.record(t,"heat",17,16)
            ctl.temperature_guard.observe(t+60,16,{"reported":t+60})
            with f.manager.db:f.manager._persist_safety(AC,ctl)
            f.manager.db.close()
            f=self.fixture(db=db);ctl=Room()
            with patch("server.time.time",return_value=t+90):
                f.manager._load_safety(AC,ctl)
            g=ctl.temperature_guard
            self.assertFalse(g.permits(t+100,16))
            g.observe(t+120,17,{"reported":t+120})
            self.assertEqual(g.state["failures"][g.key(16)]["count"],0)
            self.assertFalse(g.permits(t+130,16));self.assertTrue(g.permits(t+130,18))
            self.assertTrue(g.permits(t+301,16))
            self.assertEqual(f.ha.writes,[])
            f.manager.db.close()
    @unittest.skip("Beta-specific power behavior excluded; see test_stable_promotion.py deny tests")
    def test_restart_pending_and_fan_breaker_persistence(self):
        with tempfile.TemporaryDirectory() as tmp:
            db=str(Path(tmp)/"fixture.sqlite")
            f=self.fixture(db=db);ctl=Room();ctl.power_guard.record(T0.timestamp(),"heat","off","old")
            ctl.fan_guard.suspend("manual")
            with f.manager.db:f.manager._persist_safety(AC,ctl)
            f.manager.db.close()
            f=self.fixture(db=db);ctl=Room();f.manager._load_safety(AC,ctl)
            self.assertEqual(ctl.power_guard.state["phase"],"locked")
            self.assertEqual(ctl.fan_guard.state["phase"],"suspended")
            f.manager.db.close()
    def test_final_gate_rejects_auto_fan(self):
        f=self.fixture(fan=True,low="low",medium="medium",high="high",power_coast=False)
        f.ha.now=T0.timestamp()
        row=f.step(0)
        attrs=f.ha.state(AC)["attributes"]
        with self.assertRaises(DispatchCancelled):
            f.manager._validate_write("r1",f.cfg,0,row,timezone.utc,"fan_mode","auto",attrs,f.ha.now)
        self.assertNotIn(("fan_mode","auto"),f.ha.writes)

if __name__=="__main__":
    unittest.main()
