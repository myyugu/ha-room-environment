// Run the shipped UI with a minimal DOM. No live HA or browser session.
const assert=require("node:assert/strict");
const {test}=require("node:test");
const {readFileSync}=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");

function page(){
  const nodes={};
  function element(){
    return {
      children:[],
      append(...items){this.children.push(...items)},
      add(item){this.children.push(item)},
      replaceChildren(...items){this.children=items}
    };
  }
  const get=id=>nodes[id]??=element();
  get("#form").elements={namedItem:get};
  const context={
    document:{querySelector:get,querySelectorAll:()=>[],createElement:element},
    Option:function(text,value){return {text,value}},
    fetch:()=>new Promise(()=>{}), setInterval:()=>{}
  };
  const js=readFileSync(path.join(__dirname,"../room_environment/ui.js"),"utf8");
  vm.runInNewContext(js,context);
  return {context,get,show:data=>{
    context.data=data;
    vm.runInNewContext("state=data;render()",context);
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
    data.rows.r1={status,temp:20,target:20};
    assert.equal(p.show(data),"1 间"+label);
    const flag=p.get("#cards").children[0].children[0].children[1];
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
  vm.runInNewContext('state={devices:[{id:"climate.test",levels:{low:["低风"],medium:["中风"],high:["高风"]}}]}; fans()',context);
  for(const [key,level] of [["low","低风"],["medium","中风"],["high","高风"]]){
    assert.deepEqual(get(key).children.map(e=>e.value),["",level]);
  }
});

test("prepared and cancelled requests do not count as sent attempts",()=>{
  const {context}=page();
  for(const phase of ["prepared","cancelled","not_sent"]){
    context.row={requests:{temperature:{phase,expected:22}}};
    const line=vm.runInNewContext('details(row,"temperature")',context);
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
  const card=JSON.stringify(p.get("#cards").children);
  assert.match(card,/今日节电模式时长/);
  assert.match(card,/01:02:03/);
  assert.match(card,/缺少实体/);
  assert.equal(p.context.duration(0),"00:00:00");
  assert.equal(p.context.duration(null),"—");
});
