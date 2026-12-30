"""Synthetic MIoT, HA occupancy and migration fixtures."""
import json
import tempfile
import unittest
from pathlib import Path
from datetime import timedelta
from test_app import CFG, NOW, states
import controller
import presence
import server

EVENT="event.demo_motion_detected_e_2_1"
DURATION="sensor.demo_no_motion_duration_p_2_2"
PIR="event.other_motion"
BINARY="binary_sensor.here"


def entity(eid,value,dc,age=0):
    return {"entity_id":eid,"state":value,"last_changed":(NOW-timedelta(seconds=age)).isoformat(),
            "attributes":{"device_class":dc,"friendly_name":"demo"}}


def motion(eid,seconds):
    return entity(eid,(NOW-timedelta(seconds=seconds)).isoformat(),"motion")


class Tests(unittest.TestCase):
    def setUp(self):
        self.s=states()
        self.s.update({EVENT:motion(EVENT,3600),PIR:motion(PIR,1800),
                       BINARY:entity(BINARY,"off","occupancy",2100),
                       DURATION:entity(DURATION,"5 Minutes","enum",3300)})
        self.c=dict(CFG,eco=100,occupancy=[EVENT,PIR])

    def fuse(self,*ids):
        return presence.fuse(ids,self.s,NOW.timestamp(),presence.paired_sources(self.s))

    def test_filter(self):
        rejected=["binary_sensor.door","binary_sensor.power","event.press","sensor.light"]
        for k,dc in zip(rejected,["door","problem","button","enum"]):
            self.s[k]=entity(k,"on",dc)
        found=server.inventory(server.entities(self.s.values()))
        shown={s["id"] for s in found if s["kind"] and not s["auxiliary"]}
        self.assertEqual(shown,{BINARY,EVENT,PIR})
        self.assertTrue(next(t for t in found if t["id"]==EVENT)["paired"])
        for eid in rejected:
            with self.assertRaises(ValueError):
                controller.check(dict(self.c,occupancy=[eid]),self.s)

    def test_multiple(self):
        controller.check(self.c,self.s)
        self.assertEqual(self.fuse(EVENT,PIR)[1],NOW.timestamp()-1800)
        self.s[PIR]=motion(PIR,40)
        self.assertEqual(self.fuse(EVENT,PIR)[0],"on")
        self.assertEqual(self.fuse(PIR,EVENT)[0],"on")
        self.s[EVENT]["state"]="unavailable"
        self.assertEqual(self.fuse(EVENT,PIR)[0],"on")
        self.assertEqual(self.fuse(EVENT,BINARY)[0],"unknown")
        self.s[BINARY]["state"]="on"
        self.assertEqual(self.fuse(EVENT,BINARY)[0],"on")

    def test_unknown(self):
        for v in ("unavailable","unknown","invalid",(NOW+timedelta(hours=1)).isoformat(),
                  (NOW-timedelta(days=2)).isoformat()):
            self.s[EVENT]["state"]=v
            self.assertEqual(self.fuse(EVENT,PIR)[0],"unknown")
        self.assertEqual(self.fuse()[0],"unknown")
        self.assertEqual(self.fuse("event.removed")[0],"unknown")

    def test_duration(self):
        for label,mins in (("2～5分钟无人移动",2),("5分钟以上无人移动",5),("5 Minutes",5),("30 Minutes",30)):
            self.s[DURATION]=entity(DURATION,label,"enum")
            self.assertEqual(self.fuse(DURATION)[1],NOW.timestamp()-mins*60)
        self.s[DURATION]["state"]="5 Minutes"
        self.assertEqual(self.fuse(EVENT)[1],NOW.timestamp()-300)
        self.s[EVENT]=motion(EVENT,50)
        self.assertEqual(self.fuse(EVENT)[0],"on")
        self.s[DURATION]["state"]="unknown"
        self.assertEqual(self.fuse(DURATION)[0],"unknown")

    def test_return_from_eco(self):
        room=controller.Room()
        self.assertTrue(room.evaluate(self.c,self.s,NOW)["eco"])
        self.s[PIR]=motion(PIR,5)
        row=room.evaluate(self.c,self.s,NOW+timedelta(seconds=60))
        self.assertFalse(row["eco"])
        self.assertEqual(row["target"],20)
        self.assertEqual(row["presence"],"on")
        self.assertIn("output",row)
        self.assertFalse(room.evaluate(self.c,self.s,NOW+timedelta(seconds=120))["eco"])

    def test_protection(self):
        night=NOW.replace(hour=23)
        s=states(night)
        s[EVENT]=motion(EVENT,7200)
        c=dict(self.c,occupancy=[EVENT])
        room=controller.Room()
        self.assertFalse(room.evaluate(c,s,night)["eco"])
        self.assertFalse(room.evaluate(dict(c,night_guard=False),s,night+timedelta(seconds=60))["protected"])
        self.assertTrue(controller.Room().evaluate(dict(c,night_guard=False),s,night)["eco"])

    def test_unique(self):
        for v in ([PIR,PIR],[None],["bad"],"bad",{}):
            with self.assertRaises(ValueError):
                controller.check(dict(self.c,occupancy=v),self.s)

    def test_old_config(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"prefs.db"
            m=server.Manager(path)
            legacy=dict(CFG,occupancy=BINARY)
            del legacy["night_guard"]
            prefs=dict(rooms={"r1":legacy,"r2":dict(legacy,occupancy="")},paused=True,rev=12)
            with m.db:
                m.db.execute("INSERT INTO prefs VALUES(1,?)",(json.dumps(prefs),))
                m.db.execute("INSERT INTO log VALUES('r1',0,'{}')")
            m.db.close()
            m=server.Manager(path)
            try:
                self.assertEqual(m.conf["rooms"]["r1"]["occupancy"],[BINARY])
                self.assertEqual(m.conf["rooms"]["r2"]["occupancy"],[])
                self.assertTrue(m.conf["rooms"]["r1"]["night_guard"])
                self.assertTrue(m.conf["paused"])
                self.assertEqual(m.conf["rev"],12)
                self.assertEqual(m.db.execute("SELECT count(*) FROM log").fetchone()[0],1)
            finally:
                m.db.close()
