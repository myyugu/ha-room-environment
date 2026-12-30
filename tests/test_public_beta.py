"""Isolated, fictional HA inputs. No network or real appliance writes."""
import sys, time, unittest
from pathlib import Path
from datetime import datetime, timezone, timedelta
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"room_environment"))
from server import Manager
from controller import DEFAULT, Room, pi
import profiles
from sampling import usable_at

class PublicBeta(unittest.TestCase):
    def test_ownership(self):
        rooms={"r1":{"ac":"climate.a"},"r2":{"ac":"climate.b"},"r3":{"ac":"climate.c"}}
        self.assertEqual(set(Manager.ownership_issues(rooms,{"climate.a":("a",()),"climate.b":("a",()),"climate.c":("c",())})),{"r1","r2"})
        self.assertEqual(Manager.ownership_issues(rooms,{"climate.a":("a",("hub",)),"climate.b":("b",("hub",)),"climate.c":("c",())}),{})
        self.assertEqual(set(Manager.ownership_issues(rooms,{"climate.a":("a",()),"climate.b":("b",("a",))})),{"r1","r2","r3"})
    def test_identity_validation(self):
        def fake(path,body):
            assert path=="template"
            return {"climate.a":["a",["hub"],None],"climate.b":["b",["b"],None],"climate.c":[None,[],None]}
        m=Manager(":memory:",fake)
        self.assertEqual(m.identities(["climate.a","climate.b","climate.c"]),{"climate.a":("a",("hub",))})
    def test_pi_target_large(self):
        c={**DEFAULT,**profiles.NEW,"basis":"target","kp":2,"ki":0}
        self.assertEqual(pi(c,"heat",20,24,None,20,0,16,30)["proposal"],16)
        self.assertEqual(pi(c,"cool",25,21,None,25,0,16,30)["proposal"],30)
        c["max_offset"]=1
        self.assertEqual(pi(c,"heat",20,24,None,20,0,16,30)["proposal"],19)
    def test_missing_humidity(self):
        now=datetime.now(timezone.utc)
        c={**DEFAULT,**profiles.NEW,"ac":"climate.a","temp":"sensor.a","rh":"","basis":"target","comfort":True}
        states={"climate.a":{"state":"cool","attributes":{"temperature":26,"min_temp":16,"max_temp":30,"target_temp_step":1,"supported_features":1,"hvac_modes":["cool"]}},
                "sensor.a":{"state":"29","attributes":{"unit_of_measurement":"°C","device_class":"temperature"},"last_reported":now.isoformat()}}
        r=Room().evaluate(c,states,now)
        self.assertTrue(r["regulating"])
        self.assertFalse(r["requires_rh"])
        self.assertTrue(r["humidity_degraded"])
        self.assertIsNone(r["rh"])
        self.assertTrue(usable_at(r,now.timestamp()))
    def test_outdoor_optional_setback(self):
        now=datetime.now(timezone.utc)
        c={**DEFAULT,**profiles.NEW,"ac":"climate.a","temp":"sensor.a","outdoor":"sensor.out","rh":"","basis":"target",
           "occupancy":["binary_sensor.p"],"eco":100,"night_guard":False}
        states={"climate.a":{"state":"cool","attributes":{"temperature":26,"min_temp":16,"max_temp":30,"target_temp_step":1,"supported_features":1,"hvac_modes":["cool"]}},
                "sensor.a":{"state":"29","attributes":{"unit_of_measurement":"°C","device_class":"temperature"},"last_reported":now.isoformat()},
                "sensor.out":{"state":"51","attributes":{"unit_of_measurement":"°C","device_class":"temperature"},"last_reported":now.isoformat()},
                "binary_sensor.p":{"entity_id":"binary_sensor.p","state":"off","attributes":{"device_class":"occupancy"},"last_changed":(now-timedelta(hours=3)).isoformat()}}
        r=Room().evaluate(c,states,now)
        self.assertEqual(r["outdoor_factor"],.5)
        self.assertEqual(r["target"],27)
        states["sensor.out"]["last_reported"]=(now-timedelta(hours=2)).isoformat()
        r=Room().evaluate(c,states,now)
        self.assertEqual(r["outdoor_factor"],1)
        self.assertEqual(r["target"],28)
        states["binary_sensor.p"]["state"]="on"
        self.assertEqual(Room().evaluate(c,states,now)["target"],26)
if __name__=="__main__":
    unittest.main()
