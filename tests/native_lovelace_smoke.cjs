// Test the generated custom card in Chromium against the real App Handler.
// Lovelace/Ingress host authentication is a fixture, not an HAOS install.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {once}=require("node:events"), {spawn}=require("node:child_process");
const {chromium}=require("playwright");
const out=path.resolve(process.argv[2]||"native-browser-output");
const source=fs.readFileSync(path.join(__dirname,"../lovelace/www/room-environment-card.js"),"utf8");
const fixture=spawn(process.env.PYTHON||"python3",["-B",path.join(__dirname,"browser_fixture.py")],{stdio:["pipe","pipe","inherit"]});
const fakePage=`<!doctype html><html lang="zh-CN"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta charset="utf-8"><title>HA Lovelace 测试外壳</title><style>body{margin:0}#label{position:fixed;z-index:999;right:3px;top:1px;background:#fff4db;padding:2px 6px;font:11px system-ui}</style>
<div id="label">隔离测试 · HA 外壳模拟</div>
<script type="module">
import '/room-resource.js';
const c=document.createElement('room-environment-card');
c.setConfig({addon_slug:"room_environment"});
window.records=[];
c.hass={user:{id:"fixture",is_admin:!location.search.includes("nonadmin")},callWS:async request=>{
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
      const page=await browser.newPage({viewport:{width,height:width===1440?950:850},hasTouch:width<500});
      const errors=[],requests=[];
      page.on("pageerror",e=>{errors.push(e.message);console.error("PAGE",e.message)});
      page.on("console", msg=>{if(msg.type()==="error")console.error("CONSOLE",msg.text())});
      await page.route(url+"/native*",r=>r.fulfill({contentType:"text/html",body:fakePage}));
      await page.route(url+"/room-resource.js",r=>r.fulfill({contentType:"application/javascript",body:source}));
      await page.route(url+"/api/hassio_ingress/**",async r=>{
        const req=r.request();
        assert.match((await req.allHeaders()).cookie||"",/ingress_session=fixture_session_1234/);
        const endpoint=new URL(req.url()).pathname.split("/").slice(4).join("/");
        requests.push([req.method(),endpoint]);
        await r.fulfill({response:await r.fetch({url:url+"/"+endpoint})});
      });
      await page.goto(url+"/native");
      const card=page.locator("room-environment-card");
      try {await card.locator(".selectRoom").first().waitFor({timeout:8000});} catch(e) {console.error(await page.evaluate(()=>JSON.stringify({url:location.href,body:document.body.innerText,records:window.records,shadow:document.querySelector("room-environment-card")?.shadowRoot?.textContent?.slice(-1200)})),requests,errors);throw e;}
      const snap=async s=>page.screenshot({path:path.join(out,s+"-"+width+".png"),animations:"disabled"});
      const overflow=async()=>page.evaluate(()=>{
        const host=document.querySelector("room-environment-card"), elements=host.shadowRoot.querySelectorAll("main,.panel,.kpis article,dialog[open],.roomLine,.stepper");
        return [...elements].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className,n.clientWidth,n.scrollWidth]);
      });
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
