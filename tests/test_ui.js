// Run the shipped UI with a minimal DOM. No live HA or browser session.
const assert=require("node:assert/strict");
const {test}=require("node:test");
const {readFileSync}=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");

function page(fetch=()=>new Promise(()=>{})){
  const nodes={};
  function element(){
    return {
      children:[],dataset:{},style:{},classList:{toggle(){}},
      get lastChild(){return this.children.at(-1)},
      addEventListener(){},setAttribute(){},removeAttribute(){},remove(){},
      prepend(...items){this.children.unshift(...items)},
      append(...items){this.children.push(...items)},
      add(item){this.children.push(item)},
      replaceChildren(...items){this.children=items}
    };
  }
  const get=id=>nodes[id]??=element();
  get("#form").elements={namedItem:get};
  const context={
    window:{addEventListener(){}},location:{hash:""},history:{},AbortController,setTimeout(){},clearTimeout(){},clearInterval(){},
    document:{addEventListener(){},createElementNS:()=>element(),querySelector:get,querySelectorAll:()=>[],createElement:element},
    Option:function(text,value){return {text,value}},
    fetch, setInterval:()=>{}
  };
  const js=readFileSync(path.join(__dirname,"../room_environment/ui.js"),"utf8");
  // Observe the shipped mount's private state only in this test VM.
  vm.runInNewContext(js.replace("return {destroy(){","globalThis.probe=expr=>eval(expr);return {destroy(){")+
    "\nmountRoomEnvironment();",context);
  for(const f of ["details","duration","refresh","send","segments"])context[f]=(...args)=>context.probe(f)(...args);
  return {context,get,show:data=>{
    context.data=data;
    context.probe("state=data;render()");
    return get("#running").textContent;
  }};
}

test("dashboard separates paused, enabled, active, idle and disconnected",()=>{
  const p=page();
  const data={rooms:{},rows:{},devices:[],last:Date.now()/1000};
  assert.equal(p.show(data),"等待绑定房间");
  data.rooms.r1={name:"A",enabled:false};
  assert.equal(p.show(data),"所有房间已暂停");
  data.rooms.r1.enabled=true;
  assert.equal(p.show(data),"等待采样");
  for(const [status,label] of Object.entries({active:"自动控制",standby:"待机",issue:"需核对"})){
    data.rows.r1={status,time:data.last,temp:20,target:20};
    assert.equal(p.show(data),"1 间"+label);
    const flag=p.get("#cards").children[0].children[0].children[5];
    assert.equal(flag.textContent,status==="active"?"达标":label);
  }
  data.rooms.r2={name:"B",enabled:true};
  data.rows.r2={status:"active"};
  assert.equal(p.show(data),"1 间自动控制 · 1 间需核对");
  data.last=0;
  assert.equal(p.show(data),"连接待核对");
  data.paused=true;
  assert.equal(p.show(data),"全屋已暂停");
});

test("display diagnostics and handle legacy history",()=>{
  const {details}=page().context;
  assert.equal(details({reason:"保持设温"},"temperature"),"保持设温");
  const msg=details({fan_reason:"保持风档",feedback:{fan_mode:{
    phase:"recovered",attempt:2,expected:"低风",actual:"低风",elapsed:240,error:"回读失败"
  }}},"fan_mode");
  assert.match(msg,/第2次 · 低风 → 低风 · 已恢复 240 秒/);
  assert.match(msg,/回读失败/);
  for(const phase of ["overridden","changed"]){
    const text=details({feedback:{fan_mode:{phase,attempt:1,expected:"低风",actual:"自动",elapsed:60}}},"fan_mode");
    assert.match(text,/状态变化/);
  }
  assert.match(details({requests:{temperature:{expected:22,attempt:1,at:100}}},"temperature"),/目标 22°C/);
});

test("fixed speed dropdowns only offer the matching level",()=>{
  const {context,get}=page();
  get("ac").value="climate.test";
  context.probe('state={devices:[{id:"climate.test",levels:{low:["低风"],medium:["中风"],high:["高风"]}}]}; fans()');
  for(const [key,level] of [["low","低风"],["medium","中风"],["high","高风"]]){
    assert.deepEqual(get(key).children.map(e=>e.value),["",level]);
  }
});

test("prepared and cancelled requests do not count as sent attempts",()=>{
  const {context}=page();
  for(const phase of ["prepared","cancelled","not_sent"]){
    context.row={requests:{temperature:{phase,expected:22}}};
    const line=context.probe('details(row,"temperature")');
    assert.equal(line,"未发送 · 目标 22°C");
  }
});

test("per-room daily time, missing sensor and inflight action stay visible on pause",()=>{
  const p=page();
  const data={paused:true,rooms:{r1:{name:"测试",enabled:true}},today:"2026-12-20",
    eco_days:{r1:{"2026-12-19":1200,"2026-12-20":3723}},
    rows:{r1:{sensors:{temp:{issue:"缺少实体"}}}},devices:[],last:Date.now()/1000,
    inflight:[{room:"r1",kind:"temperature",value:22}]};
  p.show(data);
  assert.match(p.get("#inflight").textContent,/测试.*22.*请求已发出.*等待 HA 响应/);
  const card=JSON.stringify([p.get("#current").children,p.get("#diagnosticRows").children]);
  assert.match(card,/今日节电时长/);
  assert.match(card,/01:02:03/);
  assert.match(card,/缺少实体/);
  assert.equal(p.context.duration(0),"00:00:00");
  assert.equal(p.context.duration(null),"—");
});

function pending(){
  const calls=[];
  const p=page((url,options)=>new Promise((resolve,reject)=>{
    calls.push({url,options,reject,complete:rev=>resolve({ok:true,json:async()=>({
      rooms:{},rows:{},devices:[],rev,last:Date.now()/1000,paused:true
    })})});
  }));
  return {...p,calls,read:expr=>p.context.probe(expr)};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test("slow initial GET survives polling and foreground reads",async()=>{
  const p=pending();
  for(let i=0;i<5;i++)p.context.refresh();
  assert.equal(p.calls.length,1);
  p.calls[0].complete(11);await flush();
  assert.equal(p.read("state.rev"),11);
  p.context.refresh();p.calls[1].complete(12);await flush();
  assert.equal(p.read("state.rev"),12);
});
test("both obsolete GET outcomes are ignored after a write",async()=>{
  for(const success of [true,false]){
    const p=pending();
    p.calls[0].complete(3);await flush();
    p.context.refresh();
    const post=p.context.send("pause");
    assert.ok(p.calls[1].options.signal.aborted);
    p.calls[2].complete(4);await post;
    p.context.refresh();p.calls[3].complete(5);await flush();
    if(success)p.calls[1].complete(3);
    else p.calls[1].reject(Error("late"));
    await flush();
    assert.equal(p.read("state.rev"),5);
    assert.equal(p.read("offline"),false);
  }
});
test("first error has no stale readings, later failure keeps last state",async()=>{
  const p=pending();
  p.calls[0].reject(Error("offline"));await flush();
  assert.match(p.get("#firstInfo").textContent,/尚未收到/);
  assert.equal(p.get("#retry").hidden,false);
  p.context.refresh();p.calls[1].complete(5);await flush();
  p.context.refresh();p.calls[2].reject(Error("offline"));await flush();
  assert.match(p.get("#alert").textContent,/上次读数/);
  assert.equal(p.read("state.rev"),5);
});
test("an uncertain write is not retried and blocks another toggle until a GET",async()=>{
  const p=pending();
  p.calls[0].complete(4);await flush();
  const send=p.context.send("resume");
  p.calls[1].reject(Error("network"));await send;
  await p.context.send("resume");
  assert.equal(p.calls.length,2);
  p.context.refresh();p.calls[2].complete(5);await flush();
  assert.equal(p.calls.filter(c=>c.options.method==="POST").length,1);
  assert.equal(p.read("uncertain"),false);
});

test("chart leaves missing minutes and invalid measurements blank",()=>{
  const {segments}=page().context;
  const data=[20,21,null,22,23,24].map((temp,i)=>({time:[0,60,80,100,220,281][i],temp}));
  const groups=segments(data,"temp");
  assert.deepEqual(Array.from(groups,g=>Array.from(g,p=>p.time)),[[0,60],[100],[220,281]]);
  assert.equal(segments(data,"rh").length,0);
});
