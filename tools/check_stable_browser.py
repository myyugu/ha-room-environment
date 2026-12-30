"""Synthetic read-only UI/ingress smoke; no actual HA connection."""
import sys,os,json,time,threading,http.server,functools
from pathlib import Path
from datetime import timezone
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];APP=ROOT/"room_environment"
sys.path.insert(0,str(APP));from server import Manager
from controller import DEFAULT
import profiles
m=Manager(":memory:",lambda *_: (_ for _ in ()).throw(RuntimeError("no HA")))
m.zone=timezone.utc;m.last=int(time.time());m.error=""
m.conf.update(paused=True,rooms={"r1":{**DEFAULT,**profiles.NEW,"name":"示例书房","ac":"climate.fake","temp":"sensor.fake"}})
m.rows={"r1":dict(time=m.last,mode="heat",temp=21.2,target=20,setting=17,observe=True,status="paused",unit="°C",regulating=False,fan_target="low",fan="auto",fan_guard={"phase":"mismatch"},fan_feedback_issue=True,fan_reason="风档反馈不一致 · 等待120秒重发")}
st=m.public();m.db.close()
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(APP)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_port}/index.html#room/r1"
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),args=["--no-sandbox"])
    for width,lang in [(1440,"zh"),(390,"zh"),(320,"zh"),(390,"en")]:
        p=b.new_page(viewport={"width":width,"height":900},is_mobile=width<500,has_touch=width<500)
        errs=[];p.on("pageerror",lambda e:errs.append(str(e)))
        if lang=="en":p.add_init_script("localStorage.setItem('room.environment.language','en')")
        def route(rt):
            path=rt.request.url.split("?")[0].split("#")[0].split("/")[-1]
            if rt.request.method!="GET":raise AssertionError("Unexpected write")
            if path=="status":rt.fulfill(json=st)
            elif path=="r1":rt.fulfill(json=[st["rows"]["r1"]])
            else:rt.continue_()
        p.route("**/*",route)
        p.goto(url);p.locator("#roomTitle").get_by_text("示例书房").wait_for()
        assert p.locator("#equipment").get_by_text("热惯性待机",exact=True).count()==0
        for label,expected in ([("Target fan level","low"),("Reported fan level","auto"),("Fan feedback","Fan feedback mismatch")] if lang=="en" else [("目标风档","low"),("空调回报风档","auto"),("风档回读","风档反馈不一致")]):
            pair=p.locator("#equipment .pair").filter(has=p.get_by_text(label,exact=True))
            assert pair.count()==1 and expected in pair.inner_text(),(label,expected,p.locator("#equipment").inner_text())
        assert p.locator('input[name="power_coast"]').count()==0
        p.locator("#settings").click();p.locator("#edit").wait_for(state="visible")
        assert p.locator('input[name="power_coast_verified"]').count()==0
        p.screenshot(path=str(out/f"stable-{width}-{lang}.png"))
        assert not errs,errs
        print("PASS",width,lang,"stable room/settings, no power toggle",flush=True)
        p.close()
    b.close()
srv.shutdown()
