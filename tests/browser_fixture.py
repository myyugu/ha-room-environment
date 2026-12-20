"""Local browser test only. Use the real app handler with an in-memory DB and fake HA."""
from datetime import datetime, timezone, timedelta
from math import sin, pi
import json
import sys
import threading
import time
from test_app import CFG, sample_response, server

now=int(time.time())
instant=datetime.fromtimestamp(now,timezone.utc)
devices={}
rooms={}
for i,name in enumerate(("客厅","主卧","次卧","书房"),1):
    ac,temp,rh,pir=f"climate.demo{i}",f"sensor.temp{i}",f"sensor.rh{i}",f"binary_sensor.motion{i}"
    rooms[f"r{i}"]=dict(CFG,name=name,ac=ac,temp=temp,rh=rh,occupancy=[pir],eco=25*i,
                       fan=True,night_guard=False,night="23:00",morning="07:00")
    def add(key,val,label,**attrs):
        devices[key]=dict(entity_id=key,state=val,attributes=dict(friendly_name=name+label,**attrs),
                          last_updated=instant.isoformat(),last_reported=instant.isoformat(),
                          last_changed=(instant-timedelta(hours=2)).isoformat())
    add(temp,str([20.2,19.9,20.0,18.3][i-1]),"温度",unit_of_measurement="°C",device_class="temperature")
    add(rh,str([54.6,56.2,56.8,53.2][i-1]),"湿度",unit_of_measurement="%",device_class="humidity")
    add(pir,"off" if i==4 else "on","人在",device_class="occupancy")
    add(ac,"heat","空调",min_temp=16,max_temp=30,target_temp_step=1,
        current_temperature=23,temperature=22,fan_modes=["低风","中风","高风"],fan_mode="低风")
    rooms[f"r{i}"].update(low="低风",medium="中风",high="高风")
def fake(path,body=None,*,dispatch=None):
    if path=="config":
        return dict(unit_system={"temperature":"°C"},time_zone="UTC")
    if path=="states":
        return list(devices.values())
    if path=="template":
        return sample_response(devices,body)
    if path.startswith("states/"):
        return devices[path.split("/")[-1]]
    if path.startswith("services/"):
        dispatch(lambda:None)
        return []
    raise AssertionError(path)

server.ALLOWED="127.0.0.1"
m=server.Manager(":memory:",fake)
m.conf["rooms"]=rooms
m.cycle()
with m.db:
    for i,key in enumerate(rooms):
        for j in range(7):
            day=(datetime.now(timezone.utc)-timedelta(days=j)).date().isoformat()
            sec=[3810,6170,1500,8200][i]*[100,132,51,106,78,143,95][j]//100
            m.db.execute("INSERT INTO eco_daily VALUES(?,?,?)",(key,day,sec))
        for k in range(1,1440):
            t=now-60*k
            x=1-k/1440
            target=20 if i!=3 or k>100 else 18
            temp=round(target+.15+.37*sin(2*pi*x*3+i)+.15*sin(2*pi*x*7)+.045*sin(2*pi*x*21),2)
            record=dict(time=t,temp=temp,target=target,rh=round(55+3*sin(2*pi*x+i),1),
                        integral=-.5,output=-.4,setting=22,fan="低风",reason="保持设温",fan_reason="保持风档")
            m.db.execute("INSERT INTO log VALUES(?,?,?)",(key,t,json.dumps(record)))
httpd=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
httpd.manager=m
threading.Thread(target=httpd.serve_forever,daemon=True).start()
print(f"http://127.0.0.1:{httpd.server_port}",flush=True)
try:
    sys.stdin.readline()
finally:
    httpd.shutdown()
    httpd.server_close()
    m.db.close()
