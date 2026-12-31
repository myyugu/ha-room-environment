"use strict";
// Sum only retained records. A missing room/day is unknown, not zero.
// Record coverage is not a claim of uninterrupted sampling.
function durationCoverage(snapshot,field,dates,keys=Object.keys(snapshot.rooms||{})){
  let known=0,sum=0;const covered=new Set();
  for(const key of keys)for(const date of dates){
    const seconds=date?snapshot[field]?.[key]?.[date]:null;
    if(!Number.isInteger(seconds)||seconds<0)continue;
    sum+=seconds;known++;covered.add(key);
  }
  return {seconds:known?sum:null,rooms:covered.size,roomTotal:keys.length,
    known,expected:keys.length*dates.length};
}
function mountRoomEnvironment({root=document, transport=fetch, routeLocation=location, routeHistory=history,
  native=false, visuals, teardown=new AbortController()}={}){
const $=s=>root.querySelector(s), $$=s=>root.querySelectorAll(s);
const T=typeof roomLocale==="function"?roomLocale(root):v=>v;
const english=T("全屋")==="Home";
const reason=v=>typeof v==="string"?v.split(" · ").map(x=>
  x.startsWith("已请求 ")?T("已请求 ")+x.slice(4):T(x)).join(" · "):v;
const focusNode=()=>root.activeElement;
const listener=(target,event,fn,options={})=>target?.addEventListener(event,fn,{...options,signal:teardown.signal});

const form=$("#form"),field=k=>form.elements.namedItem(k);
let page="overview",state,editing,editRev,busy=false,activeKey,offline=false,uncertain=false;
const value=(v,n=1)=>Number.isFinite(v)?v.toFixed(n):"—";
const unit=(v,u)=>Number.isFinite(v)?u==="°C"?value(shown(v))+scale():value(v)+u:"—";
function clock(t,withDate=false){
  if(!Number.isFinite(t)||t<=0)return "—";
  const date=new Date(t*1000);
  try{
    const opt={timeZone:state?.time_zone||"UTC",hour12:false};
    const label=date.toLocaleTimeString("zh-CN",opt);
    return withDate?date.toLocaleDateString("zh-CN",opt)+" "+label+" · "+T("按 HA 时间"):label;
  }catch{return date.toISOString().slice(withDate?0:11,19).replace("T"," ")+" UTC"}
}
const shortClock=t=>clock(t).slice(0,5);
const names={heat:T("制热"),cool:T("制冷"),off:T("关机"),dry:T("除湿"),fan_only:T("送风"),auto:T("自动"),heat_cool:T("冷暖")};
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
let reading,writing,epoch=0,retryTimer,incompatible=false;
const mismatch=T("版本不匹配，已禁用写入。请核对应用与卡片版本并刷新。");
async function request(path,msg,controller=new AbortController()){
  const options=msg?{method:"POST",headers:{"Content-Type":"application/json","X-Room-UI":"2.0.2"},
    body:JSON.stringify(msg)}:{cache:"no-store"};
  const timer=setTimeout(()=>controller.abort(),TIMEOUT);
  try{
    const res=await transport("./"+path,{...options,signal:controller.signal});
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw Error(T(data.error)||T("请求失败，请检查应用"));
    if(controller.signal.aborted)throw Error(T("连接超时"));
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
  incompatible=data?.version!=="2.0.2"||data?.schema!==2||typeof data?.defaults?.observe!=="boolean"||typeof data?.defaults?.power_coast!=="boolean"||typeof data?.defaults?.power_coast_verified!=="boolean"||!Array.isArray(data?.defaults?.plan);
  if(incompatible)throw Error(mismatch);
  if(!data?.rooms||!data.rows||!Array.isArray(data.devices)||!Number.isInteger(data.rev))
    throw Error(T("应用返回的状态不完整"));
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
  if(!state)$("#firstTitle").textContent=T("正在读取房间状态");
  try{
    const data=await request("status",null,controller);
    if(generation!==epoch||reading!==controller)return;
    applyStatus(data);
  }catch{
    if(generation!==epoch||reading!==controller)return;
    offline=true;
    if(state)render();
    else{
      $("#connection").textContent=T("连接中断");
      $("#firstTitle").textContent=T("暂时无法连接应用");
      $("#firstInfo").textContent=incompatible?mismatch:T("尚未收到房间数据，将自动重试。");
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
  if(incompatible||busy||!state||teardown.signal.aborted||(unsafeControls()&&action!=="pause"))return;
  const inEdit=$("#edit").open,goToRoom=action==="save"&&!state.rooms[key];
  busy=true;const controller=new AbortController();writing=controller;cancelRead();
  $("#refresh").removeAttribute("aria-busy");
  notice("#writeError","");notice("#error","");
  updateButtons();
  try{
    const data=await request("configure",{action,key,config,rev:inEdit?editRev:state.rev},controller);
    if(teardown.signal.aborted)return;
    if(inEdit)$("#edit").close();
    if(action==="import")$("#title").focus({preventScroll:true});
    if(action==="save"){activeKey=key;clearTrend()}
    if(action==="delete"||action==="import"){
      page="overview";routeLocation.hash="overview";clearTrend();
    }
    applyStatus(data);
    if(goToRoom)routeLocation.hash="room/"+key;
  }catch(e){
    if(teardown.signal.aborted)return;
    uncertain=true;
    const message=(e.name==="AbortError"?T("请求超时"):e.message)+T("。未自动重发，正在重新读取状态，请核对后再操作。");
    notice($("#edit").open?"#error":"#writeError",message);
  }finally{
    busy=false;writing=null;
    if(!teardown.signal.aborted){updateButtons();retryTimer=setTimeout(refresh,uncertain?0:1200);}
  }
}
function overview(data,stale){
  const rooms=Object.entries(data.rooms);
  if(data.paused)return T("全屋已暂停");
  if(data.error||stale)return T("连接待核对");
  if(!rooms.length)return T("等待绑定房间");
  const states=rooms.filter(([,c])=>c.enabled).map(([key])=>data.rows[key]?.status);
  if(!states.length)return T("所有房间已暂停");
  const count=key=>states.filter(s=>s===key).length;
  const parts=[];
  for(const [key,label] of [["observe",T("观察中")],["paused",T("已暂停")],["active",T("自动控制")],["standby",T("待机")],["issue",T("需核对")]]){
    if(count(key))parts.push(english?label+" "+count(key):count(key)+T(" 间")+label);
  }
  if(states.some(s=>!s))parts.push(T("等待采样"));
  return parts.join(" · ");
}
function duration(seconds){
  if(seconds==null)return "—";
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(v=>String(v).padStart(2,"0")).join(":");
}
function sensorNote(d){
  if(!d)return "";
  if(d.issue)return T(d.issue);
  return T("HA 上报 ")+clock(Date.parse(d.reported)/1000);
}


const roomNodes=new Map();
const fresh=t=>Number.isFinite(t)&&t>0&&Date.now()/1000-t<=180&&Date.now()/1000-t>=-10;
const stale=()=>!state||offline||!!state.error||!fresh(state.last);
function dayOf(day,offset){
  const date=Date.parse(day+"T00:00:00Z");
  return Number.isFinite(date)?new Date(date+offset*86400000).toISOString().slice(0,10):null;
}
function ecoSeconds(key,field="eco_strategy_days"){
  const days=state[field]?.[key];
  return state.today&&days?days[state.today]??null:null;
}
function compact(seconds){
  if(seconds==null)return "—";
  if(seconds>0&&seconds<60)return seconds+T(" 秒");
  return Math.floor(seconds/3600)+T(" 小时 ")+Math.floor(seconds%3600/60)+T(" 分");
}
function coverageText(info,weekly=false){
  const coverage=T("有记录房间 ")+info.rooms+" / "+info.roomTotal+
    (weekly?" · "+T("有记录房间日 ")+info.known+" / "+info.expected:"");
  if(!info.known)return coverage+" · "+T("暂无可用记录");
  return coverage+(info.known<info.expected?" · "+T("部分缺测 · 已知累计下限"):"");
}
function total(day,field="eco_strategy_days"){
  return durationCoverage(state,field,[day]).seconds;
}
function metric(id,v,suffix){
  $(id).replaceChildren(el("span",v),el("em",suffix));
}
function averages(keys,field,id,suffix){
  const vals=keys.map(k=>state.rows[k]).filter(r=>r&&!stale()&&fresh(r.time)&&
    Number.isFinite(r[field])&&!r.sensors?.[field]?.issue).map(r=>r[field]);
  const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
  metric("#"+id+"Avg",vals.length?value(field==="temp"?shown(avg):avg):"—",field==="temp"?scale():suffix);
  $("#"+id+"Count").textContent=vals.length+" / "+keys.length+T(" 间数据有效");
}
function unsafeControls(){return incompatible||offline||uncertain||!!state?.error||!!(state?.last&&!fresh(state.last));}
function updateButtons(){
  const blocked=busy||unsafeControls()||!state;
  importButtons(blocked);
  $("#pause").disabled=incompatible||busy||!state||(blocked&&state.paused);
  $("#add").disabled=$("#begin").disabled=blocked||!state.devices.length||Object.keys(state.rooms).length>=12;
  for(const b of $$("#toggle,#settings,#save,#remove,.roomAction"))b.disabled=blocked;
  $("#refresh").disabled=busy;
  const row=state?.rows?.[activeKey];
  const valid=row?.regulating&&fresh(row.time)&&state.last===row.time;
  $("#activate").disabled=blocked||state.paused||!valid||row.status!=="observe"||row.preview==null||
    (row.expires!=null&&Date.now()/1000>=row.expires);
  $("#override").disabled=blocked||!valid||!["heat","cool"].includes(row.mode);
}
function statusFor(c,r){
  if(state.paused||!c.enabled||r.status==="paused")return [T("已暂停"),"neutral"];
  if(stale()||!fresh(r.time))return [r.time?T("读数待核对"):T("等待采样"),"warn"];
  if(r.status==="standby")return [T("待机"),"neutral"];
  if(r.status==="issue")return [T("需核对"),"warn"];
  if(c.observe)return [T("观察中"),"neutral"];
  if(r.humidity_warning)return [T("湿度异常"),"warn"];
  if(!Number.isFinite(r.temp)||!Number.isFinite(r.target))return [T("待核对"),"warn"];
  const diff=r.temp-r.target;
  if(Math.abs(diff)<=.50001)return [T("达标"),"ok"];
  return [(diff>0?T("偏暖 "):T("偏冷 "))+value(Math.abs(diff)*(scale()==="°F"?1.8:1))+"°","warn"];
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
  const cells=[T("实测室温"),T("湿度"),T("生效目标"),T("空调回报设温")].map(label=>{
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
  n.summary.textContent=T("目标 ")+values[2]+T(" · 设温 ")+values[3];
  n.select.setAttribute("aria-label",c.name+T("，实测室温 ")+values[0]+T("，湿度 ")+values[1]+T("，生效目标 ")+values[2]+T("，空调回报设温 ")+values[3]+"，"+n.flag.textContent+T("，查看房间详情"));
}
function pair(label,v){
  const line=el("div",null,"pair");line.append(el("span",label),el("b",v||"—"));return line;
}
function control(){
  const c=state.rooms[activeKey],r=state.rows[activeKey]||{};
  const inactive=state.paused||!c.enabled||held(activeKey);
  if($("#roomTitle").textContent!==c.name)$("#roomTitle").textContent=c.name;
  statusBadge($("#roomFlag"),c,r);
  const keys=Object.keys(state.rooms),index=keys.indexOf(activeKey);
  $("#prev").disabled=index<=0;$("#next").disabled=index===keys.length-1;
  const dots=$("#roomDots"), signature=JSON.stringify(keys.map(k=>[k,state.rooms[k].name]));
  if(dots.dataset.signature!==signature){
    dots.dataset.signature=signature;
    dots.replaceChildren(...keys.map(k=>{
      const button=el("button");button.type="button";button.dataset.key=k;
      button.setAttribute("aria-label",T("切换至")+state.rooms[k].name);
      button.onclick=()=>{if(!busy&&!$("#edit").open&&state?.rooms[k]){choose(k);routeHistory.replaceState(null,"","#room/"+k)}};
      return button;
    }));
  }
  for(const dot of dots.children)dot.setAttribute("aria-pressed", String(dot.dataset.key===activeKey));
  const position=english?"Room "+(index+1)+" of "+keys.length:T("第 ")+(index+1)+T(" 间 / 共 ")+keys.length+T(" 间");
  if($("#position").textContent!==position)$("#position").textContent=position;
  $("#sampleAt").textContent=T("采样 ")+clock(r.time);
  const metrics=[["temp",T("实测室温"),unit(r.temp,"°C")],["rooms",T("生效目标"),unit(r.target,"°C")],
    ["gear",T("空调回报设温"),unit(r.setting,"°C")],["drop",T("相对湿度"),unit(r.rh,"%")],
    ["leaf",T("今日节能策略运行时长"),duration(ecoSeconds(activeKey))],
    ["leaf",T("今日 HA 回读验证设温时长"),duration(ecoSeconds(activeKey,"eco_days"))]];
  $("#current").replaceChildren(...metrics.map(([kind,label,v])=>{
    const box=el("div"),name=el("span",label);name.prepend(icon(kind));box.append(name,el("b",v));return box;
  }));
  $("#equipment").replaceChildren(pair(T("空调回报设温"),unit(r.setting,"°C")),pair(T("机内温度"),unit(r.internal,"°C")),
    pair(T("空调模式"),names[r.mode]||T("未知")),pair(T("目标风档"),r.fan_target),pair(T("空调回报风档"),r.fan),pair(T("调温"),inactive?T("已暂停"):reason(r.reason)||T("等待采样")),
    pair(T("调风"),inactive?T("已暂停"):reason(r.fan_reason)||T("等待采样")),
    pair(T("温度请求保护"),r.temperature_isolated!=null?unit(r.temperature_isolated,"°C")+" · "+T("温度请求暂缓或隔离"):(T(({requested:"等待回读",ha_echo:"HA 回显匹配，设备未核实",ha_stable:"HA 后续报告稳定，设备未核实",ha_observed_not_device_confirmed:"HA 后续报告稳定，设备未核实",unverified:"回读不明，暂缓重试",backoff:"待重试",isolated:"请求值已隔离"})[r.temperature_guard?.pending?.unknown?"unverified":r.temperature_guard?.pending?.phase||r.temperature_guard?.last?.phase]||"—"))),
    pair(T("风档回读"),T(r.fan_target!=null?(r.fan_feedback_issue?"风档反馈不一致":"HA回读匹配（非实机确认）"):(({idle:"未请求",pending:"等待回读",matched:"HA回读匹配（非实机确认）",mismatch:"风档反馈不一致",write_error:"风档请求失败",suspended:"风档安全状态异常 · 请核对"})[r.fan_guard?.phase]||"未知"))));
  const hold=held(activeKey),override=state.overrides?.[activeKey];
  $("#toggle").replaceChildren(icon(c.enabled&&!hold?"pause":"play"),hold?T("结束定时暂停"):c.enabled?T("暂停房间"):T("启用房间"));
  $("#trial").hidden=!c.observe||inactive;
  $("#advice").textContent=T("仅观察 · 建议设温 ")+unit(r.preview,"°C")+
    (r.fan_level?" · "+labels[r.fan_level]:"")+T(" · 未发送");
  $("#temporary").hidden=inactive;
  const draft=$("#temporary").dataset;
  if(draft.room!==activeKey||inactive||(r.mode&&(draft.mode!==r.mode||draft.unit!==scale()))){
    draft.mode=r.mode||"";draft.unit=scale();
    $("#temporary").dataset.room=activeKey;$("#temporary").open=false;
    $("#manualTarget").value="";$("#until").value="30";$("#manualTime").hidden=$("#absoluteTime").hidden=true;
  }
  for(const label of $$("#temporary .degrees"))label.textContent=scale();
  $("#manualTarget").placeholder=Number.isFinite(r.target)?value(shown(r.target)):"—";
  $("#clearOverride").hidden=!(override?.until>state.last);
  $("#temporaryInfo").textContent=override?.until>state.last?T("临时目标 ")+names[override.mode]+" "+unit(override.value,"°C")+" · "+clock(override.until,true):
    T("目标调整仅适用于当前模式，节电策略继续生效。");
  if(hold)$("#sampleAt").textContent=T("暂停至 ")+clock(state.holds[activeKey],true);
  const signal=(T(r.signal)||T("未知"))+(r.inactive_min==null?"":" · "+r.inactive_min+T(" 分钟"));

  const saving=r.eco_verified&&!inactive&&!stale()&&fresh(r.time)?T("HA 回读验证"):r.eco?T("已放宽目标"):r.protected?T("夜间保护"):"";
  $("#diagnosticRows").replaceChildren(
    pair(T("本房采样"),clock(r.time)),pair(T("独立温度计"),sensorNote(r.sensors?.temp)),
    pair(T("相对湿度"),unit(r.rh,"%")+" · "+sensorNote(r.sensors?.rh)+(r.humidity_degraded?" · "+T("湿度补偿暂不可用，仅按温度调节"):"")),
    pair(T("室外温度"),unit(r.outdoor,"°C")+" · "+sensorNote(r.sensors?.outdoor)),
    pair(T("湿度参考"),c.humidity+T("% · 仅监测")),pair(T("时段"),r.night==null?"—":r.night?T("夜间"):T("日间")),
    pair(T("人在信号"),signal),pair(T("节电系数"),String(r.eco_factor??c.eco)+(saving?" · "+saving:"")),
    pair(T("控制用室温"),unit(r.control_temp,"°C")+" · "+T(r.temp_quality||"未知")),
    pair(T("机内偏差校准"),value(r.ac_bias,2)+"°C"+(r.internal_degraded?" · "+T("机内温度暂不可用，保留校准值"):"")),
    pair(T("节电舒适设温参考"),unit(r.comfort_reference,"°C")),
    pair(T("舒适恢复"),T(({normal:"正常调温",coast_to_comfort:"暂缓增强需求",recovery_interval:"等待恢复间隔",bounded_recovery:"分步恢复",recovery_hold:"恢复观察"})[r.recovery?.reason]||"未启用")),
    pair(T("积分 / 输出"),value(r.integral,2)+" / "+value(r.output,2)));
}
function statistics(){
  const days=Array.from({length:7},(_,i)=>dayOf(state.today,i-6));
  const single=page==="trends"||page==="room";
  const keys=single?[activeKey]:Object.keys(state.rooms);
  const daily=field=>days.map(day=>durationCoverage(state,field,[day],keys).seconds);
  const vals=daily("eco_strategy_days"),known=vals.filter(Number.isFinite);
  const verified=daily("eco_days"),verifiedKnown=verified.filter(Number.isFinite);
  $("#verifiedWeekTotal").textContent=verifiedKnown.length?compact(verifiedKnown.reduce((a,b)=>a+b,0)):"—";
  const peak=Math.max(1,...known);
  $("#weekTotal").textContent=known.length?compact(known.reduce((a,b)=>a+b,0)):"—";
  $("#weekInfo").textContent=coverageText(durationCoverage(state,"eco_strategy_days",days,keys),true);
  $("#verifiedWeekInfo").textContent=coverageText(durationCoverage(state,"eco_days",days,keys),true);
  $("#energy small:last-child").textContent=T("各房间时长相加；缺测和旧策略历史未知。房间日覆盖仅表示存在日记录，不保证全天采样。HA 回读验证是相对舒适设温参考，不是设备确认或实测省电量。");
  const bars=days.map((day,i)=>{
    const bar=el("div",null,"bar"),s=vals[i],label=day?day.slice(5).replace("-","/"):"—";
    const fill=el("i");fill.style.height=(s==null?0:100*s/peak)+"%";
    const track=el("div");track.append(fill);
    bar.title=label+" · "+T("节能策略运行时长")+" "+duration(s)+" · "+coverageText(durationCoverage(state,"eco_strategy_days",[day],keys))+" · "+T("HA 回读验证设温时长")+" "+duration(verified[i])+" · "+coverageText(durationCoverage(state,"eco_days",[day],keys));
    bar.append(el("span",s==null?"—":Math.floor(s/3600)+":"+String(Math.floor(s%3600/60)).padStart(2,"0")),
      track,el("span",day&&i===6?T("今天"):label));
    return bar;
  });
  $("#bars").replaceChildren(...bars);
  $("#verifiedDays").replaceChildren(...days.map((day,i)=>{const item=el("span",(day?day.slice(5).replace("-","/"):"—")+" · "+compact(verified[i]));item.title=coverageText(durationCoverage(state,"eco_days",[day],keys));return item;}));
  const sampleKey=single?activeKey:activeKey||Object.keys(state.rooms)[0];
  visuals?.bars(days,vals,state.rooms[sampleKey]?.temp);
}
function summary(keys,old){
  const counts={observe:0,active:0,standby:0,paused:0,issue:0};
  for(const k of keys){
    const row=state.rows[k];
    const status=state.paused||!state.rooms[k].enabled||held(k)?"paused":
      old||!fresh(row?.time)||!["active","standby","observe"].includes(row?.status)?"issue":row.status;
    counts[status]++;
  }
  const warn=old||counts.issue;
  $("#statusFlag").textContent=state.paused?T("全屋已暂停"):warn?T("需核对"):counts.active?T("运行中"):counts.observe?T("观察中"):T("待机");
  const kind=warn?"warn":state.paused?"neutral":"ok";
  const flag=$("#statusFlag");
  // Preserve accessibility-only presentation when a HACS badge replaces the
  // fallback visually; updating status is not a reason to add a second badge.
  for(const cls of ["ok","warn","neutral"])flag.classList.toggle(cls,cls===kind);
  visuals?.status($("#statusFlag").textContent,kind);
  const valid=keys.filter(k=>!old&&fresh(state.rows[k]?.time)&&Number.isFinite(state.rows[k].temp)&&Number.isFinite(state.rows[k].rh)).length;
  const roomCount=n=>english?String(n):n+T(" 间");
  $("#statusRows").replaceChildren(pair(T("自动调控"),roomCount(counts.active)),...(counts.observe?[pair(T("观察中"),roomCount(counts.observe))]:[]),pair(T("设备待机"),roomCount(counts.standby)),
    pair(T("已暂停"),roomCount(counts.paused)),pair(T("需核对或待采样"),roomCount(counts.issue)),
    pair(T("温湿度均有效"),valid+" / "+roomCount(keys.length)));
  $("#statusNote").textContent=state.last?T("采集批次 ")+clock(state.last):T("等待采样");
  $("#globalState").textContent=state.paused?T("全屋已暂停"):T("按房间配置调控");
  $("#serviceInfo").replaceChildren(pair(T("应用版本"),state.version||"—"),pair(T("HA 日期"),state.today),pair(T("采集批次"),clock(state.last)),
    pair(T("温度单位"),scale()),pair(T("调风检查"),T("每分钟")),pair(T("日志保留"),T("14 天")));
}
// Discovery is read-only and never repeated by polling at the same configuration revision.
let scanRead,scanRev=null,selection=[],scanOpen=false;
function selectedImports(){
  return selection.filter(x=>x.box.checked&&x.box.dataset.locked!=="1").map(x=>x.pick);
}
function importButtons(blocked){
  const n=selectedImports().length,left=12-Object.keys(state?.rooms||{}).length;
  $("#showScan").hidden=!state||left===12||left===0;
  $("#showScan").disabled=blocked;
  $("#rescan").disabled=blocked||!!scanRead;
  for(const node of $$("#matches input,#matches select"))node.disabled=busy||node.dataset.locked==="1";
  const save=$("#importRooms");
  save.hidden=!selection.length;
  save.disabled=blocked||!!scanRead||!n||n>left||scanRev!==state?.rev;
  save.textContent=T("一键导入")+" ("+n+")";
  $("#scanLimit").hidden=n<=left&&selection.length<=left;
  $("#scanLimit").textContent=T("剩余房间名额")+" "+left;
}
function displayScan(data){
  const byId=new Map(state.devices.map(d=>[d.id,d]));
  const label=id=>byId.get(id)?.name||id;
  const list=$("#matches");
  const max=12-Object.keys(state.rooms).length;
  let ready=0;
  for(const g of data.rooms){
    const tile=el("article",null,"match"),head=el("label",null,"matchHead");
    const box=el("input"),status=el("small");
    box.type="checkbox";
    head.append(box,el("b",g.name),status);tile.append(head);
    const pick={area:g.area,name:g.name,ac:"",temp:"",rh:"",occupancy:g.occupancy};
    const controls={};
    const sync=()=>{
      const ok=!!(pick.ac&&pick.temp);
      const wasLocked=box.dataset.locked==="1";
      box.dataset.locked=ok?"0":"1";
      if(!ok)box.checked=false;
      else if(wasLocked)box.checked=selectedImports().length<max;
      status.textContent=!g.temp.length?T("缺少独立温度计"):ok?T("可导入"):T("请选择设备");
      updateButtons();
    };
    for(const [key,title] of [["ac",T("空调")],["temp",T("独立温度计")],["rh",T("湿度计")]]){
      const ids=g[key];
      if(!ids.length)continue;
      const row=el("label",null,"matchDevice");
      row.append(el("small",title));
      if(ids.length===1&&key!=="ac"){
        pick[key]=ids[0];
        const text=el("span",label(ids[0]));text.title=ids[0];
        row.append(text);
      }else{
        const input=controls[key]=el("select");
        input.dataset.role=key;
        input.add(new Option(key==="rh"?T("未绑定"):T("请选择"),""));
        for(const id of ids)input.add(new Option(label(id)+" · "+id,id));
        input.onchange=()=>{
          pick[key]=input.value;
          if(key==="temp"&&controls.rh)
            pick.rh=controls.rh.value=g.humidity_by_temp[input.value]||"";
          sync();
        };
        row.append(input);
      }
      tile.append(row);
    }
    if(controls.rh)pick.rh=controls.rh.value=g.humidity_by_temp[pick.temp]||"";
    if(g.occupancy.length){
      const line=el("div",null,"matchDevice");
      line.append(el("small",T("人在传感器")),el("span",g.occupancy.map(label).join("、")));
      tile.append(line);
    }
    const ok=!!(pick.ac&&pick.temp);
    if(g.overflow)tile.append(el("small",T("人在信号超过 16 个，请导入后手动选择。")));
    box.dataset.locked=ok?"0":"1";box.checked=ok&&ready++<max;
    status.textContent=!g.temp.length?T("缺少独立温度计"):ok?T("可导入"):T("请选择设备");
    box.onchange=updateButtons;
    selection.push({box,pick});list.append(tile);
  }
  $("#scanStatus").textContent=(data.rooms.length?
    (english?"Areas with unbound ACs · "+data.rooms.length:"发现 "+data.rooms.length+" 个含未绑定空调的区域"):T("未发现可导入的区域。请检查 HA 区域分配，或手动绑定。"))+
    (data.unassigned?" · "+T("未分配区域的空调")+" "+data.unassigned:"");
}
function resetScan(){
  scanRead?.abort();scanRead=null;scanRev=null;selection=[];
  $("#matches").replaceChildren();$("#scanStatus").textContent="";
}
async function scanRooms(){
  if(!state||busy||unsafeControls()||scanRead||teardown.signal.aborted)return;
  resetScan();
  scanRev=state.rev;
  const reader=scanRead=new AbortController();
  $("#scanStatus").textContent=T("正在读取 HA 区域和设备…");updateButtons();
  try{
    const data=await request("discover",null,reader);
    if(scanRead!==reader)return;
    if(data.rev!==scanRev||!Array.isArray(data.rooms))throw Error();
    displayScan(data);
  }catch{
    if(scanRead===reader){
      selection=[];$("#matches").replaceChildren();
      $("#scanStatus").textContent=T("区域查询不完整，请重新扫描");
    }
  }finally{
    if(scanRead===reader){scanRead=null;updateButtons()}
  }
}
function discoveryView(keys){
  if(scanRev!==null&&scanRev!==state.rev){resetScan();scanOpen=false}
  const initial=!keys.length&&page!=="more";
  const visible=initial||(scanOpen&&page==="more");
  $("#discovery").hidden=!visible;
  if(visible&&scanRev===null&&state.last&&!unsafeControls()){
    // Status already lists all climate entities. Do not query the registry
    // for empty installations, but allow a later inventory to trigger discovery.
    if(state.devices.some(d=>d.domain==="climate"))scanRooms();
    else $("#scanStatus").textContent=T("未发现可导入的区域。请检查 HA 区域分配，或手动绑定。");
  }
}
$("#showScan").onclick=()=>{
  scanOpen=!scanOpen;
  discoveryView(Object.keys(state.rooms));
  if(scanOpen)$("#discovery").scrollIntoView({block:"start"});
};
$("#rescan").onclick=scanRooms;
$("#importRooms").onclick=()=>{
  if($("#importRooms").disabled||scanRev!==state.rev)return;
  send("import","",selectedImports());
};

function render(){
  const keys=Object.keys(state.rooms),old=stale();
  $("#first").hidden=true;
  const devices=state.devices||[];
  $("#precheck").textContent=T("空调 ")+devices.filter(d=>d.domain==="climate").length+T(" · 温度计 ")+
    devices.filter(d=>d.unit==="°C").length+T(" · 湿度计 ")+devices.filter(d=>d.unit==="%").length+" · "+scale();
  const changes={migration:T("升级 · 全屋暂停并观察"),import:T("从 HA 导入房间"),activate:T("启用自动控制"),toggle:T("切换启用状态"),pause:T("全屋暂停"),resume:T("恢复全屋"),save:T("保存设置"),delete:T("删除房间"),
    end_hold:T("结束定时暂停"),hold:T("定时暂停"),override:T("临时目标"),clear_override:T("取消临时目标")};
  $("#changes").replaceChildren(...(state.changes||[]).map(([ts,rev,a,k])=>
    pair("#"+rev+" · "+clock(ts),(k||"")+" "+(changes[a]||a))));
  $("#refresh").hidden=false;
  if(series==="temp")$("#legend").textContent=T("实测室温 ")+scale();
  if(page==="room"&&!state.rooms[activeKey])page="overview";
  $("#overview").dataset.page=page;
  $("#title").textContent=({overview:T("全屋环境"),trends:T("趋势与诊断"),room:T("房间详情"),more:T("更多")})[page];
  $("#more").hidden=page!=="more";
  $("#empty").hidden=!!keys.length||page==="more";$("#dashboard").hidden=!keys.length||page==="more";
  discoveryView(keys);
  $("#globalNotice").hidden=!state.paused;
  summary(keys,old);
  $("#connection").textContent=offline?T("连接中断"):state.error?T("HA 待核对"):old?T("采样待核对"):T("HA 已连接");
  $("#connection").classList.toggle("online",!old);
  $("#date").textContent=dayOf(state.today,0)?state.today.replace(/-/g," / "):T("HA 日期未知");
  $("#stamp").textContent=state.last?T("更新于 ")+clock(state.last):T("等待首次采样");
  notice("#alert",incompatible?mismatch:offline?(state.last?T("应用连接中断，以下为上次读数。"):T("连接中断，尚无采样。")):
    T(state.error)||(old&&state.last?T("采样超过 3 分钟或时间异常，以下为上次读数。"):""));
  $("#running").textContent=overview(state,old);
  const enabled=keys.filter(k=>state.rooms[k].enabled&&!state.rooms[k].observe).length;
  metric("#counts",enabled," / "+keys.length);
  averages(keys,"temp","temp","°C");averages(keys,"rh","rh","%");
  const seconds=total(state.today);
  metric("#todayEco",duration(seconds),"");
  $("#todayEco").title=duration(seconds);
  $("#todayVerified").textContent=duration(total(state.today,"eco_days"));
  $("#todayCoverage").textContent=coverageText(durationCoverage(state,"eco_strategy_days",[state.today]));
  $("#todayVerifiedCoverage").textContent=coverageText(durationCoverage(state,"eco_days",[state.today]));
  notice("#inflight",(state.inflight||[]).map(f=>
    (state.rooms[f.room]?.name||T("房间"))+" · "+(f.kind==="fan_mode"?T("调风"):T("调温"))+" "+(f.kind==="fan_mode"?f.value:unit(f.value,"°C"))+
    T(" 请求已发出，等待 HA 响应。暂停后该指令仍可能生效。")).join(" "));
  $("#pause").classList.toggle("resume",state.paused);
  $("#pauseText").textContent=state.paused?T("恢复全屋"):T("全部暂停");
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

// Native display units. Wire format, PI parameters and JSON logs stay in °C.
const scale=()=>state?.unit==="°F"?"°F":"°C";
const shown=(v,u=scale())=>Number.isFinite(v)&&u==="°F"?Math.round((v*1.8+32)*1e5)/1e5:v;
const canonical=(v,u)=>u==="°F"?Math.round((v-32)/1.8*1e5)/1e5:v;
const held=k=>state?.holds?.[k]>(state.last||Date.now()/1000);
const labels={low:T("低风"),medium:T("中风"),high:T("高风")};
let editingUnit="°C",areaRead,wizard=false;
function setupPage(step){
  $("#binding").hidden=step===2;
  $("#preferences").hidden=step===1;
  $("#nextSetup").hidden=step!==1;
  $("#backSetup").hidden=step!==2;
  $("#save").hidden=step===1;
  $("#edit").scrollTop=0;
}
$("#nextSetup").onclick=()=>{
  for(const k of ["name","ac","temp"])if(!field(k).reportValidity())return;
  setupPage(2);
  field("rh").focus({preventScroll:true});
};
$("#backSetup").onclick=()=>{setupPage(1);field("name").focus({preventScroll:true})};
form.addEventListener("invalid",e=>{
  if(wizard)setupPage($("#binding").contains(e.target)?1:2);
  const section=e.target.closest("details");
  if(section)section.open=true;
},true);
function tempField(f,v,high=30){
  f.min=shown(16,editingUnit);f.max=shown(high,editingUnit);
  f.step="any";f.value=shown(v,editingUnit);
}
function planEntry(p){
  const line=el("fieldset"),days=el("div",null,"days"),grid=el("div",null,"fields");
  for(const [i,d] of [T("一"),T("二"),T("三"),T("四"),T("五"),T("六"),T("日")].entries()){
    const b=el("button",d);b.type="button";b.dataset.day=i;
    b.setAttribute("aria-pressed",String(p.days.includes(i)));
    b.onclick=()=>b.setAttribute("aria-pressed",String(b.getAttribute("aria-pressed")!=="true"));
    days.append(b);
  }
  for(const [key,label] of [["at",T("开始时间")],["heat",T("制热目标")],["cool",T("制冷目标")],["eco",T("节电系数")],["cap",T("最高风档")]]){
    const f=el(key==="cap"?"select":"input"),box=el("label",label);
    f.dataset.key=key;f.required=true;
    if(key==="cap"){
      for(const [k,name] of Object.entries(labels))f.add(new Option(name,k));
      f.value=p.cap;
    }else{
      f.type=key==="at"?"time":"number";f.value=p[key];
      if(key==="eco"){f.min=0;f.max=100}
      if(key==="heat"||key==="cool"){box.append(" "+editingUnit);tempField(f,p[key],key==="heat"?28:30)}
    }
    box.append(f);grid.append(box);
  }
  const del=el("button",T("移除时段"),"danger");del.type="button";del.onclick=()=>{line.remove();describe()};
  line.append(days,grid,del);$("#slots").append(line);describe();
}
function readPlan(){
  return [...$$("#slots fieldset")].map(line=>{
    const p={days:[...line.querySelectorAll("button[aria-pressed=true]")].map(b=>+b.dataset.day)};
    for(const f of line.querySelectorAll("[data-key]")){
      const k=f.dataset.key;
      p[k]=k==="at"||k==="cap"?f.value:k==="eco"?+f.value:canonical(+f.value,editingUnit);
    }
    return p;
  });
}
$("#copyPlan").onclick=()=>{
  const plan=state.rooms[$("#copyFrom").value]?.plan;
  if(plan?.length&&(!$("#slots").childElementCount||confirm(T("替换当前表单中的计划？")))){
    $("#slots").replaceChildren();plan.forEach(planEntry);
  }
};
$("#addSlot").onclick=()=>{
  if($("#slots").childElementCount>=32)return;
  planEntry({days:[0,1,2,3,4,5,6],at:"08:00",heat:canonical(+field("heat").value,editingUnit),
    cool:canonical(+field("cool").value,editingUnit),eco:+field("eco").value,cap:"high"});
  $("#slots").lastElementChild.querySelector("input").focus();
};
function choices(k,list,selected,required=false){
  const node=field(k);node.replaceChildren(new Option(required?T("请选择"):T("未选择"),""));
  for(const item of list)node.add(new Option(item.label,item.id));
  if(selected&&!list.some(v=>v.id===selected))node.add(new Option(T("待核对 · ")+selected,selected));
  node.value=selected||"";
}
function device(){return state.devices.find(d=>d.id===field("ac").value)}
function fans(c={}){
  const d=device(),speed=d?.cap?.speeds||[];
  for(const id of ["low","medium","high"]){
    const options=field("custom_fan").checked?speed:d?.levels?.[id]||[];
    choices(id,options.map(m=>({id:m,label:m})),c[id]||(options.length===1?options[0]:""),true);
  }
  $("#fanFields").hidden=!field("fan").checked&&!field("cool_fan").checked;
}
function selected(){
  return [...$$("#sources input:checked")].map(e=>e.value);
}
function sensorList(ids){
  const list=$("#sources");
  list.replaceChildren();
  const types={binary:T("存在 / 移动"),event:T("移动事件"),duration:T("无移动时长"),person:T("家庭成员"),manual:T("自定义信号")};
  const items=state.devices.filter(d=>d.kind&&(!d.auxiliary||ids.includes(d.id))&&
    (d.kind!=="manual"||$("#includeManual").checked||ids.includes(d.id)));
  for(const id of ids)if(!items.some(d=>d.id===id))items.push({id,name:T("旧绑定不可用，请取消勾选")});
  for(const d of items){
    const label=el("label",null,"source"), checkbox=el("input");
    checkbox.type="checkbox";checkbox.value=d.id;checkbox.checked=ids.includes(d.id);
    const detail=el("span",d.name);
    detail.append(el("small",(types[d.kind]||T("需核对"))+(d.paired?T(" + 无移动时长"):"")+" · "+d.id));
    label.append(checkbox,detail);
    list.append(label);
  }
  if(!items.length)list.append(el("small",T("没有检测到兼容的人体存在或移动信号")));
}
function describe(){
  const k=Number(field("eco").value),custom=field("eco_policy").value==="custom";
  const count=selected().length;
  $("#selected").textContent=T("已选 ")+count+T(" 个信号源 · 不选则关闭无人节电");
  $("#strength").textContent=k+" / 100";
  $("#waitLabel").hidden=$("#deltaLabel").hidden=!custom;
  field("away_minutes").disabled=field("setback").disabled=!custom;
  field("fan_delay").disabled=!field("fan").checked&&!field("cool_fan").checked;
  const minutes=custom?+field("away_minutes").value:Math.round(60-k*.4);
  const delta=custom?+field("setback").value:k*.02;
  $("#saving").textContent=!count?T("未绑定人在传感器，不会触发节电"):
    $("#slots").childElementCount?T("按周计划中的节电系数执行。"):!k?T("全天保持舒适目标"):
    T("连续无人 ")+minutes+T(" 分钟，制热降低、制冷提高 ")+value(delta)+T("°C。有人或信号未知时恢复。")+
    (field("eco_policy").value==="deep"?T("无人满两小时再放宽 2°C。"):"");
  const old=state.rooms[editing],cap=device()?.cap;
  const trial=!old||old.observe||old.ac!==field("ac").value||old.temp!==field("temp").value||old.basis!==field("basis").value;
  field("observe").disabled=trial;
  if(trial)field("observe").checked=true;
  field("comfort").disabled=field("basis").value==="direct";
  // Optional RH must not block ordinary temperature control.
  field("rh").required=false;
  const canFan=cap?.speeds?.length>=3&&cap.fan_read;
  for(const k of ["fan","cool_fan"])field(k).disabled=!canFan&&!field(k).checked;
  $("#capability").textContent=cap?[
    (cap.modes.length?cap.modes.map(m=>names[m]||m).join(" / "):names[cap.current]||T("模式待核对"))+" · "+
    (cap.ready?cap.low+"–"+cap.high+editingUnit+" · "+T("步长 ")+(cap.step??T("默认 1"))+editingUnit:T("设备范围或设温待核对")),
    (cap.internal?T("建议使用缓慢机内偏差校准 PI"):T("机内温度缺失，建议使用目标温度基准 PI"))+" · "+
    (canFan?cap.speeds.join(" / "):T("固定风档不足或无风速回报"))+T(" · 回读待实际验证")
  ].join("\n"):T("选择空调后检查模式、步长与风档");
  if(field("comfort").checked&&!field("comfort").disabled&&!field("rh").value)
    $("#capability").textContent+="\n"+T("未绑定湿度计时仅按温度调节。");
  const active=field("enabled").checked&&!state.paused&&!held(editing);
  $("#note").textContent=!active?T("保存设置后仍处于暂停状态。"):field("observe").checked?
    T("先观察建议，不下发控制。请到房间详情确认启用。"):
    T("保存后自动控制可能覆盖遥控器或米家设置。要自行调节，请先暂停本房间。");
  $("#save").textContent=!active?T("保存设置"):field("observe").checked?T("保存并观察"):T("保存并控制");
}
let areas={},lastSuggestion="";
function suggest(){
  const area=areas[field("ac").value];
  if(!area||state.rooms[editing])return;
  if(!field("name").value||field("name").value===lastSuggestion)field("name").value=lastSuggestion=area.slice(0,20);
  for(const [key,u] of [["temp","°C"],["rh","%"]]){
    const matches=state.devices.filter(d=>d.unit===u&&areas[d.id]===area);
    if(!field(key).value&&matches.length===1)field(key).value=matches[0].id;
  }
  $("#guide").textContent=T("同区域建议 · ")+area+T(" · 请核对绑定");
  describe();
}
function edit(key){
  if(busy||uncertain||offline)return;
  const c=state.rooms[key]||state.defaults;
  editing=key||Array.from({length:12},(_,i)=>"r"+(i+1)).find(id=>!state.rooms[id]);
  editRev=state.rev;editingUnit=scale();wizard=!key;
  setupPage(wizard?1:0);
  $("#heading").textContent=key?T("房间设置"):T("绑定新房间");
  $("#guide").textContent=key?T("更换空调、温度计或控制方式后会回到观察模式。"):
    T("1 绑定设备　2 选择目标与偏好　3 观察后启用");
  $("#remove").hidden=!key;notice("#error","");
  $("#includeManual").checked=false;
  for(const d of $$("#form details"))d.open=false;
  for(const d of $$(".degrees"))d.textContent=editingUnit;
  for(const [k,v] of Object.entries(c)){
    if(k==="occupancy"){sensorList(v);continue}
    if(k==="plan"||!field(k))continue;
    if(["heat","cool","lower","upper"].includes(k))tempField(field(k),v,k==="heat"?28:30);
    else if(field(k).type==="checkbox")field(k).checked=v;
    else if(!["ac","temp","rh","outdoor","opening","low","medium","high"].includes(k))field(k).value=v;
  }
  for(const [key,domain,u] of [["ac","climate"],["temp","sensor","°C"],["rh","sensor","%"],["outdoor","sensor","°C"],["opening","binary_sensor"]]){
    const list=state.devices.filter(d=>d.domain===domain&&(!u||d.unit===u)&&(key!=="opening"||d.opening));
    choices(key,list.map(d=>({id:d.id,label:d.name+" · "+d.id})),c[key],key==="temp"||key==="ac");
  }
  $("#slots").replaceChildren();(c.plan||[]).forEach(planEntry);
  const from=Object.entries(state.rooms).filter(([id,r])=>id!==key&&r.plan?.length);
  $("#copyFrom").replaceChildren(...from.map(([id,r])=>new Option(r.name,id)));
  $("#copyFrom").hidden=$("#copyPlan").hidden=!from.length;
  fans(c);describe();$("#edit").showModal();fitKeyboard();$("#edit").scrollTop=0;
  areaRead?.abort();
  if(!key){
    areas={};lastSuggestion="";
    const reader=areaRead=new AbortController();
    request("areas",null,reader).then(data=>{
      if(reader===areaRead&&!reader.signal.aborted&&$("#edit").open&&data&&typeof data==="object"){
        areas=data;suggest();
      }
    }).catch(()=>{});
  }
}
form.onsubmit=e=>{
  e.preventDefault();const c={};
  if(wizard&&!$("#nextSetup").hidden){$("#nextSetup").click();return}
  if(scale()!==editingUnit)return notice("#error",T("单位已变化，请重新打开设置"));
  for(const [key,def] of Object.entries(state.defaults)){
    if(key==="occupancy"){c[key]=selected();continue}
    if(key==="plan"){c.plan=readPlan();continue}
    if(["power_coast","power_coast_verified"].includes(key)){c[key]=false;continue}
    const f=field(key);
    if(f.disabled&&["away_minutes","setback","fan_delay"].includes(key)){
      c[key]=state.rooms[editing]?.[key]??def;
      continue;
    }
    c[key]=typeof def==="boolean"?f.checked:typeof def==="number"?Number(f.value):f.value.trim();
    if(["heat","cool","lower","upper"].includes(key))c[key]=canonical(c[key],editingUnit);
  }
  send("save",editing,c);
};
field("temp").onchange=()=>{
  const previous=state.rooms[editing];
};
field("ac").onchange=()=>{
  if(!state.rooms[editing]){
    field("basis").value=device()?.cap?.internal?"internal":"target";
    field("temp").value=field("rh").value="";
    suggest();
  }
  fans();describe();
};
for(const b of $$("[data-step-field]"))b.onclick=()=>{
  const f=field(b.dataset.stepField),dir=Number(b.dataset.dir),step=editingUnit==="°F"?.5:.1;
  f.value=Math.max(+f.min,Math.min(+f.max,Math.round((+f.value+step*dir)*100)/100));describe();
};
for(const button of $$("#presets button"))button.onclick=()=>{
  field("kp").value=button.dataset.p;
  field("ki").value=button.dataset.i;
};
field("custom_fan").onchange=()=>fans();
for(const k of ["fan","cool_fan"])field(k).onchange=()=>{
  $("#fanFields").hidden=!field("fan").checked&&!field("cool_fan").checked;
};
$("#includeManual").onchange=()=>sensorList(selected());
form.oninput=describe;
form.onchange=describe;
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
  const unit=kind==="temperature"?scale():"";
  const fmt=v=>unit?shown(v):v;
  const lines=[reason(kind==="temperature"?r.reason:r.fan_reason)];
  if(f){
    const phase={pending:T("等待回读"),ha_echo:T("HA 回显匹配，设备未核实"),confirmed:T("HA 回显匹配，设备未核实"),recovered:T("HA 回显恢复，设备未核实"),changed:T("状态变化，取消旧请求"),overridden:T("状态变化（旧记录）"),
      retry:T("待重试"),cooldown:T("冷却中"),expired:T("冷却结束")}[f.phase]||T("回读不明，暂缓重试");
    lines.push((english?"Attempt ":T("第"))+f.attempt+T("次 · ")+fmt(f.expected)+unit+" → "+(fmt(f.actual)??"—")+unit+" · "+phase+" "+f.elapsed+T(" 秒"));
    if(f.error&&!lines[0]?.includes(f.error))lines.push(reason(f.error));
  }
  if(cmd){
    if(["prepared","cancelled","not_sent"].includes(cmd.phase)){
      lines.push(T("未发送 · 目标 ")+fmt(cmd.expected)+unit);
    }else{
      lines.push(clock(cmd.at)+T(" · 第")+cmd.attempt+T("次 · 目标 ")+fmt(cmd.expected)+unit);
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
  $("#lastPoint").textContent=trendRows.length?T("末次 ")+shortClock(trendRows.at(-1).time):"";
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
  if(!trendRows.length){notice("#graphMessage",T("正在读取历史…"));paintTrend()}
  try{
    const rows=await request("history/"+key,null,reader);
    if(historyRead!==reader)return;
    if(!Array.isArray(rows))throw Error();
    trendRows=rows;trendStamp=stamp;cursor=null;
    notice("#graphMessage","");paintTrend();

  }catch{
    if(historyRead!==reader)return;
    trendStamp=null;
    notice("#graphMessage",trendRows.length?T("历史更新失败，显示上次记录"):T("历史读取失败"));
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
  if(interactive)$("#chartTime").textContent=T("HA 当地时间");
  const compact=w<480;
  ctx.font=(compact?10:12)+'px "Segoe UI",system-ui,sans-serif';
  ctx.fillStyle="#666A71";ctx.textBaseline="middle";
  if(!vals.length){
    ctx.textAlign="center";
    if(!interactive||$("#graphMessage").hidden)ctx.fillText(T("近 24 小时暂无有效读数"),w/2,h/2);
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
    ctx.textAlign="right";ctx.fillText(String(series==="temp"?shown(v):v),l-7,y(v));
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
  canvas.setAttribute("aria-label",state.rooms[activeKey].name+T(" 近24小时")+(series==="temp"?T("室温和目标"):T("湿度"))+T("，左右方向键逐条查看"));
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
    T("室温 ")+unit(near.temp,"°C")+T(" / 目标 ")+unit(near.target,"°C"):T("湿度 ")+unit(near.rh,"%"));
}
function showSeries(kind){
  series=kind;cursor=null;
  $("#showTemp").setAttribute("aria-pressed",kind==="temp");
  $("#showRh").setAttribute("aria-pressed",kind==="rh");
  $("#legend").textContent=kind==="temp"?T("实测室温 ")+scale():T("相对湿度 %");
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
  $("#logTitle").textContent=state.rooms[key].name+T(" · 最近决策");
  $("#logNote").textContent=T("显示最近 90 条 · 导出近 24 小时 JSON · HA 当地时间");
  $("#download").disabled=!trendRows.length;
  $("#noLog").hidden=!!trendRows.length;
  $("#noLog").textContent=historyRead?T("正在读取历史…"):!$("#retryHistory").hidden?T("历史读取失败"):T("最近 24 小时暂无记录");
  if(logRows===trendRows)return;
  logRows=trendRows;
  const labels=[T("时间"),T("室温"),T("目标"),T("积分"),T("输出"),T("空调回报设温"),T("空调回报风档"),T("调温"),T("调风")];
  const open=new Set([...$$("#timeline details[open]")].map(d=>d.dataset.id));
  const focused=focusNode()?.closest?.("#timeline details")?.dataset.id;
  const table=$("tbody"),timeline=$("#timeline");
  table.replaceChildren();timeline.replaceChildren();
  for(const r of logRows.slice(-90).reverse()){
    const tr=el("tr"),item=el("details"),label=el("summary");
    item.dataset.id=key+"-"+r.time;
    item.open=open.has(item.dataset.id);
    label.append(el("b",clock(r.time)),el("span",unit(r.temp,"°C")+T(" / 目标 ")+unit(r.target,"°C")));
    item.append(label);
    [clock(r.time),value(shown(r.temp)),value(shown(r.target)),value(r.integral,2),value(r.output,2),
      value(shown(r.setting)),r.fan,details(r,"temperature"),details(r,"fan_mode")].forEach((v,i)=>{
      tr.append(el("td",v||"—"));
      if(i>=3)item.append(pair(labels[i],v));
    });
    table.append(tr);timeline.append(item);
    if(focused===item.dataset.id)label.focus({preventScroll:true});
  }
}
$("#download").onclick=()=>{
  const link=el("a");link.download="room-log.json";
  link.href=URL.createObjectURL(new Blob([JSON.stringify({schema:"room-log/dual-duration-v1",time_zone:state.time_zone,eco_strategy_days:state.eco_strategy_days?.[activeKey]??{},eco_ha_verified_days:state.eco_days?.[activeKey]??{},notes:{eco_strategy_counted_s:"Strategy runtime; missing history is unknown.",eco_counted_s:"HA-verified reduced-demand setpoint vs same-state comfort reference; not physical confirmation or measured energy."},rows:logRows})],{type:"application/json"}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};

$("#retryHistory").onclick=()=>loadTrend(true);
$("#roomPick").onchange=e=>choose(e.target.value);
$("#settings").onclick=()=>edit(activeKey);
$("#toggle").onclick=()=>send(held(activeKey)?"end_hold":"toggle",activeKey);
$("#activate").onclick=()=>{
  const r=state.rows[activeKey];
  if(r)send("activate",activeKey,{time:r.time,mode:r.mode,unit:r.unit,preview:r.preview,target:r.target,fan_level:r.fan_level??null});
};
$("#until").onchange=()=>{$("#manualTime").hidden=$("#until").value!=="manual";$("#absoluteTime").hidden=$("#until").value!=="clock"};
function temporary(action){
  const key=activeKey,choice=$("#until").value;
  const minutes=["next","clock"].includes(choice)?choice:Number(choice==="manual"?$("#mins").value:choice);
  const target=canonical(Number($("#manualTarget").value),scale());
  const {mode,unit,room}=$("#temporary").dataset;
  if(action==="override"&&(room!==key||mode!==state.rows[key]?.mode||unit!==scale()))return;
  send(action,key,{minutes,target,mode,unit,at:$("#clockTime").value});
}
$("#hold").onclick=()=>temporary("hold");
$("#override").onclick=()=>temporary("override");
$("#clearOverride").onclick=()=>send("clear_override",activeKey);
$("#report").onclick=()=>{
  // Whitelist only aggregate diagnostics. No names, entity IDs, raw log or presence times.
  const known=(s,list)=>list.includes(s)?s:"unknown";
  const rows=Object.values(state.rows).map(r=>({
    status:known(r.status,["active","paused","standby","observe","issue"]),
    basis:known(r.basis,["internal","target","direct"]),
    stale:!fresh(r.time),temperature_valid:Number.isFinite(r.temp),humidity_valid:Number.isFinite(r.rh),
    delivery_issue:!!r.delivery_issue,fan_invalid:!!r.fan_invalid,
    temperature_jump_pending:r.temp_quality==="室温突跳待核验",control_estimate_valid:Number.isFinite(r.control_temp),
    fan_feedback:known(r.fan_guard?.phase,["idle","pending","matched","mismatch","write_error","suspended"]),
    fan_feedback_issue:!!r.fan_feedback_issue,
    fan_reverts:Number.isInteger(r.fan_guard?.reverts)?r.fan_guard.reverts:0,
    recovery_active:!!r.recovery?.active
  }));
  const link=el("a");link.download="room-diagnostics.json";
  link.href=URL.createObjectURL(new Blob([JSON.stringify({schema:2,version:"2.0.2",unit:scale(),rows},null,2)],{type:"application/json"}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};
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
  teardown.abort();scanRead?.abort();areaRead?.abort();writing?.abort();observer?.disconnect();clearInterval(poll);cancelRead();clearTrend();visuals?.destroy();
  if(native)routeLocation.onChange=null;
}};
}
if(typeof document.getElementById==="function"&&document.getElementById("room-environment-app"))mountRoomEnvironment();
