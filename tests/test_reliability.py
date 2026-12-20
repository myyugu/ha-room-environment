"""Fault injection with a virtual clock, an in-memory database and a fake HA."""
from datetime import timedelta, timezone
import json
import unittest
from unittest.mock import patch

from test_app import CFG, NOW, states, ctl, server


class Reliability(unittest.TestCase):
    def setUp(self):
        self.s=states()
        self.a=self.s[CFG["ac"]]["attributes"]
        self.a.update(fan_modes=["自动","高风","低风","中风"],fan_mode="自动",
                      temperature=22,current_temperature=24)
        # Keep this fan/retry fixture in the unchanged PI range. Independent
        # temperature boundary tests exercise the expanded heating response.
        self.c=dict(CFG,kp=1.0,ki=.2,fan=True,low="低风",medium="中风",high="高风")
        self.s[CFG["temp"]]["state"]="20.9"
        self.room=ctl.Room()
        self.calls=[]
        self.broken=set()
        self.manager=server.Manager(":memory:",self.fake)
        self.addCleanup(self.manager.db.close)

    def fake(self,path,body=None,*,dispatch=None):
        if path=="states":
            return list(self.s.values())
        if path.startswith("states/"):
            if "read" in self.broken:
                raise OSError("must stay out of the log")
            return self.s[CFG["ac"]]
        kind=path.split("/set_")[1]
        dispatch(lambda:self.calls.append((self.sec,kind,body[kind])))
        if kind in self.broken:
            raise TimeoutError("must stay out of the log")
        return []

    def tick(self,sec,night=False):
        self.sec=sec
        now=NOW.replace(hour=23 if night else 12)+timedelta(seconds=sec)
        self.s[CFG["temp"]]["last_updated"]=now.isoformat()
        self.s[CFG["temp"]]["last_reported"]=now.isoformat()
        row=self.room.evaluate(self.c,self.s,now)
        with patch("server.time.time",return_value=now.timestamp()):
            self.manager.conf["rooms"].setdefault("r1",self.c)
            self.manager.send(self.c,self.room,row,timezone.utc,"r1",self.manager.generation.get("r1",0))
        row["status"]=self.manager.status(row,self.room)
        return row

    def save(self,**change):
        self.c.update(change)
        self.manager.configure(dict(action="save",key="r1",config=self.c,rev=self.manager.conf["rev"]))

    def test_delayed_ack(self):
        for t in range(0,301,60):
            row=self.tick(t)
        self.assertEqual(row["status"],"issue")
        self.assertIn("回读失败",row["fan_reason"])
        self.assertEqual(row["feedback"]["fan_mode"]["elapsed"],180)
        self.a["fan_mode"]="低风"
        row=self.tick(360)
        self.assertEqual(row["feedback"]["fan_mode"]["phase"],"recovered")
        self.assertEqual(row["status"],"active")
        self.assertFalse(self.room.commands)
        self.assertEqual(self.calls,[(120,"fan_mode","低风")])
        self.assertEqual(self.tick(420)["fan_reason"],"保持风档")

    def test_no_ack_retry_limit_and_cooldown(self):
        for t in range(0,1800,60):
            row=self.tick(t)
        self.assertEqual(self.calls,[(t,"fan_mode","低风") for t in (120,420,720)])
        self.assertEqual(row["feedback"]["fan_mode"]["phase"],"cooldown")
        self.assertEqual(self.tick(1800)["requests"]["fan_mode"]["attempt"],1)
        self.a["fan_mode"]="低风"
        self.assertEqual(self.tick(1860)["status"],"active")

    def test_service_failure_and_changed_demand(self):
        self.broken.add("fan_mode")
        self.tick(0)
        row=self.tick(120)
        self.assertIn("调用失败",row["fan_reason"])
        self.assertNotIn("must stay",json.dumps(row))
        self.broken.clear()
        self.s[CFG["temp"]]["state"]="19"
        self.tick(180)
        self.tick(240)
        self.tick(300)
        self.assertEqual([v for _,k,v in self.calls if k=="fan_mode"],["低风","中风"])

    def test_recheck_failure_not_service_error(self):
        self.broken.add("read")
        self.tick(0)
        row=self.tick(120)
        self.assertFalse(self.calls)
        self.assertIn("复核失败",row["fan_reason"])
        self.assertNotIn("must stay",json.dumps(row))
        self.broken.clear()
        self.assertEqual(self.tick(180)["requests"]["fan_mode"]["attempt"],2)

    def test_scoped_http_diagnostic(self):
        self.manager.call=lambda *args: (_ for _ in ()).throw(RuntimeError("HA HTTP 503"))
        self.tick(0)
        self.assertIn("HA HTTP 503",self.tick(120)["fan_reason"])

    def test_failure_replay_is_cancelled_when_target_already_met(self):
        self.a.update(temperature=26,fan_mode="低风")
        self.broken.add("temperature")
        self.tick(0)
        self.a["current_temperature"]=28
        self.assertNotIn("set_temperature",self.tick(120))
        row=self.tick(180)
        self.assertEqual(row["proposal"],26)
        self.assertEqual(row["status"],"active")
        self.assertEqual(len(self.calls),1)
        self.assertFalse(self.room.commands)

    def test_night_downgrade_survives_temperature_error(self):
        self.a.update(temperature=26,fan_mode="高风")
        self.broken.add("temperature")
        row=self.tick(0,True)
        self.assertEqual(self.calls,[(0,"temperature",22),(0,"fan_mode","低风")])
        self.assertIn("调用失败",row["reason"])
        self.assertTrue(row["set_fan_mode_sent"])
        self.a.update(temperature=22,fan_mode="低风")
        row=self.tick(60,True)
        self.assertEqual(row["feedback"]["temperature"]["phase"],"recovered")
        self.assertEqual(row["feedback"]["fan_mode"]["phase"],"confirmed")
        self.assertFalse(self.room.commands)

    def test_night_downgrade_during_temperature_cooldown(self):
        self.a.update(temperature=26,fan_mode="低风")
        self.broken.add("temperature")
        for t in range(0,361,60):
            self.tick(t,True)
        self.a["fan_mode"]="高风"
        row=self.tick(420,True)
        self.assertEqual([t for t,k,_ in self.calls if k=="temperature"],[0,180,360])
        self.assertEqual(row["feedback"]["temperature"]["phase"],"cooldown")
        self.assertEqual(self.calls[-1],(420,"fan_mode","低风"))

    def test_third_fan_value_ends_old_request_without_stopping_pi(self):
        self.tick(0)
        self.tick(120)
        self.a.update(temperature=26,fan_mode="中风")
        row=self.tick(180)
        self.assertEqual(row["status"],"active")
        self.assertEqual(row["feedback"]["fan_mode"]["phase"],"changed")
        self.assertEqual(row["feedback"]["fan_mode"]["before"],"自动")
        self.assertFalse(self.room.commands)
        self.assertEqual(self.tick(240)["set_temperature"],22)
        self.a["temperature"]=22
        self.assertNotIn("set_fan_mode",self.tick(360))
        self.assertEqual(self.tick(420)["requests"]["fan_mode"]["attempt"],1)

    def test_third_temperature_value_ends_request_without_freezing(self):
        self.a["temperature"]=26
        self.tick(0)
        self.a["temperature"]=25
        row=self.tick(60)
        self.assertEqual(row["status"],"active")
        self.assertEqual(row["feedback"]["temperature"]["phase"],"changed")
        self.assertFalse(self.room.commands)
        self.assertEqual(len(self.calls),1)
        self.assertEqual(self.tick(120)["requests"]["temperature"]["attempt"],1)

    def test_fan_returns_to_auto_after_confirmation(self):
        self.tick(0)
        self.tick(120)
        self.a["fan_mode"]="低风"
        self.assertEqual(self.tick(180)["feedback"]["fan_mode"]["phase"],"confirmed")
        for sec,mode in [(240,"自动"),(300,"中风"),(360,"自动")]:
            self.a["fan_mode"]=mode
            self.assertEqual(self.tick(sec)["fan_reason"],"等待换档")
        self.assertEqual(self.tick(420)["set_fan_mode"],"低风")
        self.assertEqual(self.calls,[(120,"fan_mode","低风"),(420,"fan_mode","低风")])

    def test_fan_changes_together_with_temperature(self):
        self.a.update(temperature=25,fan_mode="低风")
        self.tick(0)
        self.a.update(temperature=22,fan_mode="自动")
        row=self.tick(60)
        self.assertEqual(row["feedback"]["temperature"]["phase"],"confirmed")
        self.assertEqual(row["fan_reason"],"等待换档")
        self.assertEqual(self.tick(120)["set_fan_mode"],"低风")

    def test_disabled_fan_ignores_unattributed_speed_changes(self):
        self.c["fan"]=False
        self.tick(0)
        self.a.update(temperature=25,fan_mode="高风")
        self.tick(120)
        self.assertEqual(self.calls,[(120,"temperature",22)])

    def test_metadata_preserves_controller(self):
        self.save()
        self.manager.controllers["r1"]=self.room
        self.tick(0)
        self.tick(120)
        self.save(humidity=56)
        self.assertIs(self.manager.controllers["r1"],self.room)
        self.assertIn("fan_mode",self.room.commands)
        self.assertEqual(self.room.integral,-1.8)
        self.a.update(temperature=25,fan_mode="中风")
        self.tick(180)
        self.save(name="Renamed")
        self.assertIs(self.manager.controllers["r1"],self.room)
        row=self.tick(240)
        self.assertEqual(row["status"],"active")
        self.assertEqual(row["fan_reason"],"等待换档")
        self.assertEqual(self.calls,[(120,"fan_mode","低风"),(240,"temperature",22)])

    def test_mapping(self):
        ctl.check(self.c,self.s)
        options=ctl.fan_choices(self.a)
        self.assertEqual(options,dict(low=["低风"],medium=["中风"],high=["高风"]))
        for low,high in [("自动","高风"),("高风","低风"),("低风","低风")]:
            with self.assertRaises(ValueError):
                ctl.check(dict(self.c,low=low,high=high),self.s)
        self.c.update(low="高风",high="低风")
        self.tick(0)
        self.assertEqual(self.tick(120)["status"],"issue")
        self.assertFalse(self.calls)
        self.assertEqual(ctl.fan_choices(dict(fan_modes=["3","1","2","0","auto"])),
                         dict(low=["1"],medium=["2"],high=["3"]))

    def test_battery_never_used_for_cooling(self):
        self.s[CFG["ac"]]["state"]="cool"
        sensor=self.s[CFG["rh"]]
        for dc in ("battery","power_factor",None):
            sensor["attributes"]["device_class"]=dc
            self.assertNotIn(CFG["rh"],[d["id"] for d in server.inventory(self.s)])
            with self.assertRaises(ValueError):
                ctl.check(self.c,self.s)
            self.assertEqual(self.tick(0)["status"],"issue")
        self.assertFalse(self.calls)

    def test_off_during_fault(self):
        self.broken.add("fan_mode")
        self.tick(0)
        self.tick(120)
        self.s[CFG["ac"]]["state"]="off"
        self.assertEqual(self.tick(180)["status"],"standby")
        self.assertEqual(len(self.calls),1)
        self.assertFalse(self.room.commands)
