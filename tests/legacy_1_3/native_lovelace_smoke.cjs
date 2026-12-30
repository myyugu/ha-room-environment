// Test the generated custom card in Chromium against the real App Handler.
// Lovelace/Ingress host authentication is a fixture, not an HAOS install.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {once}=require("node:events"), {spawn}=require("node:child_process");
const {chromium}=require("playwright");
const out=path.resolve(process.argv[2]||"native-browser-output");
const hacs=!!process.env.HACS_ASSETS;
const requested=hacs?(process.env.HACS_ONLY||"apexcharts-card.js,button-card.js").split(","):[];
const resources=Object.fromEntries(requested.map(
  f=>[f,fs.readFileSync(path.join(process.env.HACS_ASSETS,f),"utf8")]));

const source=fs.readFileSync(path.join(__dirname,"../lovelace/www/room-environment-card.js"),"utf8");
const fixture=spawn(process.env.PYTHON||"python3",["-B",path.join(__dirname,"browser_fixture.py")],{stdio:["pipe","pipe","inherit"]});
const fakePage=`<!doctype html><html lang="zh-CN"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta charset="utf-8"><title>HA Lovelace 测试外壳</title><style>body{margin:0}#label{position:fixed;z-index:999;right:3px;top:1px;background:#fff4db;padding:2px 6px;font:11px system-ui}</style>
<div id="label">隔离测试 · HA 外壳模拟</div>
<script type="module">
${requested.map(f=>"await import("+JSON.stringify("/"+f)+");").join("\n")}
await import('/room-resource.js');
const c=document.createElement('room-environment-card');
c.setConfig({addon_slug:"room_environment"});
window.records=[];
c.hass={user:{id:"fixture",is_admin:!location.search.includes("nonadmin")},language:"zh-Hans",
  config:{time_zone:"UTC"},connected:true,states:Object.fromEntries([1,2,3,4].map(i=>[
  "sensor.temp"+i,{state:"20",entity_id:"sensor.temp"+i,attributes:{unit_of_measurement:"°C",device_class:"temperature"},
   last_changed:new Date().toISOString(),last_updated:new Date().toISOString()}])),callWS:async request=>{
  window.records.push(request.type);
  if(request.slug!=="room_environment")throw Error("bad slug");
  if(request.type==="supervisor/ingress/info")return {slug:"room_environment",ingress_url:"/api/hassio_ingress/mock-r00m--env"};
  if(request.type==="supervisor/ingress/session")return {session:"fixture_session_1234"};
  throw Error("unexpected WS");
}};
document.body.append(c);
</script>`;
async function main(){
  fs.mkdirSync(out,{recursive:true});
  const [chunk]=await once(fixture.stdout,"data"), url=String(chunk).trim();
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM});
  try{
    for(const width of [1440,393,320]){
      const tz=width===1440?"America/Los_Angeles":width===393?"Asia/Shanghai":"Pacific/Kiritimati";
      const page=await browser.newPage({viewport:{width,height:width===1440?950:850},hasTouch:width<500,timezoneId:tz});
      const errors=[],requests=[];let missingZero=false;
      page.on("pageerror",e=>{errors.push(e.message);console.error("PAGE",e.message)});
      page.on("console", msg=>{if(msg.type()==="error")console.error("CONSOLE",msg.text())});
      await page.route(url+"/native*",r=>r.fulfill({contentType:"text/html",body:fakePage}));
      await page.route(url+"/room-resource.js",r=>r.fulfill({contentType:"application/javascript",body:source}));
      for(const [filename,body] of Object.entries(resources))
        await page.route(url+"/"+filename,r=>r.fulfill({contentType:"application/javascript",body}));
      await page.route(url+"/api/hassio_ingress/**",async r=>{
        const req=r.request();
        assert.match((await req.allHeaders()).cookie||"",/ingress_session=fixture_session_1234/);
        const endpoint=new URL(req.url()).pathname.split("/").slice(4).join("/");
        requests.push([req.method(),endpoint]);
        const response=await r.fetch({url:url+"/"+endpoint});
        if(missingZero&&endpoint==="status"){
          const data=await response.json(), days=Object.keys(data.eco_days.r1).sort().slice(-7);
          for(const history of Object.values(data.eco_days)){delete history[days[1]];history[days[2]]=0;}
          return r.fulfill({json:data});
        }
        await r.fulfill({response});
      });
      await page.goto(url+"/native");
      const card=page.locator("room-environment-card");
      try {await card.locator(".selectRoom").first().waitFor({timeout:8000});} catch(e) {console.error(await page.evaluate(()=>JSON.stringify({url:location.href,body:document.body.innerText,records:window.records,shadow:document.querySelector("room-environment-card")?.shadowRoot?.textContent?.slice(-1200)})),requests,errors);throw e;}
      const snap=async s=>page.screenshot({path:path.join(out,s+"-"+width+".png"),animations:"disabled"});
      const overflow=async()=>page.evaluate(()=>{
        const host=document.querySelector("room-environment-card"), elements=host.shadowRoot.querySelectorAll("main,.panel,.kpis article,dialog[open],.roomLine,.stepper");
        return [...elements].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth]);
      });
      if(requested.includes("button-card.js")){
        await card.locator("#nativeStatus:not(.nativePreparing) button-card").waitFor({timeout:6500});
        assert.equal(await card.locator("#statusFlag.sr-only").count(),1);
        const nextStatus=page.waitForResponse(r=>r.url().endsWith("/status"));
        await card.locator("#refresh").click();await nextStatus;
        await page.waitForFunction(()=>!document.querySelector("room-environment-card").shadowRoot
          .querySelector("#refresh").hasAttribute("aria-busy"));
        assert.equal(await card.locator("#statusFlag.sr-only").count(),1);
        assert.equal(await card.locator("#nativeStatus:not(.nativePreparing) button-card").count(),1);
        console.log("PASS real upstream button-card keeps a single status badge after refresh",width);
      }
      if(!requested.includes("button-card.js")){
        assert.equal(await card.locator("#statusFlag.sr-only").count(),0);
        assert.equal(await card.locator("#statusFlag:visible").count(),1);
      }
      if(requested.includes("apexcharts-card.js")){
        try {
          await card.locator("#nativeBars:not(.nativePreparing) apexcharts-card .apexcharts-canvas").waitFor({timeout:7000});
        } catch(e) {
          console.error("APEX",await page.evaluate(()=>document.querySelector("room-environment-card")?.shadowRoot?.querySelector("#nativeBars apexcharts-card")?.shadowRoot?.textContent?.slice(-1200)));
          throw e;
        }
        assert.equal(await card.locator("#bars.sr-only").count(),1);
        const bars=card.locator("#nativeBars .apexcharts-bar-area");
        await bars.first().waitFor({state:"attached",timeout:7000});
        const count=await bars.count();
        if(count<7)console.log("DIAG",JSON.stringify(await page.evaluate(()=>{
          const el=document.querySelector("room-environment-card").shadowRoot.querySelector("#nativeBars apexcharts-card");
          const keys=Object.keys(el).filter(k=>/conf|hass|entry|data|chart|time|start|end|span/i.test(k));
          const raw=keys.reduce((o,k)=>{try{const v=JSON.stringify(el[k]);if(typeof v==="string"&&v.length<2500)o[k]=v}catch{} return o;},{});
          return {keys,raw,labels:[...el.shadowRoot.querySelectorAll(".apexcharts-xaxis-label")].map(x=>x.textContent),now:new Date().toISOString()};
        })));
        assert.equal(count,7,"observed "+count+" rendered bar marks");
        const dates=await card.locator("#nativeBars .nativeBarLabels span[title]").evaluateAll(els=>els.map(e=>e.title));
        const snapshot=await (await page.request.get(url+"/status")).json();
        const actual=Object.keys(snapshot.eco_days.r1).sort().slice(-7);
        assert.deepEqual(dates,actual);
        // The official component replaces its SVG during redraw. Measure all
        // marks in a single active frame, not through previous node handles.
        await page.waitForFunction(()=>{
          const native=document.querySelector("room-environment-card")?.shadowRoot?.querySelector("#nativeBars apexcharts-card");
          const marks=[...(native?.shadowRoot?.querySelectorAll(".apexcharts-bar-area")??[])];
          return marks.length===7&&marks.every(e=>e.isConnected&&getComputedStyle(e).fill===
            (e.getAttribute("j")==="6"?"rgb(91, 123, 154)":"rgb(230, 229, 225)"));
        },null,{timeout:7000});
        if(width===393){
          const fallback=await page.evaluate(async ()=>{
            const sr=document.querySelector("room-environment-card").shadowRoot,
              native=sr.querySelector("#nativeBars apexcharts-card"),
              mark=native.shadowRoot.querySelector('.apexcharts-bar-area[j="6"]');
            const parent=mark.parentElement;
            mark.remove();
            await new Promise(r=>requestAnimationFrame(r));
            const visible=!sr.querySelector("#bars").classList.contains("sr-only")&&
              sr.querySelector("#nativeBars").classList.contains("nativePreparing");
            parent.append(mark);
            return visible;
          });
          assert.equal(fallback,true);
          await card.locator("#nativeBars:not(.nativePreparing) .apexcharts-bar-area").first().waitFor();
          assert.equal(await card.locator("#bars.sr-only").count(),1);
          console.log("PASS readable fallback visible during chart redraw; official plot returns only after full marks");
        }
        console.log("PASS renders seven canonical HA dates and today's color via upstream apexcharts-card",width,tz,dates.join(","));
      }
      assert.deepEqual(await overflow(),[]);
      await snap("overview");
      await card.locator(".selectRoom").first().click();
      assert.equal(await card.locator("#roomTitle").textContent(),"客厅");
      await card.getByRole("button",{name:"切换至主卧"}).click();
      assert.equal(await card.locator("#roomTitle").textContent(),"主卧");
      assert.deepEqual(await overflow(),[]);
      await snap("room");
      await card.getByRole("button",{name:"房间设置"}).click();
      assert.ok(await card.locator("#edit").isVisible());
      assert.deepEqual(await overflow(),[]);
      await snap("settings");
      await card.locator("#edit .close").click();
      await card.locator(".nav a[href='#trends']").click();
      await card.locator("#download:enabled").waitFor();
      await snap("trends");
      await card.locator(".nav a[href='#more']").click();
      assert.equal(await card.locator("#add:visible").count(),1);
      await snap("more");
      await card.locator("#add").click();
      assert.ok(await card.locator("#edit").isVisible());
      await snap("add");
      await card.locator("#edit .close").click();
      assert.deepEqual(requests.filter(q=>q[0]==="POST"),[]);
      if(width===393 && requested.includes("apexcharts-card.js")){
        missingZero=true;
        await page.goto(url+"/native");
        await card.locator("#nativeBars:not(.nativePreparing) .nativeBarLabels").waitFor({timeout:7000});
        const labels=await card.locator("#nativeBars .nativeBarLabels strong").allTextContents();
        assert.equal(labels.length,7);
        assert.equal(labels[1],"—");
        assert.equal(labels[2],"0:00");
        assert.equal(await card.locator("#bars.sr-only .bar").count(),7);
        console.log("PASS real ApexCharts data labels preserve missing vs measured zero");
      }
      assert.deepEqual(errors,[]);
      console.log("PASS native custom card",width,"overview room switch settings trends more add",requests.length,"GETs 0 POST");
      await page.goto(url+"/native?nonadmin");
      await card.getByText("家庭环境控制仅对 HA 管理员开放。").waitFor();
      assert.deepEqual(await page.evaluate(()=>window.records),[]);
      await page.close();
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fixture.stdin.end());
