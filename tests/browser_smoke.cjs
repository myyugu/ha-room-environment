// Run with Node, Playwright's Chromium and a local Python installation.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path"), {spawn}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(process.argv[2]||"browser-output");
fs.mkdirSync(out,{recursive:true});
const fixture=spawn(process.env.PYTHON||"python",["-B",path.join(__dirname,"browser_fixture.py")],
  {stdio:["pipe","pipe","inherit"],windowsHide:true});
const failures=[];
const screens=[[1440,960],[393,852],[320,680],[375,812],[430,932],[1280,860],[844,390],[1024,768]];
function checkPage(page){
  page.on("pageerror",e=>{console.error(e);failures.push(e.message)});
  page.on("console",msg=>{if(msg.type()==="error"&&!msg.text().includes("Failed to load resource")){
    console.error(msg.text());failures.push(msg.text());
  }});
}
async function measure(p,label){
  const issues=await p.evaluate(()=>{
    const size=[document.documentElement,...document.querySelectorAll("main,.panel,.kpis article,dialog[open],button,nav,.roomLine, .selectRoom>span,.subhead,.pair")];
    const issues=size.filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2)
      .map(n=>[n.id||n.className||n.tagName,n.clientWidth,n.scrollWidth]);
    const hit=[...document.querySelectorAll("button,a,summary,select")].filter(n=>n.offsetHeight>0&&
      window.innerWidth<=960&&(n.offsetHeight<44||n.offsetWidth<44));
    return issues.concat(hit.map(b=>[b.id||b.textContent,b.offsetWidth,b.offsetHeight]));
  });
  console.log(label,"overflow or small targets",JSON.stringify(issues));
  if(issues.length)failures.push([label,issues]);
}
async function screenshot(p,label,fullPage=true){
  // Label the isolated screenshot, never the shipped dashboard.
  await p.evaluate(()=>{
    const tag=document.createElement("div");tag.id="fixtureLabel";tag.textContent="隔离测试数据";
    Object.assign(tag.style,{position:"fixed",top:"1px",right:"3px",
      background:"#fff9e7",fontSize:"11px",color:"#79501d",padding:"1px 5px",borderRadius:"5px",zIndex:90});
    (document.querySelector("dialog[open]")||document.body).append(tag);
  });
  await p.screenshot({path:path.join(out,label+".png"),fullPage,animations:"disabled"});
  await p.locator("#fixtureLabel").evaluate(n=>n.remove());
}
async function ready(p){
  await p.locator("#cards .roomLine").first().waitFor({timeout:7000});
  await p.waitForFunction(()=>document.querySelector("#graphMessage").hidden,null,{timeout:7000});
}
async function snapPage(p,label){
  await screenshot(p,label+"-viewport",false);
  const view=p.viewportSize();
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  if(h>view.height){
    await p.setViewportSize({width:view.width,height:h+2});
    await p.evaluate(()=>window.scrollTo(0,0));
  }
  await screenshot(p,label,false);
  await p.setViewportSize(view);
}
async function openPage(p,hash){
  await p.locator('.nav a[href="#'+hash+'"]').click();
  await p.waitForFunction(page=>document.querySelector("main").dataset.page===page,hash);
}
async function inRoom(p,index=0){
  await p.locator(".selectRoom").nth(index).click();
  await p.locator("#switchCard").waitFor();
}
async function reviewPages(p,width){
  assert.equal(await p.locator("#pause:visible,#settings:visible,#roomPick:visible,#toggle:visible,#download:visible").count(),0);
  assert.equal(await p.locator(".nav a").count(),3);
  assert.equal(await p.locator(".kpis svg").count(),4);
  assert.equal(await p.locator(".selectRoom").count(),4);
  await inRoom(p);
  await measure(p,width+" room");
  assert.equal(await p.locator("#settings:visible").count(),1);
  assert.equal(await p.locator("#prev").isDisabled(),true);
  assert.equal(await p.locator("#next").getAttribute("aria-label"),"下一间");
  await p.locator("#next").focus();await p.keyboard.press("ArrowRight");
  assert.equal(await p.locator("#roomTitle").textContent(),"主卧");
  await p.keyboard.press("ArrowLeft");
  assert.equal(await p.locator("#roomTitle").textContent(),"客厅");
  if([1440,393].includes(width))await snapPage(p,"room-"+width);
  await p.locator("#diagnostics summary").click();
  await p.locator("#refresh").click();
  await p.waitForFunction(()=>!document.querySelector("#refresh").hasAttribute("aria-busy"));
  assert.ok(await p.locator("#diagnostics[open]").count());
  await p.locator("#settings").click();
  await p.locator("#edit[open]").waitFor();
  await measure(p,width+" edit");
  if([1440,393].includes(width))await screenshot(p,"settings-"+width,false);
  await p.locator('#form input[name="name"]').fill("编辑保留");
  await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await p.waitForFunction(()=>!document.querySelector("#refresh").hasAttribute("aria-busy"));
  assert.equal(await p.locator('#form input[name="name"]').inputValue(),"编辑保留");
  assert.ok(await p.locator('#form input[name="name"]:focus').count());
  await p.keyboard.press("Escape");
  await openPage(p,"trends");
  await p.locator("#download:enabled").waitFor();
  assert.equal(await p.locator("#roomPick:visible").count(),1);
  await p.selectOption("#roomPick","r3");
  await p.waitForFunction(()=>document.querySelector("#logTitle").textContent.startsWith("次卧")&&!document.querySelector("#download").disabled);
  await p.locator("#showRh").click();
  assert.ok(await p.locator("#goalLegend").isHidden());
  await p.locator("#trend").focus();
  await p.keyboard.press("ArrowLeft");
  assert.match(await p.locator("#chartTime").textContent(),/湿度/);
  await p.locator("#showTemp").click();
  if(width<=760){
    await p.locator("#timeline summary").first().click();
    await p.locator("#timeline details[open]").waitFor();
    assert.ok(await p.locator(".scroll").isHidden());
  }
  await measure(p,width+" trends");
  if([1440,393].includes(width))await snapPage(p,"trends-"+width);
  if(width===393){
    const [download]=await Promise.all([p.waitForEvent("download"),p.locator("#download").click()]);
    assert.equal(download.suggestedFilename(),"room-log.json");
    const exported=JSON.parse(fs.readFileSync(await download.path(),"utf8"));
    const original=await (await p.request.get(new URL("/history/r3",p.url()).href)).json();
    assert.deepEqual(exported,original);
    console.log("PASS 24h JSON exactly matches /history/r3",exported.length);
  }
  await openPage(p,"more");
  await measure(p,width+" more");
  assert.equal(await p.locator("#pause:visible").count(),1);
  assert.equal(await p.locator("#toggle:visible").count(),0);
  if([1440,393].includes(width))await snapPage(p,"more-"+width);
  await p.locator("#add").click();await p.locator("#edit[open]").waitFor();
  assert.ok(await p.locator("#remove").isHidden());
  if([1440,393].includes(width))await screenshot(p,"add-"+width,false);
  await p.locator("#edit .close").click();
  await openPage(p,"overview");
  console.log("PASS",width,"single entry, keyboard, dialog edit survives refresh, history, more, add");
}
async function gestures(p){
  await inRoom(p);
  const cdp=await p.context().newCDPSession(p);
  const touch=async(type,points)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points});
  async function stroke(x,y,dx,dy,multi=false){
    const pts=t=>[ {x:x+t*dx,y:y+t*dy,id:1},...(multi?[{x:x+t*dx+10,y:y+t*dy+10,id:2}]:[]) ];
    await touch("touchStart",pts(0));
    for(const t of [.25,.5,.75,1])await touch("touchMove",pts(t));
    await touch("touchEnd",[]);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  }
  async function swipe(dx,dy=0,edge=false,multi=false){
    const b=await p.locator("#current").boundingBox();
    await stroke(edge?(dx>0?21:p.viewportSize().width-21):b.x+b.width/2,b.y+b.height/2,dx,dy,multi);
  }
  const room=()=>p.locator("#roomTitle").textContent();
  await swipe(90);assert.equal(await room(),"客厅");
  await swipe(-95);assert.equal(await room(),"主卧");
  await swipe(95,0,true);assert.equal(await room(),"主卧");
  await swipe(-95,0,true);assert.equal(await room(),"主卧");
  await swipe(-47);assert.equal(await room(),"主卧");
  await swipe(-48);assert.equal(await room(),"次卧");
  await swipe(48);assert.equal(await room(),"主卧");
  await swipe(34);await swipe(-76,64);assert.equal(await room(),"主卧");
  await p.evaluate(()=>window.scrollTo(0,0));
  await swipe(80,0,false,true);assert.equal(await room(),"主卧");
  await swipe(90);assert.equal(await room(),"客厅");
  await swipe(-110);await swipe(-110);await swipe(-110);await swipe(-110);
  assert.equal(await room(),"书房");
  assert.ok(await p.locator("#next").isDisabled());
  assert.match(await p.locator("#position").textContent(),/4.*4/);
  await p.locator("#settings").click();await stroke(200,270,-110,0);
  await p.keyboard.press("Escape");assert.equal(await room(),"书房");
  await openPage(p,"trends");
  const graph=await p.locator("#trend").boundingBox();
  await stroke(graph.x+160,graph.y+60,-110,0);
  assert.equal(await p.locator("#roomPick").inputValue(),"r4");
  console.log("PASS Chromium touch: forward/back, first/last, short, vertical, multi-touch, both edges, 47/48px, form, chart");
}
async function networkChecks(browser,url){
  const p=await browser.newPage({viewport:{width:393,height:852},hasTouch:true,isMobile:true});
  checkPage(p);p.setDefaultTimeout(5000);
  const baseline=await (await p.request.get(url+"/status")).json();
  const history=await (await p.request.get(url+"/history/r1")).json();
  let response=baseline,mode="hold",reads=0,posts=0;
  const held=[];
  await p.route("**/status",async route=>{
    reads++;
    if(mode==="hold"){held.push(route);return}
    if(mode==="fail")return route.abort();
    return route.fulfill({json:response});
  });
  await p.route("**/configure",async route=>{posts++;return route.abort()});
  let records=history;
  await p.route("**/history/*",r=>r.fulfill({json:records}));
  await p.clock.install({time:new Date()});
  await p.clock.pauseAt(new Date(Date.now()+1200));
  await p.goto(url);
  await p.locator("#first").waitFor();
  assert.equal(reads,1);
  assert.equal(await p.locator("#dashboard").isVisible(),false);
  await screenshot(p,"loading",false);
  for(let i=0;i<2;i++){
    await p.clock.runFor(16000);
    assert.equal(reads,i+1);
    const name="隔离房间-"+i;
    await held.shift().fulfill({json:{...baseline,rev:100+i,rooms:{...baseline.rooms,r1:{...baseline.rooms.r1,name}}}});
    await p.locator("#cards .selectRoom").first().getByText(name,{exact:true}).waitFor();
    if(!i){
      const req=p.waitForRequest("**/status");
      await p.clock.runFor(14050);await req;
    }
  }
  console.log("PASS two consecutive 16s status successes; no overlapping GET or starvation");
  mode="fail";
  await p.locator("#refresh").click();
  await p.locator("#alert").waitFor();
  assert.match(await p.locator("#alert").textContent(),/上次读数/);
  assert.ok(await p.locator("#dashboard").isVisible());
  await screenshot(p,"offline-cached",false);
  mode="ok";
  await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await p.locator("#alert").waitFor({state:"hidden"});
  response={...baseline,last:baseline.last-240};
  await p.locator("#refresh").click();await p.locator("#alert").waitFor();
  assert.match(await p.locator("#alert").textContent(),/3 分钟/);
  assert.equal(await p.locator("#tempAvg span").textContent(),"—");
  response={...baseline,rows:{...baseline.rows,r1:{...baseline.rows.r1,temp:null,sensors:{temp:{issue:"实体不可用"}}}}};
  await p.locator("#refresh").click();await p.locator("#alert").waitFor({state:"hidden"});
  assert.match(await p.locator("#tempCount").textContent(),/^3/);
  assert.match(await p.locator("#rhCount").textContent(),/^4/);
  records=[];await openPage(p,"trends");
  await p.selectOption("#roomPick","r2");
  await p.getByText("最近 24 小时暂无记录",{exact:true}).waitFor();
  assert.ok(await p.locator("#download").isDisabled());
  assert.equal(await p.locator("#timeline details").count(),0);
  await screenshot(p,"empty-history",false);
  await openPage(p,"more");
  await p.locator("#pause").click();
  await p.locator("#writeError").waitFor();
  await p.clock.fastForward(60000);
  assert.equal(posts,1);
  console.log("PASS cached failure, foreground recovery, stale, separate validity, empty history, failed POST not replayed");
  await p.close();

  const q=await browser.newPage({viewport:{width:375,height:812}});
  checkPage(q);q.setDefaultTimeout(5000);
  let slow=true,initial;
  await q.route("**/status",r=>{
    if(slow){initial=r;return}
    return r.fulfill({json:{...baseline,rooms:{},rows:{},eco_days:{},last:0}});
  });
  await q.clock.install({time:new Date()});
  await q.clock.pauseAt(new Date(Date.now()+1200));
  await q.goto(url);await q.locator("#first").waitFor();
  await q.clock.runFor(26000);
  await q.locator("#retry").waitFor();
  assert.doesNotMatch(await q.locator("body").innerText(),/上次读数/);
  await screenshot(q,"first-timeout",false);
  slow=false;
  assert.ok(await q.locator("#refresh").isHidden());
  await q.locator("#retry").click();
  await q.locator("#empty").waitFor();
  assert.ok(await q.locator("#begin").isVisible());
  await initial.abort().catch(()=>{});
  await screenshot(q,"empty-rooms",false);
  await openPage(q,"more");
  assert.ok(await q.locator("#pause").isEnabled());
  await q.close();
  console.log("PASS 25s first-read timeout, correct first-error copy, manual retry, empty rooms, pause before binding");
}
async function writesAndAccessibility(browser,url){
  const p=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(6000);checkPage(p);
  const actions=[];
  p.on("request",req=>{if(req.method()==="POST")actions.push(req.postDataJSON().action)});
  await p.goto(url);await ready(p);
  for(const width of [320,393,1280]){
    await p.setViewportSize({width,height:850});
    await p.evaluate(()=>document.documentElement.style.fontSize="130%");
    await measure(p,width+" large text");
    await inRoom(p);await measure(p,width+" large room");
    if(width===320)await screenshot(p,"large-text-room",false);
    await p.locator("#settings").click();
    await measure(p,width+" large edit");
    await p.locator("#edit .close").click();
    await openPage(p,"trends");await measure(p,width+" large trends");
    await openPage(p,"overview");
  }
  assert.equal(actions.length,0);
  await p.evaluate(()=>document.documentElement.style.fontSize="");
  await p.setViewportSize({width:375,height:812});
  await inRoom(p);
  const ax=await p.locator("#switchCard").ariaSnapshot();
  assert.match(ax,/上一间.*disabled/);assert.match(ax,/下一间/);
  fs.writeFileSync(path.join(out,"accessibility.txt"),ax);
  await p.locator("#toggle").click();await p.getByText("启用房间",{exact:true}).waitFor();
  await p.locator("#toggle").click();await p.getByText("暂停房间",{exact:true}).waitFor();
  await p.locator("#settings").click();
  await p.locator('#form input[name="name"]').fill("临时名称");
  await p.selectOption('#form select[name="ac"]',"climate.demo2");
  await p.locator("#form details summary").click();
  for(const [k,f] of [["low","低风"],["medium","中风"],["high","高风"]])await p.selectOption('#form select[name="'+k+'"]',f);
  await p.setViewportSize({width:375,height:410});
  await p.locator("#save").click();
  await p.locator("#error").waitFor();
  assert.match(await p.locator("#error").innerText(),/重复控制/);
  for(const sel of ["#save","#error"]){
    const box=await p.locator(sel).boundingBox();
    assert.ok(box.y>=0&&box.y+box.height<=410,sel+" must fit reduced viewport");
  }
  await screenshot(p,"reduced-height-error",false);
  await p.setViewportSize({width:375,height:812});
  await p.selectOption('#form select[name="ac"]',"climate.demo1");
  await p.locator("#sources input").nth(1).check();
  await p.locator('#presets button').last().click();
  for(const [k,f] of [["low","低风"],["medium","中风"],["high","高风"]])await p.selectOption('#form select[name="'+k+'"]',f);
  await p.locator("#save").click();
  await p.locator("#edit").waitFor({state:"hidden"});
  const after=await (await p.request.get(url+"/status")).json();
  assert.equal(after.rooms.r1.name,"临时名称");
  assert.equal(after.rooms.r1.occupancy.length,2);
  assert.equal(after.rooms.r1.kp,1.4);
  assert.equal(after.rooms.r1.ki,.3);
  await openPage(p,"more");
  await p.locator("#pause").click();await p.getByText("恢复全屋",{exact:true}).waitFor();
  await p.locator("#pause").click();await p.getByText("全部暂停",{exact:true}).waitFor();
  await openPage(p,"overview");await inRoom(p);
  await p.locator("#settings").click();
  await p.locator("#remove").click();await p.locator("#confirmDelete").click();await p.locator("#edit").waitFor({state:"hidden"});
  assert.equal(await p.locator("#cards .roomLine").count(),3);
  await openPage(p,"more");
  await p.locator("#add").click();
  await p.locator('#form input[name="name"]').fill("测试房间");
  await p.selectOption('#form select[name="ac"]',"climate.demo1");
  await p.selectOption('#form select[name="temp"]',"sensor.temp1");
  await p.locator('#form input[name="enabled"]').uncheck();
  await p.locator("#save").click();await p.locator("#edit").waitFor({state:"hidden"});
  const result=await (await p.request.get(url+"/status")).json();
  assert.equal(result.rooms.r1.enabled,false);
  assert.deepEqual(actions,["toggle","toggle","save","save","pause","resume","delete","save"]);
  console.log("PASS accessibility tree and isolated /configure only",actions.join(","));
  await p.close();
}

async function run(){
 const [chunk]=await Promise.race([once(fixture.stdout,"data"),once(fixture,"exit").then(()=>{throw Error("fixture exited")})]);
 const url=chunk.toString().trim();
 assert.match(url,/^http:\/\/127\.0\.0\.1:\d+$/);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM});
 console.log("Chromium",browser.version(),"real Handler, synthetic HA only");
 try{
  for(const [width,height] of process.env.EXTRA_ONLY?[]:screens){
    const p=await browser.newPage({viewport:{width,height},locale:"zh-CN",isMobile:width<=960,hasTouch:width<=960});
    p.setDefaultTimeout(5000);let writes=0;
    p.on("request",req=>{if(req.method()==="POST")writes++});
    checkPage(p);await p.goto(url);await ready(p);
    await measure(p,width+"x"+height);
    await snapPage(p,"overview-"+width);
    await reviewPages(p,width);
    if(width===393)await gestures(p);
    assert.equal(writes,0);console.log("PASS",width,"zero unintended POSTs");
    await p.close();
  }
  await networkChecks(browser,url);
  await writesAndAccessibility(browser,url);
  assert.deepEqual(failures,[]);
  console.log("PASS all browser checks");
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fixture.stdin.end());
