"""Local, synthetic entities only. No Home Assistant instance required."""
import http.client
import json
from datetime import datetime, timezone, timedelta
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"room_environment"))
import controller as ctl
import server

NOW=datetime.now(timezone.utc).replace(hour=12,minute=0,second=0,microsecond=0)
CFG=dict(ctl.DEFAULT,name="Demo",ac="climate.test",temp="sensor.room",rh="sensor.humidity",
         occupancy=["binary_sensor.here"],low="quiet",medium="med",high="boost")


def states(now=NOW):
    def item(key,v,**a):
        return dict(entity_id=key,state=v,last_updated=now.isoformat(),last_reported=now.isoformat(),attributes=a)
    return ctl_states([
        item(CFG["temp"],"18",unit_of_measurement="°C"),
        item(CFG["rh"],"55",unit_of_measurement="%",device_class="humidity"),
        item(CFG["occupancy"][0],"on",device_class="occupancy"),
        item(CFG["ac"],"heat",min_temp=16,max_temp=30,target_temp_step=1,
             current_temperature=21,temperature=22,fan_modes=["quiet","med","boost"],fan_mode="quiet")
    ])


ctl_states=server.entities


def sample_response(s,body,now=None):
    rows=[]
    for key in body["variables"]["ids"]:
        if key not in s:
            rows.append(dict(id=key,missing=True))
            continue
        v=s[key]
        attrs=v["attributes"]
        rows.append(dict(id=key,value=v["state"],kind=attrs.get("device_class"),
                         unit=attrs.get("unit_of_measurement"),updated=v["last_updated"],
                         reported=v.get("last_reported")))
    return dict(at=(now or datetime.now(timezone.utc)).isoformat(),rows=rows)


class Policy(unittest.TestCase):
    def setUp(self):
        self.r=ctl.Room()
        self.c=CFG.copy()
        self.s=states()
        self.a=self.s[self.c["ac"]]

    def read(self,sec=0):
        return self.r.evaluate(self.c,self.s,NOW+timedelta(seconds=sec))

    def test_output_thresholds(self):
        for e,band in [(-1,-2),(-.8,-1),(-.2,0),(.79,0),(.8,1),(1.5,2)]:
            row=ctl.pi(dict(CFG,ki=0),"heat",20,20-e,None,22,0,16,30)
            self.assertEqual(row["offset"],band)
            self.assertEqual(row["proposal"],22+band)

    def test_sensor_reference_and_integral(self):
        self.assertEqual(self.read()["set_temperature"],23)
        self.assertEqual(self.r.integral,2)
        self.assertNotIn("set_temperature",self.read(60))
        self.assertEqual(self.read(120)["integral"],3)

    def test_cooling(self):
        self.read()
        self.a["state"]="cool"
        self.s[CFG["temp"]]["state"]="26"
        self.s[CFG["rh"]]["state"]="81"
        row=self.read(60)
        self.assertEqual(row["integral"],-1.5)
        self.assertEqual(row["proposal"],19)

    def test_invalid_readings(self):
        self.assertNotIn("set_temperature",self.read(1801))
        self.s[CFG["temp"]]["state"]="unavailable"
        self.assertNotIn("set_temperature",self.read())

    def test_off_and_pause(self):
        for m in ("off","dry","fan_only","auto","unavailable"):
            self.a["state"]=m
            self.assertNotIn("set_temperature",self.read())
        self.a["state"]="heat"
        self.c["enabled"]=False
        self.assertNotIn("set_temperature",self.read())

    def test_occupancy(self):
        self.c["eco"]=100
        self.s[CFG["occupancy"][0]]["state"]="off"
        for t in range(0,1200,60):
            self.assertEqual(self.read(t)["target"],20)
        self.assertEqual(self.read(1200)["target"],18)
        self.s[CFG["occupancy"][0]]["state"]="unavailable"
        self.assertEqual(self.read(1260)["target"],20)

    def test_fan(self):
        self.c["fan"]=True
        self.read()
        self.assertEqual(self.read(120)["set_fan_mode"],"boost")
        for gap in (0,.2,.4,.5,1,1.5,3):
            self.assertNotEqual(ctl.fan_level(gap,"high",True),"high")
        self.assertEqual(ctl.fan_level(.3,"high",False),"low")

    def test_night(self):
        for h in (0,6,7,21,22,23):
            self.assertEqual(ctl.quiet(self.c,NOW.replace(hour=h)),h<7 or h>=22)
        t=NOW.replace(hour=22)
        s=states(t)
        s[CFG["ac"]]["attributes"]["fan_mode"]="boost"
        self.assertEqual(self.r.evaluate(dict(CFG,fan=True),s,t)["set_fan_mode"],"med")

    def test_setpoint_change_keeps_pi_schedule(self):
        self.read()
        self.a["attributes"]["temperature"]=25
        self.assertNotIn("set_temperature",self.read(60))
        self.assertEqual(self.r.integral,2)
        self.assertEqual(self.read(120)["set_temperature"],23)

    def test_limits(self):
        self.a["attributes"]["current_temperature"]=30
        self.assertEqual(self.read()["proposal"],30)
        self.a["attributes"]["target_temp_step"]=2
        self.assertNotIn("set_temperature",self.read(120))

    def test_bad_config(self):
        for delta in (dict(heat=50),dict(ac="sensor.room"),dict(ki=-1),
                      dict(fan=True,low="auto"),dict(night="25:30"),dict(enabled=1)):
            with self.assertRaises(ValueError):
                ctl.check(dict(CFG,**delta),self.s)

    def test_failed_feedback(self):
        self.read()
        self.r.record({},"temperature",23,NOW.timestamp())
        self.assertNotIn("set_temperature",self.read(120))
        self.assertIn("回读失败",self.read(180)["reason"])


class Lifecycle(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.path=Path(self.tmp.name)/"db"
        self.s=states(datetime.now(timezone.utc))
        self.writes=[]
        self.m=server.Manager(self.path,self.api)

    def tearDown(self):
        self.m.db.close()
        self.tmp.cleanup()

    def api(self,path,body=None,*,dispatch=None):
        if path=="config":
            return dict(unit_system={"temperature":"°C"},time_zone="UTC")
        if path=="states":
            return list(self.s.values())
        if path=="template":
            return sample_response(self.s,body)
        if path=="states/climate.test":
            return self.s[CFG["ac"]]
        if body is not None:
            dispatch(lambda:self.writes.append((path,body)))
            return []
        raise AssertionError(path)

    def update(self,action="save",key="r1"):
        return self.m.configure(dict(action=action,key=key,config=CFG,rev=self.m.conf["rev"]))

    def test_start_and_pause(self):
        self.m.cycle()
        self.assertEqual(self.writes,[])
        self.update()
        self.m.cycle()
        self.assertEqual(self.writes,[("services/climate/set_temperature",dict(entity_id="climate.test",temperature=23))])
        self.update("pause")
        self.m.db.close()
        self.m=server.Manager(self.path,self.api)
        self.m.cycle()
        self.assertTrue(self.m.public()["paused"])
        self.assertEqual(len(self.writes),1)
        self.assertEqual(len(self.m.history("r1")),2)
        self.update("resume")
        self.m.cycle()
        self.assertEqual(len(self.writes),1)
        self.update("toggle")
        self.m.cycle()
        self.assertEqual(len(self.writes),1)
        self.update("delete")
        self.assertEqual(self.m.history("r1"),[])

    def test_duplicate_and_race(self):
        self.update()
        with self.assertRaises(ValueError):
            self.update(key="r2")
        with self.assertRaises(ValueError):
            self.m.configure(dict(action="toggle",key="r1",rev=0))

    def test_recheck(self):
        self.update()
        def changed(path,body=None):
            if path=="states/climate.test":
                return {"state":"off"}
            return self.api(path,body)
        self.m.call=changed
        self.m.cycle()
        self.assertFalse(self.writes)

    def test_http(self):
        httpd=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
        httpd.manager=self.m
        t=threading.Thread(target=httpd.serve_forever,daemon=True)
        t.start()
        def query(path,body=None,csrf=True):
            c=http.client.HTTPConnection("127.0.0.1",httpd.server_port,timeout=5)
            headers={"Content-Type":"application/json"}
            if csrf:
                headers["X-Room-UI"]="1"
            c.request("POST" if body else "GET",path,json.dumps(body) if body else None,headers)
            res=c.getresponse()
            data=res.read()
            c.close()
            return res.status,data
        try:
            self.assertEqual(query("/")[0],403)
            with patch.object(server,"ALLOWED","127.0.0.1"):
                for path in ("/","/ui.js","/style.css","/status","/history/r1"):
                    self.assertEqual(query(path)[0],200)
                payload=dict(action="save",key="r1",rev=0,config=CFG)
                self.assertEqual(query("/configure",payload,False)[0],403)
                self.assertEqual(query("/configure",payload)[0],200)
                self.assertEqual(query("/controller.py")[0],404)
        finally:
            httpd.shutdown()
            httpd.server_close()
            t.join()


if __name__=="__main__":
    unittest.main()
