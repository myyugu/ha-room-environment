"""Integration regressions for fixed-interval fan feedback. Fictional HA only."""
import json
import tempfile
import unittest
from pathlib import Path
from test_b5_guards import Fixture, FakeHA, AC, T0

class Fan201Replay(unittest.TestCase):
    def fixture(self,h,db=":memory:",**kw):
        return Fixture(h,db=db,fan=True,low="low",medium="medium",high="high",
                       power_coast=False,**kw)

    def test_legacy_suspension_real_manager_restart(self):
        h=FakeHA("heat",20)
        with tempfile.TemporaryDirectory() as tmp:
            db=str(Path(tmp)/"state.db")
            f=self.fixture(h,db)
            legacy=dict(phase="suspended",reason="ha_value_reverted",
                before="auto",expected="low",at=T0.timestamp(),reverts=2,failures=2)
            with f.manager.db:
                f.manager.db.execute("INSERT INTO safety VALUES(?,?,?)",(AC,"fan",json.dumps(legacy)))
            f.manager.db.close()
            f=self.fixture(h,db)
            r=f.step(1,22)
            self.assertTrue(r["regulating"])
            self.assertFalse([v for k,v in h.writes if k=="fan_mode"])
            self.assertTrue(r["fan_feedback_issue"])
            r=f.step(2,22)
            self.assertEqual([v for k,v in h.writes if k=="fan_mode"],["low"])
            f.manager.db.close()
            h.fan="auto"
            f=self.fixture(h,db)
            f.step(3,22)
            self.assertEqual([v for k,v in h.writes if k=="fan_mode"],["low"])
            f.step(4,22)
            self.assertEqual([v for k,v in h.writes if k=="fan_mode"],["low","low"])
            self.assertEqual(f.power(),[])
            f.manager.db.close()

    def test_new_target_never_retries_previous(self):
        h=FakeHA("heat",20);f=self.fixture(h)
        for i in range(5):
            h.fan="auto";f.step(i,22)
        n=len([v for k,v in h.writes if k=="fan_mode"])
        self.assertGreater(n,0)
        found=False
        for i in range(5,25):
            h.fan="auto";before=len([v for k,v in h.writes if k=="fan_mode"])
            r=f.step(i,max(17,22-(i-4)*.6))
            sent=[v for k,v in h.writes if k=="fan_mode"][before:]
            self.assertTrue(all(v==r.get("fan_target") for v in sent))
            if r.get("fan_target")=="high":
                found=found or bool(sent)
                self.assertNotIn("low",sent)
        self.assertTrue(found)
        self.assertEqual(f.power(),[])
        f.manager.db.close()

    def test_observe_off_unavailable_no_fan_service(self):
        for mode,extra in (("heat",{"observe":True}),("off",{}),("unavailable",{})):
            h=FakeHA("heat",20);h.mode=mode;f=self.fixture(h,**extra)
            for i in range(8):f.step(i,22)
            self.assertFalse([v for k,v in h.writes if k=="fan_mode"])
            self.assertEqual(f.power(),[])
            f.manager.db.close()
