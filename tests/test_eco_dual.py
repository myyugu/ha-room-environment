"""Synthetic dual-ledger duration, migration, and cycle interruption regressions."""
import sqlite3
import unittest
from datetime import datetime, timezone
from unittest.mock import patch
from zoneinfo import ZoneInfo
from test_b5_guards import Fixture, FakeHA, T0
from eco import Ledger

UTC=timezone.utc
START=int(T0.timestamp())

def sample(stamp=START, **kw):
    return dict(time=stamp, observe=False, status="active", regulating=True,
        eco=True, eco_effective=True, base=22, target=20, presence="off", protected=False,
        mode="heat", hvac_action="idle", setting=20, temp=20,
        proposal=20, comfort_reference=22, requires_rh=False,
        temperature_reported=stamp, **kw)

class DualLedgerTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.ledger=Ledger(self.db)
    def observe(self,offset=0,binding="a",zone=UTC,**changes):
        row=sample(START+offset);row.update(changes)
        with self.db:self.ledger.observe("r1",row,zone,binding)
        return row
    def totals(self,strategy):
        return sum(self.ledger.recent("r1",T0.date(),strategy=strategy).values())
    def test_ramp_pending_and_isolated(self):
        self.observe()
        for offset in (60,120,180):
            row=self.observe(offset,target=21.5-offset/180, status="issue",
                             temperature_pending=True,temperature_isolated=19,delivery_issue=True)
            self.assertEqual(row["eco_strategy_counted_s"],60)
            self.assertEqual(row["eco_counted_s"],0)
        self.assertEqual(self.totals(True),180)
        self.assertEqual(self.totals(False),0)
    def test_bounded_slow_reports_only_credit_at_new_feedback(self):
        self.observe()
        for offset in (60,120,180):
            row=self.observe(offset,temperature_reported=START)
            self.assertFalse(row["eco_verified"])
            self.assertEqual(row["eco_counted_s"],0)
        self.assertEqual(self.observe(240)["eco_counted_s"],240)
        self.assertEqual(self.totals(True),240)
        self.assertEqual(self.totals(False),240)
        for offset in range(300,721,60):
            self.observe(offset,temperature_reported=START+240)
        self.assertEqual(self.totals(False),240)
        self.assertEqual(self.observe(780)["eco_counted_s"],0)
    def test_direction_and_missing_reference(self):
        for offset,changes in [(0,{"comfort_reference":None}),(60,{"comfort_reference":19}),
             (120,{"eco_effective":False}),(180,{"temperature_pending":True})]:
            self.assertFalse(self.observe(offset,**changes)["eco_verified"])
        self.assertEqual(self.totals(True),180)
        self.assertFalse(self.observe(240,target=24)["eco_strategy_running"])
        row=self.observe(300,mode="cool",setting=25,base=24,target=26,comfort_reference=24,proposal=25)
        self.assertTrue(row["eco_verified"])
    def test_never_bridge_invalid_endpoints(self):
        cases=[dict(observe=True),dict(status="paused"),dict(frozen=True),dict(presence="on"),
               dict(protected=True),dict(regulating=False),dict(temp=None),dict(requires_rh=True,rh=None),
               dict(temperature_reported=None),dict(eco_control_interrupted=True),dict(mode="off")]
        for index,changes in enumerate(cases):
            t=index*240
            self.observe(t)
            self.assertFalse(self.observe(t+60,**changes)["eco_strategy_running"])
            self.assertEqual(self.observe(t+120)["eco_strategy_counted_s"],0)
            self.ledger.forget("r1")
        self.assertEqual(self.totals(True),0)
        self.assertEqual(self.totals(False),0)
    def test_binding_mode_base_timezone_and_gap(self):
        self.observe()
        self.assertEqual(self.observe(60,binding="b")["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(120,binding="b",base=23)["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(180,binding="b",mode="cool",base=24,target=26,setting=25,comfort_reference=24,proposal=25)["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(240,zone=ZoneInfo("America/New_York"),binding="b")["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(600,binding="b")["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(720,binding="b")["eco_strategy_counted_s"],0)
    def test_restart_dedup_migration_and_delete(self):
        self.db.execute("INSERT INTO eco_daily VALUES('r1',?,321)",(T0.date().isoformat(),))
        self.ledger=Ledger(self.db)
        self.assertEqual(self.totals(False),321)
        self.assertEqual(self.ledger.recent("r1",T0.date(),strategy=True),{})
        self.observe()
        self.observe(60)
        self.assertEqual(self.observe(60)["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(0)["eco_strategy_counted_s"],0)
        self.ledger=Ledger(self.db)
        self.assertEqual(self.observe(120)["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(180)["eco_strategy_counted_s"],60)
        self.assertEqual(self.totals(True),120)
        self.assertEqual(self.totals(False),441)
        self.ledger.delete("r1")
        self.assertEqual(self.totals(True),0)
        self.assertEqual(self.totals(False),0)
    def test_midnight_and_dst_local_date_split(self):
        zone=ZoneInfo("America/New_York")
        start=int(datetime(2026,3,7,23,59,30,tzinfo=zone).timestamp())
        for t in [start,start+60]:
            row=sample(t)
            self.ledger.observe("r1",row,zone)
        for strategy in (False,True):
            self.assertEqual(self.ledger.recent("r1",datetime(2026,3,8).date(),strategy=strategy),
                             {"2026-03-08":30,"2026-03-07":30})
    def test_sqlite_rollback_does_not_credit_uncommitted_anchor(self):
        self.observe()
        with self.assertRaises(RuntimeError):
            with self.db:
                self.ledger.observe("r1",sample(START+60),UTC,"a")
                raise RuntimeError("synthetic rollback")
        self.assertEqual(self.totals(True),0)
        self.assertEqual(self.observe(120)["eco_strategy_counted_s"],0)
        self.assertEqual(self.observe(180)["eco_strategy_counted_s"],60)

class CycleInterruptionTests(unittest.TestCase):
    def test_actual_cycle_interrupted_without_log_breaks_both(self):
        class AwayHA(FakeHA):
            fail=False
            def call(self,path,body=None,*,dispatch=None):
                if self.fail: raise ConnectionError("synthetic disconnect")
                out=super().call(path,body,dispatch=dispatch)
                if path=="states":
                    out.append(dict(entity_id="binary_sensor.synthetic_presence",state="off",
                        attributes={"device_class":"occupancy"},last_changed=self.iso(START-3600)))
                return out
        h=AwayHA("heat",20)
        f=Fixture(h,power_coast=False,eco=100,occupancy=["binary_sensor.synthetic_presence"])
        m=f.manager;self.addCleanup(m.db.close)
        def cycle(seconds,fail=False):
            h.now=START+seconds;h.fail=fail
            with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=seconds):
                if fail:
                    with self.assertRaises(ConnectionError):m.cycle()
                else:m.cycle()
        cycle(0);cycle(30)
        self.assertEqual(m.rows["r1"]["eco_strategy_counted_s"],30)
        cycle(60,True);cycle(80)
        self.assertEqual(m.rows["r1"]["eco_strategy_counted_s"],0)
        self.assertEqual(m.rows["r1"]["eco_counted_s"],0)
        cycle(140)
        self.assertEqual(m.rows["r1"]["eco_strategy_counted_s"],60)
