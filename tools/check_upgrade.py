import sys, subprocess, tempfile, json, time
from pathlib import Path
# Run at repository root with all release tags available. Synthetic databases only.
sys.path.insert(0,"room_environment")
import controller,server
from inspect import getsource
from math import floor
from random import Random
def original(tag,path):
    return subprocess.check_output(["git","show",tag+":room_environment/"+path]).decode("utf-8")
for tag in ["v1.0.0","v1.1.0","v1.1.1","v1.1.2","v1.2.0"]:
    # Execute each released PI function in isolation and compare all unaffected
    # values for deterministic samples, including absolute clamps and cooling.
    src=original(tag,"controller.py").split("\ndef pi(",1)[1].split("\ndef ",1)[0]
    old={"floor":floor}
    exec("def pi("+src,old)
    rng=Random(4321)
    for _ in range(1584):
        cfg=dict(kp=rng.choice([.1,1,1.4,2,3]),ki=rng.choice([0,.2,.3,.8,1]))
        mode=rng.choice(["heat","cool"])
        args=(cfg,mode,rng.uniform(17,27),rng.uniform(17,27),rng.uniform(30,95),
              rng.uniform(18,29),rng.uniform(-3,3),16,30)
        before,new=old["pi"](*args),controller.pi(*args)
        if mode=="heat" and before["output"]<=-1.8:
            offset=-3-floor(round(-1.8-before["output"],5))
            before=dict(before,offset=offset,proposal=max(16,min(30,floor(args[5]+offset+.5))))
        assert before==new
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)
        for fname in ["server.py","controller.py"]+([] if tag=="v1.0.0" else ["presence.py"])+(["sampling.py","eco.py"] if tag=="v1.2.0" else []):
            (path/fname).write_text(original(tag,fname),encoding="utf8")
        subprocess.run([sys.executable,"-B","-c",'''
from server import Manager,DEFAULT
import json,time
m=Manager("test.db")
c=dict(DEFAULT,name="demo",ac="climate.test",temp="sensor.temp",rh="sensor.rh",kp=1.4,ki=.3,heat=20.5,fan=True,low="low",medium="medium",high="high",eco=60)
c["occupancy"]="binary_sensor.test" if isinstance(c["occupancy"],str) else ["binary_sensor.test"]
rooms={"r1":c}
for i in range(2,5):
    rooms[f"r{i}"]=dict(c,enabled=i!=2,name=f"Room {i}",ac=f"climate.demo{i}",
                         temp=f"sensor.t{i}",rh=f"sensor.h{i}",heat=18+i,fan=False,eco=i*10)
prefs=dict(paused=True,rev=11,rooms=rooms)
with m.db:
    m.db.execute("insert into prefs values(1,?)",(json.dumps(prefs),))
    for key in rooms:
        m.db.execute("insert into log values(?,?,?)",(key,int(time.time())-90,json.dumps(dict(temp=20.1))))
        m.db.execute("insert into log values(?,?,?)",(key,int(time.time())-172800,json.dumps(dict(temp=19))))
with open("expected.json","w") as f:
    json.dump(prefs,f)
m.db.close()
'''],cwd=tmp,check=True)
        m=server.Manager(path/"test.db",lambda p: (_ for _ in ()).throw(AssertionError(p)))
        data=m.public()
        assert data["paused"] and data["rev"]==11 and not data["rooms"]["r2"]["enabled"]
        assert data["rooms"]["r1"]==dict(controller.DEFAULT,name="demo",ac="climate.test",temp="sensor.temp",rh="sensor.rh",kp=1.4,ki=.3,heat=20.5,fan=True,low="low",medium="medium",high="high",eco=60,occupancy=["binary_sensor.test"])
        expected=json.loads((path/"expected.json").read_text())
        for key,c in expected["rooms"].items():
            c.update(occupancy=["binary_sensor.test"])
            c.setdefault("night_guard",True)
            assert data["rooms"][key]==c
            assert m.history(key)==[{"temp":20.1}]
        assert m.db.execute("SELECT count(*) FROM eco_daily").fetchone()==(0,)
        assert m.db.execute("SELECT count(*) FROM log").fetchone()==(8,)
        # Write settings and new rows before reopening in the old app.
        m.configure(dict(action="resume",rev=11))
        m.configure(dict(action="pause"))
        with m.db:
            m.db.execute("INSERT INTO log VALUES(?,?,?)",("r1",int(time.time()),json.dumps(dict(temp=19.8,eco_counted_s=60))))
            m.db.execute("INSERT INTO eco_daily VALUES('r1','2026-01-01',60)")
            m.db.execute("INSERT INTO eco_watermark VALUES('r1',1234)")
            m.db.execute("INSERT INTO delivery VALUES('climate.test','heat','temperature',?)",(json.dumps(dict(at=1234)),))
        assert m.db.execute("PRAGMA integrity_check").fetchone()==("ok",)
        m.db.close()
        subprocess.run([sys.executable,"-B","-c",'''
from server import Manager
import json,sys
m=Manager("test.db")
assert m.conf["paused"] and m.conf["rev"]==13 and m.conf["rooms"]["r1"]["heat"]==20.5
assert m.history("r1")==[{"temp":20.1},{"temp":19.8,"eco_counted_s":60}]
assert m.db.execute("SELECT count(*) FROM log").fetchone()==(9,)
if sys.argv[1]=="v1.1.2":
    with open("expected.json") as f:
        assert m.conf["rooms"]==json.load(f)["rooms"]
    m.configure(dict(action="resume",rev=13))
    m.configure(dict(action="pause"))
    assert m.conf["paused"] and m.conf["rev"]==15
m.db.close()
''',tag],cwd=tmp,check=True)
        m=server.Manager(path/"test.db")
        assert m.db.execute("SELECT seconds FROM eco_daily").fetchone()==(60,)
        assert m.db.execute("PRAGMA integrity_check").fetchone()==("ok",)
        if tag=="v1.1.2":
            assert m.conf["paused"] and m.conf["rev"]==15 and m.conf["rooms"]==expected["rooms"]
        m.db.close()
        print(tag,"-> 1.3.0 -> old -> 1.3.0 OK; four rooms, settings, history, daily time, integrity and PI checked")
