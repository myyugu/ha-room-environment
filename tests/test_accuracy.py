"""Exact controller and savings ledger regressions; isolated fictional HA."""
import sys, sqlite3, unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"room_environment"))
from controller import DEFAULT, Room, Estimate, pi
import profiles, eco
T0=datetime(2026,1,19,12,tzinfo=timezone.utc)
class Fixture:
    def __init__(self, mode="heat", **kw):
        self.cfg={**DEFAULT,**profiles.NEW,"name":"Synthetic","ac":"climate.a","temp":"sensor.a","rh":"","basis":"internal",
                  "observe":False,"night_guard":False,"occupancy":["binary_sensor.p"],"eco":0,"kp":1.4,"ki":.3,**kw}
        self.ctl=Room();self.mode=mode;self.setting=20 if mode=="heat" else 26
        self.last_presence=T0;self.presence="on"
    def call(self,m,temp,internal=None,report=None,presence=None):
        t=T0+timedelta(minutes=m)
        if report is None:report=m
        if presence is not None and presence!=self.presence:
            self.last_presence=t;self.presence=presence
        states={"climate.a":{"state":self.mode,"attributes":{"temperature":self.setting,"current_temperature":internal,
                  "min_temp":16,"max_temp":30,"target_temp_step":1,"supported_features":1,"hvac_modes":["heat","cool"]}},
                "sensor.a":{"state":str(temp),"attributes":{"device_class":"temperature","unit_of_measurement":"°C"},
                            "last_reported":(T0+timedelta(minutes=report)).isoformat()},
                "binary_sensor.p":{"entity_id":"binary_sensor.p","state":self.presence,
                            "attributes":{"device_class":"occupancy"},"last_changed":self.last_presence.isoformat()}}
        r=self.ctl.evaluate(self.cfg,states,t,m*60)
        if "set_temperature" in r:
            self.ctl.record(r,"temperature",r["set_temperature"],t.timestamp());self.ctl.last_sent=t.timestamp()
            self.setting=r["set_temperature"]
        return r
class Accuracy(unittest.TestCase):
    def test_duplicate_reports(self):
        f=Fixture();f.call(0,19,20);before=f.ctl.integral
        for m in range(1,16):f.call(m,19,20,report=0)
        self.assertEqual(before,f.ctl.integral)
        f.call(16,19,20);self.assertGreater(f.ctl.integral,before);self.assertLess(f.ctl.integral-before,1.5)
    def test_bias_and_missing_reading(self):
        f=Fixture()
        for m in range(20):f.call(m,20,20)
        old=f.setting;r=f.call(20,20,23)
        self.assertLessEqual(abs(f.setting-old),1);self.assertLessEqual(r["ac_bias"],.30001)
        for m in range(21,180):f.call(m,20,23)
        self.assertGreater(f.ctl.bias,2.5);self.assertLessEqual(f.ctl.bias,3.01)
        before=f.ctl.bias;r=f.call(180,20,None)
        self.assertTrue(r["regulating"]);self.assertTrue(r["internal_degraded"]);self.assertEqual(f.ctl.bias,before)
    def test_spike_and_duplicate_then_restore(self):
        f=Fixture()
        for m in range(10):f.call(m,20,20)
        r=f.call(10,27.1,20)
        self.assertEqual(r["temp"],27.1);self.assertIsNone(r["control_temp"]);self.assertTrue(r["frozen"]);self.assertNotIn("set_temperature",r)
        before=f.ctl.integral;r=f.call(11,27.1,20,report=10)
        self.assertTrue(r["frozen"]);self.assertEqual(before,f.ctl.integral)
        r=f.call(12,20,20);self.assertTrue(r["regulating"]);self.assertLess(abs(f.setting-20),1.1)
    def test_sustained_and_inconsistent_jump(self):
        e=Estimate();self.assertEqual(e.update(20,1000)[0],20)
        self.assertIsNone(e.update(28,1060)[0]);self.assertIsNone(e.update(15,1360)[0])
        self.assertIsNone(e.update(26,1420)[0]);self.assertEqual(e.update(26.2,1480)[0],26.2)
        f=Fixture()
        for m in range(10):f.call(m,20,20)
        self.assertTrue(f.call(10,25,20)["frozen"]);r=f.call(11,25.2,20)
        self.assertEqual(r["temp_quality"],"室温突跳已复核");self.assertEqual(r["control_temp"],25.2)
        f.call(12,25.2,20);self.assertLess(f.setting,18)
    def test_antiwindup_reverse_and_caps(self):
        c={**DEFAULT,**profiles.NEW,"basis":"target","kp":2.,"ki":.5,"limit":10}
        r=pi(c,"heat",20,14,None,20,0,16,30);self.assertEqual(r["integral"],0);self.assertEqual(r["proposal"],30)
        r=pi(c,"heat",20,26,None,20,5,16,30);self.assertLess(r["integral"],5);self.assertEqual(r["proposal"],16)
        c["max_offset"]=1;r=pi(c,"heat",20,14,None,20,0,16,30)
        self.assertEqual(r["integral"],0);self.assertEqual(r["proposal"],21)
    def test_eco_ramp_presence_unknown_and_return(self):
        f=Fixture(eco=100);f.call(0,20,20,presence="off")
        for m in range(1,20):r=f.call(m,20,20)
        self.assertFalse(r["eco"]);r=f.call(20,20,20);self.assertEqual(r["target"],19.75)
        for m in range(21,26):r=f.call(m,20,20)
        self.assertEqual(r["target"],19.5)
        r=f.call(26,20,20,presence="unknown");self.assertEqual(r["target"],20);self.assertFalse(r["eco"])
        r=f.call(27,20,20,presence="off");self.assertFalse(r["eco"])
        for m in range(28,55):r=f.call(m,20,20)
        self.assertTrue(r["eco"]);r=f.call(55,20,20,presence="on");self.assertEqual(r["target"],20);self.assertFalse(r["eco"])
    def test_eco_night_and_restart(self):
        f=Fixture(eco=100,night_guard=True,night="12:00",morning="18:00")
        f.call(0,20,20,presence="off")
        for m in range(1,45):r=f.call(m,20,20)
        self.assertFalse(r["eco"]);self.assertTrue(r["protected"])
        f=Fixture(eco=100);f.call(0,20,20,presence="off")
        for m in range(1,50):r=f.call(m,20,20)
        self.assertTrue(r["eco"]);f.ctl=Room()
        r=f.call(50,20,20,presence="on");self.assertFalse(r["eco"])
    def test_savings_counterfactual_idle_and_restart(self):
        db=sqlite3.connect(":memory:");ledger=eco.Ledger(db)
        t=int(T0.timestamp())
        row=dict(time=t,observe=False,status="active",regulating=True,eco=True,eco_effective=True,comfort_reference=20,base=20,target=18,
                 presence="off",protected=False,mode="heat",hvac_action="idle",setting=18,temp=18,proposal=18,requires_rh=False,temperature_reported=t)
        ledger.observe("r1",row,timezone.utc);self.assertTrue(row["eco_verified"])
        row["time"]+=60;row["temperature_reported"]=row["time"];ledger.observe("r1",row,timezone.utc);self.assertEqual(row["eco_counted_s"],60)
        row["time"]+=60;row["eco_effective"]=False;ledger.observe("r1",row,timezone.utc)
        self.assertEqual(row["eco_counted_s"],0);self.assertFalse(row["eco_verified"])
        ledger=eco.Ledger(db);row["time"]+=60;row["eco_effective"]=True;ledger.observe("r1",row,timezone.utc)
        self.assertEqual(row["eco_counted_s"],0);self.assertEqual(sum(ledger.recent("r1",T0.date()).values()),60)
    def test_savings_requires_distinct_fresh_climate_reports(self):
        db=sqlite3.connect(":memory:");ledger=eco.Ledger(db)
        t=int(T0.timestamp())
        row=dict(time=t,observe=False,status="active",regulating=True,eco=True,eco_effective=True,comfort_reference=20,base=20,target=18,
                 presence="off",protected=False,mode="heat",hvac_action="idle",setting=18,temp=18,proposal=18,
                 requires_rh=False,temperature_reported=t)
        ledger.observe("r1",row,timezone.utc)
        row["time"]+=60
        ledger.observe("r1",row,timezone.utc)
        self.assertEqual(row["eco_counted_s"],0);self.assertFalse(row["eco_verified"])
        row["time"]+=60
        ledger.observe("r1",row,timezone.utc)
        self.assertFalse(row["eco_verified"])
        row.update(temperature_reported=row["time"],temperature_pending=True)
        ledger.observe("r1",row,timezone.utc);self.assertFalse(row["eco_verified"])
        row["temperature_pending"]=False
        ledger.observe("r1",row,timezone.utc);self.assertTrue(row["eco_verified"])
        row["time"]+=60;row["temperature_reported"]=row["time"]
        ledger.observe("r1",row,timezone.utc)
        self.assertEqual(row["eco_counted_s"],60)
        db.close()
    def test_sparse_report_spike_and_bumpless_restart(self):
        for interval in (6,9,15):
            e=Estimate();e.update(20,1000)
            self.assertIsNone(e.update(27.1,1000+60*interval)[0])
            self.assertEqual(e.update(27.0,1060+60*interval)[0],27.0)
        f=Fixture();f.setting=23;r=f.call(0,20,23)
        self.assertEqual(r["proposal"],23);self.assertNotIn("set_temperature",r)
        f=Fixture();f.setting=23;r=f.call(0,17,23)
        self.assertGreater(r["proposal"],20)
    def test_rooms_independent(self):
        a,b=Fixture(),Fixture()
        for m in range(22):a.call(m,18,20);b.call(m,20,23)
        self.assertNotEqual(a.ctl.integral,b.ctl.integral);self.assertNotEqual(a.ctl.bias,b.ctl.bias)
if __name__=="__main__":unittest.main()
