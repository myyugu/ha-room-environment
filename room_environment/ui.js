"use strict";
function mountRoomEnvironment({root=document, transport=fetch, routeLocation=location, routeHistory=history,
  native=false, visuals, teardown=new AbortController()}={}){
const $=s=>root.querySelector(s), $$=s=>root.querySelectorAll(s);
const focusNode=()=>root.activeElement;
const listener=(target,event,fn,options={})=>target?.addEventListener(event,fn,{...options,signal:teardown.signal});

const form=$("#form"),field=k=>form.elements.namedItem(k);
let page="overview",state,editing,editRev,busy=false,activeKey,offline=false,uncertain=false;
const value=(v,n=1)=>Number.isFinite(v)?v.toFixed(n):"—";
const unit=(v,u)=>Number.isFinite(v)?value(v)+u:"—";
const clock=t=>Number.isFinite(t)&&t>0?new Date(t*1000).toLocaleTimeString("zh-CN",{hour12:false}):"—";
const shortClock=t=>clock(t).slice(0,5);
const names={heat:"制热",cool:"制冷",off:"关机",dry:"除湿",fan_only:"送风",auto:"自动",heat_cool:"冷暖"};
const icons={
  more:"M5 12a1 1 0 102 0 1 1 0 10-2 0 M11 12a1 1 0 102 0 1 1 0 10-2 0 M17 12a1 1 0 102 0 1 1 0 10-2 0",
  prev:"M15 5l-7 7 7 7",export:"M12 3v12M7 10l5 5 5-5M4 15v5h16v-5",
  home:"M3 10 12 3l9 7v10H3z M8 13q4-6 8 0 M9 16q3-4 6 0 M12 18h.01",
  ha:"M3 10 12 3l9 7v10H3z M12 20v-9 M8 12l4 4 4-4",
  grid:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  rooms:"M4 21V4l12-2v19M2 21h20M16 6h4v15M12 12h.1",
  trend:"M3 3v17h18M6 14l5-5 4 3 6-7",
  leaf:"M20 3C20 7 22 19 12 20c-7 1-11-9-4-13 4-2 7 0 12-4ZM3 21l12-11",
  temp:"M9 14V5a3 3 0 016 0v9a5 5 0 11-6 0ZM12 10v7 M12 17h.01 M18 5h2M18 9h1",
  drop:"M12 2C9 7 5 10 5 14a7 7 0 0014 0c0-4-4-7-7-12ZM9 14a3 3 0 003 3",
  pause:"M8 5v14M16 5v14",play:"M6 4l13 8-13 8z",plus:"M5 12h14M12 5v14",
  refresh:"M20 11a8 8 0 10-2 7M20 5v6h-6",
  gear:"M4 7h7m4 0h5M4 17h10m4 0h2M11 7a2 2 0 104 0 2 2 0 10-4 0M14 17a2 2 0 104 0 2 2 0 10-4 0",
  log:"M6 3h12v18H6z M9 8h6M9 12h6M9 16h4",next:"M9 5l7 7-7 7"
};
function icon(name){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
  path.setAttribute("d",icons[name]);svg.append(path);return svg;
}
for(const item of $$("[data-icon]"))item.prepend(icon(item.dataset.icon));
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function notice(id,message){
  $(id).hidden=!message;$(id).textContent=message||"";
}

// One status read at a time. A write invalidates both outcomes of the old GET.
const POLL=15000, TIMEOUT=25000;
let reading,writing,epoch=0,retryTimer;
async function request(path,msg,controller=new AbortController()){
  const options=msg?{method:"POST",headers:{"Content-Type":"application/json","X-Room-UI":"1"},
    body:JSON.stringify(msg)}:{cache:"no-store"};
  const timer=setTimeout(()=>controller.abort(),TIMEOUT);
  try{
    const res=await transport("./"+path,{...options,signal:controller.signal});
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw Error(data.error||"请求失败，请检查应用");
    if(controller.signal.aborted)throw Error("连接超时");
    return data;
  }finally{clearTimeout(timer)}
}
function cancelRead(){
  epoch++;
  clearTimeout(retryTimer);
  reading?.abort();
  reading=null;
}
function applyStatus(data){
  if(!data?.rooms||!data.rows||!Array.isArray(data.devices)||!Number.isInteger(data.rev))
    throw Error("应用返回的状态不完整");
  state=data;
  offline=uncertain=false;
  render();
}
async function refresh(){
  if(busy||reading||teardown.signal.aborted)return;
  clearTimeout(retryTimer);
  const controller=new AbortController(),generation=epoch;
  reading=controller;
  $("#refresh").setAttribute("aria-busy","true");
  $("#retry").disabled=true;
  if(!state)$("#firstTitle").textContent="正在读取房间状态";
  try{
    const data=await request("status",null,controller);
    if(generation!==epoch||reading!==controller)return;
    applyStatus(data);
  }catch{
    if(generation!==epoch||reading!==controller)return;
    offline=true;
    if(state)render();
    else{
      $("#connection").textContent="连接中断";
      $("#firstTitle").textContent="暂时无法连接应用";
      $("#firstInfo").textContent="尚未收到房间数据，将自动重试。";
      $("#retry").hidden=false;
    }
    retryTimer=setTimeout(refresh,5000);
  }finally{
    if(reading===controller){
      reading=null;
      $("#refresh").removeAttribute("aria-busy");
      $("#retry").disabled=false;
    }
  }
}
async function send(action,key,config){
  if(busy||!state||teardown.signal.aborted||(unsafeControls()&&action!=="pause"))return;
  const inEdit=$("#edit").open;
  busy=true;const controller=new AbortController();writing=controller;cancelRead();
  $("#refresh").removeAttribute("aria-busy");
  notice("#writeError","");notice("#error","");
  updateButtons();
  try{
    const data=await request("configure",{action,key,config,rev:inEdit?editRev:state.rev},controller);
    if(teardown.signal.aborted)return;
    if(inEdit)$("#edit").close();
    if(action==="save"){activeKey=key;clearTrend()}
    if(action==="delete"){
      page="overview";routeLocation.hash="overview";clearTrend();
    }
    applyStatus(data);
  }catch(e){
    if(teardown.signal.aborted)return;
    uncertain=true;
    const message=(e.name==="AbortError"?"请求超时":e.message)+"。未自动重发，正在重新读取状态，请核对后再操作。";
    notice($("#edit").open?"#error":"#writeError",message);
  }finally{
    busy=false;writing=null;
    if(!teardown.signal.aborted){updateButtons();retryTimer=setTimeout(refresh,uncertain?0:1200);}
  }
}
function overview(data,stale){
  const rooms=Object.entries(data.rooms);
  if(data.paused)return "全屋已暂停";
  if(data.error||stale)return "连接待核对";
  if(!rooms.length)return "等待绑定房间";
  const states=rooms.filter(([,c])=>c.enabled).map(([key])=>data.rows[key]?.status);
  if(!states.length)return "所有房间已暂停";
  const count=key=>states.filter(s=>s===key).length;
  const parts=[];
  for(const [key,label] of [["active","自动控制"],["standby","待机"],["issue","需核对"]]){
    if(count(key))parts.push(count(key)+" 间"+label);
  }
  if(states.some(s=>!s))parts.push("等待采样");
  return parts.join(" · ");
}
function duration(seconds){
  if(seconds==null)return "—";
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(v=>String(v).padStart(2,"0")).join(":");
}
function sensorNote(d){
  if(!d)return "";
  if(d.issue)return d.issue;
  return "HA 上报 "+clock(Date.parse(d.reported)/1000);
}


const roomNodes=new Map();
const fresh=t=>Number.isFinite(t)&&t>0&&Date.now()/1000-t<=180&&Date.now()/1000-t>=-10;
const stale=()=>!state||offline||!!state.error||!fresh(state.last);
function dayOf(day,offset){
  const date=Date.parse(day+"T00:00:00Z");
  return Number.isFinite(date)?new Date(date+offset*86400000).toISOString().slice(0,10):null;
}
function ecoSeconds(key){
  const days=state.eco_days?.[key];
  return state.today&&days?days[state.today]??null:null;
}
function compact(seconds){
  if(seconds==null)return "—";
  if(seconds>0&&seconds<60)return seconds+" 秒";
  return Math.floor(seconds/3600)+" 小时 "+Math.floor(seconds%3600/60)+" 分";
}
function total(day){
  const rooms=Object.keys(state.rooms);
  if(!day||!rooms.length||rooms.some(key=>!state.eco_days?.[key]))return null;
  const nums=rooms.map(key=>state.eco_days[key][day]).filter(Number.isFinite);
  return nums.length?nums.reduce((a,b)=>a+b,0):null;
}
function metric(id,v,suffix){
  $(id).replaceChildren(el("span",v),el("em",suffix));
}
function averages(keys,field,id,suffix){
  const vals=keys.map(k=>state.rows[k]).filter(r=>r&&!stale()&&fresh(r.time)&&
    Number.isFinite(r[field])&&!r.sensors?.[field]?.issue).map(r=>r[field]);
  metric("#"+id+"Avg",vals.length?value(vals.reduce((a,b)=>a+b)/vals.length):"—",suffix);
  $("#"+id+"Count").textContent=vals.length+" / "+keys.length+" 间数据有效";
}
function unsafeControls(){return offline||uncertain||!!state?.error||!!(state?.last&&!fresh(state.last));}
function updateButtons(){
  const blocked=busy||unsafeControls()||!state;
  $("#pause").disabled=busy||!state||(blocked&&state.paused);
  $("#add").disabled=$("#begin").disabled=blocked||!state.devices.length||Object.keys(state.rooms).length>=12;
  for(const b of $$("#toggle,#settings,#save,#remove,.roomAction"))b.disabled=blocked;
  $("#refresh").disabled=busy;
}
function statusFor(c,r){
  if(state.paused||!c.enabled)return ["已暂停","neutral"];
  if(stale()||!fresh(r.time))return [r.time?"读数待核对":"等待采样","warn"];
  if(r.status==="standby")return ["待机","neutral"];
  if(r.status==="issue")return ["需核对","warn"];
  if(r.humidity_warning)return ["湿度异常","warn"];
  if(!Number.isFinite(r.temp)||!Number.isFinite(r.target))return ["待核对","warn"];
  const diff=r.temp-r.target;
  if(Math.abs(diff)<=.50001)return ["达标","ok"];
  return [(diff>0?"偏暖 ":"偏冷 ")+value(Math.abs(diff))+"°","warn"];
}
function statusBadge(node,c,r){
  const [label,kind]=statusFor(c,r);node.textContent=label;node.className="pill "+kind;
}
function choose(key){
  if(!state?.rooms[key]||key===activeKey)return;
  activeKey=key;cursor=null;
  $("#diagnostics").open=false;
  render();
}
function roomNodesFor(key){
  if(roomNodes.has(key))return roomNodes.get(key);
  const line=el("article",null,"roomLine"),select=el("button",null,"roomGrid selectRoom");
  const name=el("b"),flag=el("span"),summary=el("span",null,"roomSummary");
  const cells=["实测室温","湿度","生效目标","空调回报设温"].map(label=>{
    const cell=el("span");cell.append(el("small",label),el("span"));return cell;
  });
  select.append(name,...cells,flag,icon("next"),summary);
  select.onclick=()=>{routeLocation.hash="room/"+key};
  line.append(select);$("#cards").append(line);
  const option=new Option("",key);$("#roomPick").add(option);
  const nodes={line,name,select,flag,cells,option,summary};roomNodes.set(key,nodes);
  return nodes;
}
function updateRoom(key,c){
  const r=state.rows[key]||{},n=roomNodesFor(key);
  if(n.name.textContent!==c.name)n.option.textContent=n.name.textContent=c.name;
  statusBadge(n.flag,c,r);
  const values=[unit(r.temp,"°C"),unit(r.rh,"%"),unit(r.target,"°C"),unit(r.setting,"°C")];
  n.cells.forEach((cell,i)=>cell.lastChild.textContent=values[i]);
  n.summary.textContent="目标 "+values[2]+" · 设温 "+values[3];
  n.select.setAttribute("aria-label",c.name+"，实测室温 "+values[0]+"，湿度 "+values[1]+"，生效目标 "+values[2]+"，空调回报设温 "+values[3]+"，"+n.flag.textContent+"，查看房间详情");
}
function pair(label,v){
  const line=el("div",null,"pair");line.append(el("span",label),el("b",v||"—"));return line;
}
function control(){
  const c=state.rooms[activeKey],r=state.rows[activeKey]||{};
  const inactive=state.paused||!c.enabled;
  if($("#roomTitle").textContent!==c.name)$("#roomTitle").textContent=c.name;
  statusBadge($("#roomFlag"),c,r);
  const keys=Object.keys(state.rooms),index=keys.indexOf(activeKey);
  $("#prev").disabled=index<=0;$("#next").disabled=index===keys.length-1;
  const dots=$("#roomDots"), signature=JSON.stringify(keys.map(k=>[k,state.rooms[k].name]));
  if(dots.dataset.signature!==signature){
    dots.dataset.signature=signature;
    dots.replaceChildren(...keys.map(k=>{
      const button=el("button");button.type="button";button.dataset.key=k;
      button.setAttribute("aria-label","切换至"+state.rooms[k].name);
      button.onclick=()=>{if(!busy&&!$("#edit").open&&state?.rooms[k]){choose(k);routeHistory.replaceState(null,"","#room/"+k)}};
      return button;
    }));
  }
  for(const dot of dots.children)dot.setAttribute("aria-pressed", String(dot.dataset.key===activeKey));
  const position="第 "+(index+1)+" 间 / 共 "+keys.length+" 间";
  if($("#position").textContent!==position)$("#position").textContent=position;
  $("#sampleAt").textContent="采样 "+clock(r.time);
  const metrics=[["temp","实测室温",unit(r.temp,"°C")],["rooms","生效目标",unit(r.target,"°C")],
    ["gear","空调回报设温",unit(r.setting,"°C")],["drop","相对湿度",unit(r.rh,"%")],
    ["leaf","今日节电时长",duration(ecoSeconds(activeKey))]];
  $("#current").replaceChildren(...metrics.map(([kind,label,v])=>{
    const box=el("div"),name=el("span",label);name.prepend(icon(kind));box.append(name,el("b",v));return box;
  }));
  $("#equipment").replaceChildren(pair("空调回报设温",unit(r.setting,"°C")),pair("机内温度",unit(r.internal,"°C")),
    pair("空调模式",names[r.mode]||"未知"),pair("实际风档",r.fan),pair("调温",inactive?"已暂停":r.reason||"等待采样"),
    pair("调风",inactive?"已暂停":r.fan_reason||"等待采样"));
  $("#toggle").replaceChildren(icon(c.enabled?"pause":"play"),c.enabled?"暂停房间":"启用房间");
  const signal=(r.signal||"未知")+(r.inactive_min==null?"":" · "+r.inactive_min+" 分钟");

  const saving=r.eco_verified&&!inactive&&!stale()&&fresh(r.time)?"已核验":r.eco?"已放宽目标":r.protected?"夜间保护":"";
  $("#diagnosticRows").replaceChildren(
    pair("本房采样",clock(r.time)),pair("独立温度计",sensorNote(r.sensors?.temp)),
    pair("相对湿度",unit(r.rh,"%")+" · "+sensorNote(r.sensors?.rh)),
    pair("湿度参考",c.humidity+"% · 仅监测"),pair("时段",r.night==null?"—":r.night?"夜间":"日间"),
    pair("人在信号",signal),pair("节电系数",String(c.eco)+(saving?" · "+saving:"")),
    pair("积分 / 输出",value(r.integral,2)+" / "+value(r.output,2)));
}
function statistics(){
  const days=Array.from({length:7},(_,i)=>dayOf(state.today,i-6));
  const single=page==="trends"||page==="room";
  const vals=days.map(day=>single?state.eco_days?.[activeKey]?.[day]??(day===state.today?ecoSeconds(activeKey):null):total(day)),known=vals.filter(Number.isFinite);
  const peak=Math.max(1,...known);
  $("#weekTotal").textContent=known.length?compact(known.reduce((a,b)=>a+b,0)):"—";
  $("#weekInfo").textContent=known.length?(single?state.rooms[activeKey].name:"各房间时长相加")+" · 有记录 "+known.length+" 天":"暂无可用记录";
  $("#energy small:last-child").textContent=single?"按 HA 日期统计本房间已确认时长。缺测不补算。":"按 HA 日期汇总各房间已确认时长，重叠时段分别累计。缺测不补算。";
  const bars=days.map((day,i)=>{
    const bar=el("div",null,"bar"),s=vals[i],label=day?day.slice(5).replace("-","/"):"—";
    const fill=el("i");fill.style.height=(s==null?0:100*s/peak)+"%";
    const track=el("div");track.append(fill);
    bar.title=label+" · "+duration(s);
    bar.append(el("span",s==null?"—":Math.floor(s/3600)+":"+String(Math.floor(s%3600/60)).padStart(2,"0")),
      track,el("span",day&&i===6?"今天":label));
    return bar;
  });
  $("#bars").replaceChildren(...bars);
  const sampleKey=single?activeKey:activeKey||Object.keys(state.rooms)[0];
  visuals?.bars(days,vals,state.rooms[sampleKey]?.temp);
}
function summary(keys,old){
  const counts={active:0,standby:0,paused:0,issue:0};
  for(const k of keys){
    const row=state.rows[k];
    const status=state.paused||!state.rooms[k].enabled?"paused":
      old||!fresh(row?.time)||!["active","standby"].includes(row?.status)?"issue":row.status;
    counts[status]++;
  }
  const warn=old||counts.issue;
  $("#statusFlag").textContent=state.paused?"全屋已暂停":warn?"需核对":counts.active?"运行中":"待机";
  const kind=warn?"warn":state.paused?"neutral":"ok";
  const flag=$("#statusFlag");
  // Preserve accessibility-only presentation when a HACS badge replaces the
  // fallback visually; updating status is not a reason to add a second badge.
  for(const cls of ["ok","warn","neutral"])flag.classList.toggle(cls,cls===kind);
  visuals?.status($("#statusFlag").textContent,kind);
  const valid=keys.filter(k=>!old&&fresh(state.rows[k]?.time)&&Number.isFinite(state.rows[k].temp)&&Number.isFinite(state.rows[k].rh)).length;
  $("#statusRows").replaceChildren(pair("自动调控",counts.active+" 间"),pair("设备待机",counts.standby+" 间"),
    pair("已暂停",counts.paused+" 间"),pair("需核对或待采样",counts.issue+" 间"),
    pair("温湿度均有效",valid+" / "+keys.length+" 间"));
  $("#statusNote").textContent=state.last?"采集批次 "+clock(state.last):"等待采样";
  $("#globalState").textContent=state.paused?"全屋已暂停":"按房间配置调控";
  $("#serviceInfo").replaceChildren(pair("应用版本","1.3.0"),pair("HA 日期",state.today),pair("采集批次",clock(state.last)),
    pair("调温周期","2 分钟"),pair("调风检查","每分钟"),pair("日志保留","14 天"));
}
function render(){
  const keys=Object.keys(state.rooms),old=stale();
  $("#first").hidden=true;
  $("#refresh").hidden=false;
  if(page==="room"&&!state.rooms[activeKey])page="overview";
  $("#overview").dataset.page=page;
  $("#title").textContent=({overview:"全屋环境",trends:"趋势与诊断",room:"房间详情",more:"更多"})[page];
  $("#more").hidden=page!=="more";
  $("#empty").hidden=!!keys.length||page==="more";$("#dashboard").hidden=!keys.length||page==="more";
  $("#globalNotice").hidden=!state.paused;
  summary(keys,old);
  $("#connection").textContent=offline?"连接中断":state.error?"HA 待核对":old?"采样待核对":"HA 已连接";
  $("#connection").classList.toggle("online",!old);
  $("#date").textContent=dayOf(state.today,0)?state.today.replace(/-/g," / "):"HA 日期未知";
  $("#stamp").textContent=state.last?"更新于 "+clock(state.last):"等待首次采样";
  notice("#alert",offline?(state.last?"应用连接中断，以下为上次读数。":"连接中断，尚无采样。"):
    state.error||(old&&state.last?"采样超过 3 分钟或时间异常，以下为上次读数。":""));
  $("#running").textContent=overview(state,old);
  const enabled=keys.filter(k=>state.rooms[k].enabled).length;
  metric("#counts",enabled," / "+keys.length);
  averages(keys,"temp","temp","°C");averages(keys,"rh","rh","%");
  const seconds=total(state.today);
  metric("#todayEco",seconds==null?"—":duration(seconds).slice(0,-3)," 时 : 分");
  $("#todayEco").title=duration(seconds);
  notice("#inflight",(state.inflight||[]).map(f=>
    (state.rooms[f.room]?.name||"房间")+" · "+(f.kind==="fan_mode"?"调风":"调温")+" "+f.value+
    " 请求已发出，等待 HA 响应。暂停后该指令仍可能生效。").join(" "));
  $("#pause").classList.toggle("resume",state.paused);
  $("#pauseText").textContent=state.paused?"恢复全屋":"全部暂停";
  $("#pause span").replaceChildren(icon(state.paused?"play":"pause"));
  for(const [key,n] of roomNodes)if(!state.rooms[key]){
    n.line.remove();n.option.remove();roomNodes.delete(key);
  }
  if(!state.rooms[activeKey])activeKey=keys[0];
  for(const key of keys)updateRoom(key,state.rooms[key]);
  if(activeKey){
    if($("#roomPick").value!==activeKey)$("#roomPick").value=activeKey;
    $("#previewRoom").textContent=state.rooms[activeKey].name;
    control();statistics();
    if(page==="overview"||page==="trends")loadTrend();
    if(page==="trends")historyView();
  }else clearTrend();
  updateButtons();
}

function choices(k,list,selected,required=false){
  const node=field(k);node.replaceChildren(new Option(required?"请选择":"未选择",""));
  for(const item of list)node.add(new Option(item.label,item.id));
  if(selected&&!list.some(v=>v.id===selected))node.add(new Option("待核对 · "+selected,selected));
  node.value=selected||"";
}
function fans(c={}){
  const levels=state.devices.find(d=>d.id===field("ac").value)?.levels;
  for(const id of ["low","medium","high"]){
    const options=levels?.[id]||[];
    choices(id,options.map(m=>({id:m,label:m})),c[id],true);
  }
  $("#fanFields").hidden=!field("fan").checked;
}
function selected(){
  return [...$$("#sources input:checked")].map(e=>e.value);
}
function sensorList(ids){
  const list=$("#sources");
  list.replaceChildren();
  const labels={binary:"存在 / 移动",event:"移动事件",duration:"无移动时长"};
  const items=state.devices.filter(d=>d.kind&&(!d.auxiliary||ids.includes(d.id)));
  for(const id of ids)if(!items.some(d=>d.id===id))items.push({id,name:"旧绑定不可用，请取消勾选"});
  for(const d of items){
    const label=el("label",null,"source"), checkbox=el("input");
    checkbox.type="checkbox";checkbox.value=d.id;checkbox.checked=ids.includes(d.id);
    const detail=el("span",d.name);
    detail.append(el("small",(labels[d.kind]||"需核对")+(d.paired?" + 无移动时长":"")+" · "+d.id));
    label.append(checkbox,detail);
    list.append(label);
  }
  if(!items.length)list.append(el("small","没有检测到兼容的人体存在或移动信号"));
}
function describe(){
  const k=Number(field("eco").value);
  const count=selected().length;
  $("#selected").textContent="已选 "+count+" 个信号源 · 不选则关闭无人节电";
  $("#strength").textContent=k+" / 100";
  $("#saving").textContent=!k?"全天保持舒适目标":!count?"未绑定人在传感器，不会触发节电":
    "连续无人 "+Math.round(60-k*.4)+" 分钟，制热降低、制冷提高 "+value(k*.02)+"°C。有人或信号未知时恢复。";
  const active=field("enabled").checked&&!state.paused;
  $("#note").textContent=active?"保存后自动控制可能覆盖遥控器或米家设置。要自行调节，请先暂停本房间。仅需自行调风时，请关闭自动调风。":"保存设置后仍处于暂停状态。";
  $("#save").textContent=active?"保存并控制":"保存设置";
}
function edit(key){
  if(busy||uncertain||offline)return;
  const c=state.rooms[key]||state.defaults;
  editing=key||Array.from({length:12},(_,i)=>"r"+(i+1)).find(id=>!state.rooms[id]);
  editRev=state.rev;
  $("#heading").textContent=key?"房间设置":"绑定新房间";
  $("#remove").hidden=!key;notice("#error","");
  for(const [k,v] of Object.entries(c)){
    if(k==="occupancy"){sensorList(v);continue}
    if(field(k).type==="checkbox")field(k).checked=v;
    else if(field(k).tagName!=="SELECT")field(k).value=v;
  }
  for(const [key,domain,unit] of [["ac","climate"],["temp","sensor","°C"],["rh","sensor","%"]]){
    const list=state.devices.filter(d=>d.domain===domain&&(!unit||d.unit===unit));
    choices(key,list.map(d=>({id:d.id,label:d.name+" · "+d.id})),c[key],key==="temp"||key==="ac");
  }
  fans(c);describe();$("#edit").showModal();fitKeyboard();$("#edit").scrollTop=0;
}
form.onsubmit=e=>{
  e.preventDefault();const c={};
  for(const [key,def] of Object.entries(state.defaults)){
    if(key==="occupancy"){c[key]=selected();continue}
    const f=field(key);
    c[key]=typeof def==="boolean"?f.checked:typeof def==="number"?Number(f.value):f.value.trim();
  }
  send("save",editing,c);
};
field("ac").onchange=()=>fans();
for(const b of $$("[data-step-field]"))b.onclick=()=>{
  const input=field(b.dataset.stepField);if(b.dataset.dir==="1")input.stepUp();else input.stepDown();describe();
};
for(const button of $$("#presets button"))button.onclick=()=>{
  field("kp").value=button.dataset.p;
  field("ki").value=button.dataset.i;
};
field("fan").onchange=()=>{$("#fanFields").hidden=!field("fan").checked};
form.oninput=describe;
function fitKeyboard(){
  if(!window.visualViewport)return;
  const viewport=window.visualViewport;
  $("#edit").style.maxHeight=Math.floor(viewport.height*.94)+"px";
  if(window.innerWidth>590)$("#edit").style.bottom="";
  if($("#edit").open&&window.innerWidth<=590){
    $("#edit").style.bottom=Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+"px";
    const input=focusNode();
    if(input?.matches("input,select"))input.scrollIntoView({block:"nearest"});
  }
}
listener(window.visualViewport,"resize",fitKeyboard);
listener(window.visualViewport,"scroll",fitKeyboard);
$("#remove").onclick=()=>{$("#confirmRemove").showModal();$("#keepRoom").focus()};
$("#keepRoom").onclick=()=>$("#confirmRemove").close();
$("#confirmDelete").onclick=()=>{$("#confirmRemove").close();send("delete",editing)};
$("#pause").onclick=()=>send(state.paused?"resume":"pause");
$("#add").onclick=$("#begin").onclick=()=>edit();
for(const b of $$(".close"))b.onclick=()=>b.closest("dialog").close();
function details(r,kind){
  const f=r.feedback?.[kind],cmd=r.requests?.[kind];
  const unit=kind==="temperature"?"°C":"";
  const lines=[kind==="temperature"?r.reason:r.fan_reason];
  if(f){
    const phase={pending:"等待回读",confirmed:"已确认",recovered:"已恢复",changed:"状态变化，取消旧请求",overridden:"状态变化（旧记录）",
      retry:"待重试",cooldown:"冷却中",expired:"冷却结束"}[f.phase];
    lines.push("第"+f.attempt+"次 · "+f.expected+unit+" → "+(f.actual??"—")+unit+" · "+phase+" "+f.elapsed+" 秒");
    if(f.error&&!lines[0]?.includes(f.error))lines.push(f.error);
  }
  if(cmd){
    if(["prepared","cancelled","not_sent"].includes(cmd.phase)){
      lines.push("未发送 · 目标 "+cmd.expected+unit);
    }else{
      lines.push(clock(cmd.at)+" · 第"+cmd.attempt+"次 · 目标 "+cmd.expected+unit);
    }
  }
  return lines.filter(Boolean).join("\n")||"—";
}


let series="temp",trendRows=[],trendKey,trendStamp,historyRead,logRows=[],cursor=null;
function clearTrend(){
  historyRead?.abort();historyRead=null;trendKey=null;trendStamp=null;trendRows=[];cursor=null;
  logRows=[];
}
function paintTrend(){
  $("#lastPoint").textContent=trendRows.length?"末次 "+shortClock(trendRows.at(-1).time):"";
  draw($("#trend"),trendRows,series==="temp"?["temp","target"]:["rh"],true);
}
async function loadTrend(force=false){
  const key=activeKey,stamp=state.rows[key]?.time||state.last;
  if(!key||(!force&&key===trendKey&&(historyRead||trendStamp===stamp)))return;
  if(key!==trendKey)clearTrend();
  historyRead?.abort();
  const reader=new AbortController();
  historyRead=reader;trendKey=key;
  $("#retryHistory").hidden=true;
  if(!trendRows.length){notice("#graphMessage","正在读取历史…");paintTrend()}
  try{
    const rows=await request("history/"+key,null,reader);
    if(historyRead!==reader)return;
    if(!Array.isArray(rows))throw Error();
    trendRows=rows;trendStamp=stamp;cursor=null;
    notice("#graphMessage","");paintTrend();

  }catch{
    if(historyRead!==reader)return;
    trendStamp=null;
    notice("#graphMessage",trendRows.length?"历史更新失败，显示上次记录":"历史读取失败");
    $("#retryHistory").hidden=false;

  }finally{if(historyRead===reader){historyRead=null;if(page==="trends"&&activeKey===key)historyView()}}
}
// The controller samples each minute. Allow jitter, but break the line over a missed cycle.
function segments(points,field){
  const groups=[];
  let group;
  for(const point of points){
    if(!Number.isFinite(point[field])){group=null;continue}
    if(!group||point.time-group.at(-1).time>90){
      group=[];
      groups.push(group);
    }
    group.push(point);
  }
  return groups;
}
function draw(canvas,rows,fields,interactive=false){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(window.devicePixelRatio||1,3);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext("2d");
  ctx.scale(ratio,ratio);
  const end=Math.floor(Date.now()/1000),start=end-86400;
  const points=rows.filter(r=>Number.isFinite(r.time)&&r.time>=start&&r.time<=end+10);
  const vals=points.flatMap(r=>fields.map(k=>r[k])).filter(Number.isFinite);
  if(interactive)$("#chartTime").textContent="浏览器当地时间";
  const compact=w<480;
  ctx.font=(compact?10:12)+'px "Segoe UI",system-ui,sans-serif';
  ctx.fillStyle="#666A71";ctx.textBaseline="middle";
  if(!vals.length){
    ctx.textAlign="center";
    if(!interactive||$("#graphMessage").hidden)ctx.fillText("近 24 小时暂无有效读数",w/2,h/2);
    return;
  }
  const min=Math.min(...vals),max=Math.max(...vals);
  const step=[.5,1,2,5,10,20,25,50].find(n=>n*4>=max-min+.3)||50;
  const low=Math.floor((min-.08)/step)*step,high=Math.ceil((max+.08)/step)*step;
  const l=compact?31:42,right=w-(compact?15:22),top=10,base=h-26;
  const x=t=>l+(t-start)/86400*(right-l),y=v=>top+(high-v)/(high-low)*(base-top);
  for(let v=low;v<=high;v+=step){
    ctx.beginPath();ctx.strokeStyle="#E9E6E0";ctx.lineWidth=1;
    ctx.moveTo(l,y(v));ctx.lineTo(right,y(v));ctx.stroke();
    ctx.textAlign="right";ctx.fillText(String(v),l-7,y(v));
  }
  const ticks=compact?4:6;
  for(let i=0;i<=ticks;i++){
    const t=start+86400*i/ticks;
    ctx.textAlign=i===0?"left":i===ticks?"right":"center";
    ctx.fillText(shortClock(t),x(t),h-8);
  }
  const wash=ctx.createLinearGradient(0,top,0,base);
  wash.addColorStop(0,"rgba(91,123,154,.08)");wash.addColorStop(1,"rgba(91,123,154,0)");
  fields.forEach((field,i)=>{
    const color=i?"#777B82":"#5B7B9A";
    ctx.lineWidth=i?1.2:1.5;ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle=color;
    ctx.setLineDash(i?[6,6]:[]);
    for(const segment of segments(points,field)){
      const first=segment[0],last=segment.at(-1);
      ctx.beginPath();ctx.moveTo(x(first.time),y(first[field]));
      for(const point of segment.slice(1))ctx.lineTo(x(point.time),y(point[field]));
      if(segment.length===1){
        ctx.arc(x(first.time),y(first[field]),2,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
      }else{
        ctx.stroke();
        if(!i){
          ctx.lineTo(x(last.time),base);ctx.lineTo(x(first.time),base);ctx.closePath();
          ctx.fillStyle=wash;ctx.fill();
        }
      }
    }
    ctx.setLineDash([]);
  });
  if(!interactive)return;
  canvas.setAttribute("aria-label",state.rooms[activeKey].name+" 近24小时"+(series==="temp"?"室温和目标":"湿度")+"，左右方向键逐条查看");
  if(cursor==null)return;
  const near=points.reduce((a,b)=>Math.abs(b.time-cursor)<Math.abs(a.time-cursor)?b:a);
  if(Math.abs(near.time-cursor)>45)return;
  const px=x(near.time);
  ctx.beginPath();ctx.strokeStyle="#75879A";ctx.lineWidth=1;ctx.moveTo(px,top);ctx.lineTo(px,base);ctx.stroke();
  for(const k of fields)if(Number.isFinite(near[k])){
    ctx.beginPath();ctx.arc(px,y(near[k]),4,0,Math.PI*2);
    ctx.fillStyle=k==="target"?"#777B82":"#5B7B9A";ctx.fill();ctx.strokeStyle="#fff";ctx.stroke();
  }
  $("#chartTime").textContent=shortClock(near.time)+" · "+(series==="temp"?
    "室温 "+unit(near.temp,"°C")+" / 目标 "+unit(near.target,"°C"):"湿度 "+unit(near.rh,"%"));
}
function showSeries(kind){
  series=kind;cursor=null;
  $("#showTemp").setAttribute("aria-pressed",kind==="temp");
  $("#showRh").setAttribute("aria-pressed",kind==="rh");
  $("#legend").textContent=kind==="temp"?"实测室温 °C":"相对湿度 %";
  $("#goalLegend").hidden=kind!=="temp";paintTrend();
}
$("#trend").onpointermove=e=>{
  const w=e.currentTarget.clientWidth,l=w<480?31:42;
  cursor=Date.now()/1000-86400*(1-(e.offsetX-l)/(w-l-(w<480?15:22)));paintTrend();
};
$("#trend").onpointerleave=()=>{cursor=null;paintTrend()};
$("#trend").onkeydown=e=>{
  if(!trendRows.length||!["ArrowLeft","ArrowRight"].includes(e.key))return;
  e.preventDefault();
  const i=cursor==null?trendRows.length:trendRows.findIndex(r=>r.time>=cursor);
  cursor=trendRows[Math.max(0,Math.min(trendRows.length-1,i+(e.key==="ArrowLeft"?-1:1)))].time;
  paintTrend();
};
function historyView(){
  const key=activeKey;
  if(key!==trendKey||!state.rooms[key])return;
  $("#logTitle").textContent=state.rooms[key].name+" · 最近决策";
  $("#logNote").textContent="显示最近 90 条 · 导出近 24 小时 JSON · 浏览器当地时间";
  $("#download").disabled=!trendRows.length;
  $("#noLog").hidden=!!trendRows.length;
  $("#noLog").textContent=historyRead?"正在读取历史…":!$("#retryHistory").hidden?"历史读取失败":"最近 24 小时暂无记录";
  if(logRows===trendRows)return;
  logRows=trendRows;
  const labels=["时间","室温","目标","积分","输出","空调回报设温","实际风档","调温","调风"];
  const open=new Set([...$$("#timeline details[open]")].map(d=>d.dataset.id));
  const focused=focusNode()?.closest?.("#timeline details")?.dataset.id;
  const table=$("tbody"),timeline=$("#timeline");
  table.replaceChildren();timeline.replaceChildren();
  for(const r of logRows.slice(-90).reverse()){
    const tr=el("tr"),item=el("details"),label=el("summary");
    item.dataset.id=key+"-"+r.time;
    item.open=open.has(item.dataset.id);
    label.append(el("b",clock(r.time)),el("span",unit(r.temp,"°C")+" / 目标 "+unit(r.target,"°C")));
    item.append(label);
    [clock(r.time),value(r.temp),value(r.target),value(r.integral,2),value(r.output,2),
      value(r.setting),r.fan,details(r,"temperature"),details(r,"fan_mode")].forEach((v,i)=>{
      tr.append(el("td",v||"—"));
      if(i>=3)item.append(pair(labels[i],v));
    });
    table.append(tr);timeline.append(item);
    if(focused===item.dataset.id)label.focus({preventScroll:true});
  }
}
$("#download").onclick=()=>{
  const link=el("a");link.download="room-log.json";
  link.href=URL.createObjectURL(new Blob([JSON.stringify(logRows)],{type:"application/json"}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};

$("#retryHistory").onclick=()=>loadTrend(true);
$("#roomPick").onchange=e=>choose(e.target.value);
$("#settings").onclick=()=>edit(activeKey);
$("#toggle").onclick=()=>send("toggle",activeKey);
$("#showTemp").onclick=()=>showSeries("temp");
$("#showRh").onclick=()=>showSeries("rh");
$("#refresh").onclick=$("#retry").onclick=()=>{
  refresh();
  if(state&&activeKey&&!historyRead&&(page==="trends"||page==="overview"))loadTrend(true);
};
function foreground(){if(!document.hidden)refresh()}
function route(focus=true){
  const [next,key]=routeLocation.hash.slice(1).split("/");
  page=["room","trends","more"].includes(next)?next:"overview";
  if(page==="room"&&/^r(?:[1-9]|1[0-2])$/.test(key))activeKey=key;
  $("#diagnostics").open=false;
  for(const link of $$(".nav a")){
    if(link.hash==="#"+(page==="room"?"overview":page))link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
  if(state)render();
  if(focus){
    if(native)$("#title").scrollIntoView({block:"nearest"});else window.scrollTo(0,0);
    $("#title").focus({preventScroll:true});
  }
}
// Restrict gestures to a single horizontal stroke inside the room switcher.
let touch;
function stepRoom(delta){
  if(page!=="room"||busy||$("#edit").open||!state)return;
  const keys=Object.keys(state.rooms),key=keys[keys.indexOf(activeKey)+delta];
  if(!key)return;
  const focused=focusNode();
  choose(key);
  routeHistory.replaceState(null,"","#room/"+key);
  if(focused?.disabled&&[ $("#prev"),$("#next") ].includes(focused))
    $(delta>0?"#prev":"#next").focus({preventScroll:true});
}
$("#prev").onclick=()=>stepRoom(-1);
$("#next").onclick=()=>stepRoom(1);
const card=$("#switchCard");
card.addEventListener("keydown",e=>{
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();stepRoom(e.key==="ArrowRight"?1:-1)}
});
card.addEventListener("touchstart",e=>{
  const t=e.touches[0];
  touch=e.touches.length===1&&t.clientX>24&&t.clientX<window.innerWidth-24&&
    !e.target.closest("button")&&!$("#edit").open?{x:t.clientX,y:t.clientY,id:t.identifier,key:activeKey}:null;
},{passive:true});
card.addEventListener("touchmove",e=>{
  if(!touch)return;
  const p=e.touches[0];
  if(e.touches.length!==1||p.identifier!==touch.id||
    (Math.abs(p.clientY-touch.y)>12&&Math.abs(p.clientY-touch.y)>=Math.abs(p.clientX-touch.x)))touch=null;
},{passive:true});
card.addEventListener("touchcancel",()=>{touch=null});
card.addEventListener("touchend",e=>{
  const start=touch;touch=null;
  if(!start||start.key!==activeKey||e.touches.length||e.changedTouches.length!==1)return;
  const p=e.changedTouches[0],dx=p.clientX-start.x,dy=p.clientY-start.y;
  if(p.identifier===start.id&&Math.abs(dx)>=48&&Math.abs(dx)>1.8*Math.abs(dy))stepRoom(dx<0?1:-1);
},{passive:true});
listener(document,"visibilitychange",foreground);
listener(window,"pageshow",foreground);
listener(window,"online",foreground);
if(native){
  for(const link of $$(".nav a"))link.onclick=e=>{e.preventDefault();routeLocation.hash=link.hash;};
  routeLocation.onChange=()=>route();
}else listener(window,"hashchange",()=>route());
listener(window,"resize",()=>paintTrend());
const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(paintTrend):null;
observer?.observe($("#trend"));
route(false);refresh();
const poll=setInterval(()=>{if(!document.hidden)refresh()},POLL);
return {destroy(){
  teardown.abort();writing?.abort();observer?.disconnect();clearInterval(poll);cancelRead();clearTrend();visuals?.destroy();
  if(native)routeLocation.onChange=null;
}};
}
if(typeof document.getElementById==="function"&&document.getElementById("room-environment-app"))mountRoomEnvironment();
