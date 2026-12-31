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
m.conf["rooms"]["r2"]={**m.conf["rooms"]["r1"],"name":"示例空房","ac":"climate.fake2","temp":"sensor.fake2"}
m.rows={"r1":dict(time=m.last,mode="heat",temp=21.2,target=20,setting=17,observe=True,status="paused",unit="°C",regulating=False,fan_target="low",fan="auto",fan_guard={"phase":"mismatch"},fan_feedback_issue=True,fan_reason="风档反馈不一致 · 等待120秒重发")}
today=__import__("datetime").datetime.fromtimestamp(m.last,timezone.utc).date().isoformat()
yesterday=(__import__("datetime").date.fromisoformat(today)-__import__("datetime").timedelta(days=1)).isoformat()
m.db.execute("INSERT INTO eco_strategy_daily VALUES(?,?,?)",("r1",today,5400))
m.db.execute("INSERT INTO eco_daily VALUES(?,?,?)",("r1",today,1800))
m.db.execute("INSERT INTO eco_strategy_daily VALUES(?,?,?)",("r2",yesterday,0))
st=m.public();m.db.close()
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(APP)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_port}/index.html#room/r1"
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or pw.chromium.executable_path,args=["--no-sandbox"])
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
        p.locator("#edit .close").first.click()
        assert p.locator("#current").get_by_text("今日节能策略运行时长" if lang=="zh" else "Strategy runtime today",exact=True).count()==1
        assert p.locator("#current").get_by_text("今日 HA 回读验证设温时长" if lang=="zh" else "HA-verified setpoint time today",exact=True).count()==1
        p.locator('.nav a[href="#overview"]').click()
        p.locator("#todayEco").wait_for(state="visible")
        assert "01:30" in p.locator("#todayEco").inner_text()
        assert "00:30" in p.locator("#todayVerified").inner_text()
        partial="Partial records" if lang=="en" else "部分缺测"
        for selector in ("#todayCoverage","#todayVerifiedCoverage"):
            assert "1 / 2" in p.locator(selector).inner_text() and partial in p.locator(selector).inner_text()
        assert "2 / 14" in p.locator("#weekInfo").inner_text() and partial in p.locator("#weekInfo").inner_text()
        assert "1 / 14" in p.locator("#verifiedWeekInfo").inner_text() and partial in p.locator("#verifiedWeekInfo").inner_text()
        assert p.locator("#bars .bar").nth(5).inner_text().splitlines()[0]=="0:00"
        assert p.locator("#bars .bar").nth(4).inner_text().splitlines()[0]=="—"
        assert p.locator("#verifiedDays span").count()==7
        assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"overview overflow"
        p.screenshot(path=str(out/f"duration-overview-{width}-{lang}.png"))
        p.locator('.nav a[href="#trends"]').click()
        p.locator("#download").wait_for(state="visible")
        assert p.locator("#verifiedWeekTotal").is_visible()
        assert "1 / 7" in p.locator("#weekInfo").inner_text() and partial in p.locator("#weekInfo").inner_text()
        assert p.locator("#verifiedDays span").count()==7
        assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"trends overflow"
        with p.expect_download() as download:
            p.locator("#download").click()
        exported=json.loads(Path(download.value.path()).read_text())
        assert exported["eco_strategy_days"][today]==5400 and exported["eco_ha_verified_days"][today]==1800
        assert exported["rows"]
        p.screenshot(path=str(out/f"duration-trends-{width}-{lang}.png"))
        p.locator("#roomPick").select_option("r2")
        p.wait_for_function("document.querySelector('#weekInfo').innerText.includes('1 / 7')")
        assert p.locator("#bars .bar").nth(5).inner_text().splitlines()[0]=="0:00"
        assert p.locator("#bars .bar").nth(6).inner_text().splitlines()[0]=="—"
        p.locator('.nav a[href="#more"]').click()
        label="HA 回读验证设温时长" if lang=="zh" else "HA-verified setpoint duration"
        p.locator("#more").get_by_text(label,exact=True).wait_for(state="visible")
        assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),"more overflow"
        assert not errs,errs
        print("PASS",width,lang,"stable room/settings, dual metrics overview/trends/more/export, no power toggle",flush=True)
        p.close()
    b.close()
srv.shutdown()
