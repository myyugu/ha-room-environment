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
    def test_report_regression_remains_invalid_after_anchor_clear(self):
        self.observe();self.observe(30)
        for offset,report in ((60,10),(70,20)):
            row=self.observe(offset,temperature_reported=START+report)
            self.assertFalse(row["eco_strategy_running"])
            self.assertFalse(row["eco_verified"])
            self.assertEqual(row["eco_strategy_counted_s"],0)
            self.assertEqual(row["eco_counted_s"],0)
            self.ledger.clear()
        # Equal actual report may re-establish a strategy endpoint; it never
        # makes a previously broken interval eligible.
        recovery=self.observe(80,temperature_reported=START+30)
        self.assertTrue(recovery["eco_strategy_running"])
        self.assertEqual(recovery["eco_strategy_counted_s"],0)
        self.assertEqual(recovery["eco_counted_s"],0)
        self.assertEqual(self.observe(140)["eco_strategy_counted_s"],60)
        self.assertEqual(self.totals(True),90)
        self.assertEqual(self.totals(False),90)
        # A different binding can have an independently older report, but
        # must not inherit time from the preceding device.
        rebound=self.observe(160,binding="b",temperature_reported=START+120)
        self.assertTrue(rebound["eco_strategy_running"])
        self.assertEqual(rebound["eco_strategy_counted_s"],0)
        self.assertEqual(rebound["eco_counted_s"],0)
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
    def test_actual_cycle_regressing_climate_report_breaks_both(self):
        class AwayHA(FakeHA):
            def call(self,path,body=None,*,dispatch=None):
                out=super().call(path,body,dispatch=dispatch)
                if path=="states":
                    out.append(dict(entity_id="binary_sensor.synthetic_presence",state="off",
                        attributes={"device_class":"occupancy"},last_changed=self.iso(START-7200)))
                return out
        h=AwayHA("heat",20);h.temp=20
        f=Fixture(h,power_coast=False,eco=100,heat=22,basis="direct",
                  occupancy=["binary_sensor.synthetic_presence"])
        m=f.manager;self.addCleanup(m.db.close)
        # Fresh sensor/other HA inputs and effective PI remain valid. Only the
        # climate report timestamp is out of order for two controller cycles.
        for t,report,count,verified in ((0,0,0,0),(30,30,30,30),(60,10,0,0),
                                      (70,20,0,0),(80,80,0,0),(140,140,60,0),
                                      (200,200,60,60)):
            h.now=START+t;h.climate_stamp=START+report
            with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=t):
                m.cycle()
            row=m.rows["r1"]
            self.assertTrue(row["regulating"],row)
            self.assertEqual(row["temperature_reported"],START+report,row)
            self.assertEqual(row["eco_strategy_counted_s"],count,row)
            self.assertEqual(row["eco_counted_s"],verified,row)
            if report<30 and t>=60:
                self.assertFalse(row["eco_strategy_running"],row)
                self.assertFalse(row["eco_verified"],row)
        self.assertEqual(sum(m.ledger.recent("r1",T0.date(),strategy=True).values()),150)
        self.assertEqual(sum(m.ledger.recent("r1",T0.date()).values()),90)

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

class LegacySchemaTests(unittest.TestCase):
    def test_old_schema_only_upgrade_is_additive_and_idempotent(self):
        db=sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.executescript("""CREATE TABLE eco_daily(room TEXT NOT NULL,day TEXT NOT NULL,seconds INTEGER NOT NULL,PRIMARY KEY(room,day));
            CREATE TABLE eco_watermark(room TEXT PRIMARY KEY,stamp INTEGER NOT NULL);""")
        db.execute("INSERT INTO eco_daily VALUES('r1',?,123)",(T0.date().isoformat(),))
        db.execute("INSERT INTO eco_watermark VALUES('r1',?)",(START-60,))
        self.assertEqual({name for name, in db.execute("SELECT name FROM sqlite_master WHERE type='table'")},
                         {"eco_daily","eco_watermark"})
        for _ in range(2):
            ledger=Ledger(db)
            self.assertEqual(ledger.recent("r1",T0.date()),{T0.date().isoformat():123})
            self.assertEqual(ledger.recent("r1",T0.date(),strategy=True),{})
            self.assertEqual(db.execute("SELECT stamp FROM eco_watermark").fetchone(),(START-60,))
            self.assertEqual(db.execute("SELECT * FROM eco_strategy_watermark").fetchall(),[])
        ledger.observe("r1",sample(),UTC)
        self.assertEqual(ledger.recent("r1",T0.date()),{T0.date().isoformat():123})
        self.assertEqual(ledger.recent("r1",T0.date(),strategy=True),{})

class DispatchInterruptionTests(unittest.TestCase):
    def test_actual_api_wrapping_and_local_failure_classification(self):
        from unittest.mock import Mock
        from types import SimpleNamespace
        from server import api
        from test_b5_guards import AC
        import os
        for path,status,expected_interruption in [
            ("states/"+AC,404,True),("states/"+AC,503,True),
            ("states/"+AC,400,True),("services/climate/set_temperature",503,True),
            ("services/climate/set_temperature",404,True),
            ("services/climate/set_temperature",400,False),
            ("services/climate/set_temperature",422,False),
        ]:
            with self.subTest(path=path,status=status):
                class AwayHA(FakeHA):
                    fault=False
                    def call(self,requested,body=None,*,dispatch=None):
                        if self.fault and requested==path:
                            conn=Mock()
                            conn.getresponse.return_value=SimpleNamespace(status=status)
                            with patch("server.http.client.HTTPConnection",return_value=conn),patch.dict(os.environ,{"SUPERVISOR_TOKEN":"synthetic"}):
                                return api(requested,body,dispatch=dispatch)
                        out=super().call(requested,body,dispatch=dispatch)
                        if requested=="states":
                            out.append(dict(entity_id="binary_sensor.synthetic_presence",state="off",
                                attributes={"device_class":"occupancy"},last_changed=self.iso(START-3600)))
                        return out
                h=AwayHA("heat",20)
                f=Fixture(h,power_coast=False,eco=100,occupancy=["binary_sensor.synthetic_presence"])
                m=f.manager;self.addCleanup(m.db.close)
                send=m.send
                def inject(c,ctl,row,zone,key,gen):
                    # Force a legal proposal at the exact middle sample,
                    # keeping the actual production send/api path intact.
                    if h.fault: row["set_temperature"]=19
                    return send(c,ctl,row,zone,key,gen)
                m.send=inject
                def cycle(seconds,fault=False):
                    h.now=START+seconds;h.fault=fault
                    with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=seconds):
                        m.cycle()
                    return m.rows["r1"].copy()
                cycle(0)
                before=cycle(30)
                self.assertEqual(before["eco_strategy_counted_s"],30)
                failed=cycle(60,True)
                self.assertTrue(failed["delivery_issue"],failed)
                self.assertIn("HA HTTP "+str(status),failed["reason"])
                self.assertEqual(bool(failed.get("eco_control_interrupted")),expected_interruption,failed)
                self.assertEqual(failed["eco_strategy_counted_s"],0 if expected_interruption else 30)
                recovered=cycle(80)
                self.assertEqual(recovered["eco_strategy_counted_s"],0 if expected_interruption else 20)
                self.assertEqual(recovered["eco_counted_s"],0)

    def test_dispatch_local_backoff_race_and_safety_cancellation(self):
        from test_b5_guards import AC
        from guards import TemperatureGuard
        for issue in ("isolated","opening","mode","invalid_setpoint"):
            with self.subTest(issue=issue):
                class AwayHA(FakeHA):
                    fault=False
                    def call(self,path,body=None,*,dispatch=None):
                        result=super().call(path,body,dispatch=dispatch)
                        if path=="states":
                            result.append(dict(entity_id="binary_sensor.synthetic_presence",state="off",
                                attributes={"device_class":"occupancy"},last_changed=self.iso(START-3600)))
                            result.append(dict(entity_id="binary_sensor.synthetic_opening",state="off",
                                attributes={"device_class":"opening"}))
                        if self.fault and issue=="opening" and path=="states/binary_sensor.synthetic_opening":
                            return dict(result,state="on")
                        if self.fault and issue=="mode" and path=="states/"+AC:
                            return dict(result,state="off")
                        if self.fault and issue=="invalid_setpoint" and path=="states/"+AC:
                            return dict(result,attributes=dict(result["attributes"],temperature=None))
                        return result
                h=AwayHA("heat",20)
                f=Fixture(h,power_coast=False,eco=100,occupancy=["binary_sensor.synthetic_presence"],
                          opening="binary_sensor.synthetic_opening")
                m=f.manager;self.addCleanup(m.db.close)
                send=m.send
                def inject(c,ctl,row,zone,key,gen):
                    if h.fault:
                        row["set_temperature"]=19
                        if issue=="isolated":
                            with patch.object(TemperatureGuard,"permits",return_value=False):
                                return send(c,ctl,row,zone,key,gen)
                    return send(c,ctl,row,zone,key,gen)
                m.send=inject
                def cycle(seconds,fault=False):
                    h.now=START+seconds;h.fault=fault
                    with patch("server.time.time",return_value=h.now),patch("server.time.monotonic",return_value=seconds):
                        m.cycle()
                    return m.rows["r1"].copy()
                cycle(0);self.assertEqual(cycle(30)["eco_strategy_counted_s"],30)
                failed=cycle(60,True)
                self.assertTrue(failed["delivery_issue"],failed)
                local=issue=="isolated"
                self.assertEqual(bool(failed.get("eco_control_interrupted")),not local,failed)
                self.assertEqual(failed["eco_strategy_counted_s"],30 if local else 0)
                if local:self.assertEqual(failed["reason"],"temperature_value_backoff_or_isolated")
                self.assertEqual(cycle(80)["eco_strategy_counted_s"],20 if local else 0)
