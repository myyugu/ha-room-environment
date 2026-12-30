"""Stable 2.0.0 tests: synthetic old data and fictional appliance only."""
import sys,json,sqlite3,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from datetime import timezone
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"room_environment"))
import profiles
from controller import DEFAULT,Room
from server import Manager,api,DispatchCancelled
from test_b5_guards import Fixture,FakeHA,AC,TEMP

class StablePromotion(unittest.TestCase):
    def test_migration_legacy_prefs_and_history(self):
        for was_paused in (False,True):
            with self.subTest(was_paused=was_paused),tempfile.TemporaryDirectory() as d:
                p=Path(d)/"room_environment.sqlite3"
                old={k:v for k,v in DEFAULT.items() if k not in profiles.EXTRA}
                old.update(ac=AC,temp=TEMP,name="Original",heat=21.5)
                conf={"paused":was_paused,"rooms":{"r1":old},"rev":7}
                with sqlite3.connect(p) as db:
                    db.executescript("CREATE TABLE prefs(id INTEGER PRIMARY KEY,value TEXT); CREATE TABLE log(room TEXT,stamp INTEGER,entry TEXT);")
                    db.execute("INSERT INTO prefs VALUES(1,?)",(json.dumps(conf),))
                    db.execute("INSERT INTO log VALUES('r1',100,?)",(json.dumps({"temp":21.4}),))
                m=Manager(p)
                c=m.conf["rooms"]["r1"]
                self.assertTrue(m.conf["paused"]);self.assertTrue(c["observe"])
                self.assertEqual(m.conf["rev"],8)
                self.assertEqual(c["heat"],21.5);self.assertEqual(c["temp"],TEMP)
                self.assertEqual(c["ac"],AC)
                self.assertEqual(m.db.execute("SELECT count(*) FROM log").fetchone(),(1,))
                self.assertEqual(m.db.execute("PRAGMA integrity_check").fetchone(),("ok",))
                m.db.close()
                m=Manager(p)
                self.assertTrue(m.conf["paused"]);self.assertTrue(m.conf["rooms"]["r1"]["observe"])
                self.assertEqual(m.conf["rev"],8)
                m.db.close()
    def test_backend_rejects_experiment(self):
        h=FakeHA();m=Manager(":memory:",request=h.call)
        c={**DEFAULT,**profiles.NEW,"name":"Synthetic","ac":AC,"temp":TEMP}
        for key in ("power_coast","power_coast_verified"):
            with self.subTest(key=key),self.assertRaises(ValueError):
                m.configure({"action":"save","key":"r1","rev":m.conf["rev"],"config":dict(c,**{key:True})})
        self.assertFalse(h.writes)
    def test_mode_write_is_unreachable_even_forged_row(self):
        h=FakeHA();f=Fixture(h)
        ctl=Room()
        row={"set_hvac_mode":"off","mode":"heat"}
        f.manager.send(f.cfg,ctl,row,timezone.utc,"r1",0)
        self.assertFalse(h.writes)
        self.assertNotIn("set_hvac_mode",row)
        with self.assertRaises(ValueError):ctl.record({},"hvac_mode","off",h.now)
        with self.assertRaises(DispatchCancelled):f.manager._validate_write("r1",f.cfg,0,row,timezone.utc,"hvac_mode","off",{},h.now)
        with self.assertRaises(DispatchCancelled):f.manager._persist(AC,"heat","hvac_mode",{})
        for path in ("services/climate/set_hvac_mode","services/climate/turn_on","services/climate/turn_off","services/homeassistant/turn_on","services/climate/set_preset_mode"):
            with self.assertRaises(ValueError),patch("server.http.client.HTTPConnection") as conn:
                api(path,{},dispatch=lambda action:action())
                conn.assert_not_called()
        for minute in range(40):
            row=f.step(minute)
            self.assertNotIn("set_hvac_mode",row)
            self.assertNotIn("suggest_hvac_mode",row)
        self.assertFalse(f.power())
    def test_off_remains_manual(self):
        h=FakeHA(mode="off");f=Fixture(h)
        for minute in range(40):row=f.step(minute,17.0)
        self.assertFalse(f.power())
        self.assertFalse(h.writes)
    def test_pause_cancels_prepared_request_before_dispatch(self):
        class PausingHA(FakeHA):
            manager=None
            def call(self,path,body=None,*,dispatch=None):
                if path.startswith("services/"):
                    self.manager.configure({"action":"pause"})
                return super().call(path,body,dispatch=dispatch)
        h=PausingHA("heat",17);h.temp=19
        f=Fixture(h,power_coast=False)
        h.manager=f.manager
        for minute in range(4):
            h.now+=60
            with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=minute*60):
                f.manager.cycle()
        self.assertTrue(f.manager.conf["paused"])
        self.assertFalse(h.writes)
    def test_expiry_and_unknown_identity_reject_before_request(self):
        h=FakeHA("heat",17);h.temp=19
        f=Fixture(h,power_coast=False)
        f.manager.identities=lambda ids:{}
        for minute in range(5):
            h.now+=60
            with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=minute*60):
                f.manager.cycle()
        self.assertFalse(h.writes)
        c=f.cfg
        row=dict(f.manager.rows["r1"],time=h.now-60)
        with patch("server.time.time",return_value=h.now),self.assertRaises(DispatchCancelled):
            f.manager._validate_write("r1",c,0,row,timezone.utc,"temperature",22,{},h.now)
        self.assertFalse(h.writes)
    def test_native_mode_change_cancels_old_temperature(self):
        h=FakeHA("heat",17);h.temp=19
        f=Fixture(h,power_coast=False)
        f.manager.identities=lambda ids:{x:(x+"device",()) for x in ids}
        row={"set_temperature":22,"mode":"heat","setting":17,"time":h.now,"unit":"°C"}
        h.mode="cool";h.action="cooling"
        with patch("server.time.time",return_value=h.now):
            f.manager.send(f.cfg,Room(),row,timezone.utc,"r1",0)
        self.assertFalse(h.writes)
