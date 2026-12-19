"use strict";
const $=s=>document.querySelector(s);
const form=$("#form"), field=k=>form.elements.namedItem(k);
let state, editing, editRev, busy=false, version=0;
const value=(v,n=1)=>v==null?"—":Number(v).toFixed(n);
const clock=t=>t?new Date(t*1000).toLocaleTimeString("zh-CN",{hour12:false}):"—";
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function button(label,fn){
  const b=el("button",label);b.onclick=fn;return b;
}
function notice(id,message){
  $(id).hidden=!message;$(id).textContent=message||"";
}
async function request(path,msg){
  const res=await fetch("./"+path,msg?{method:"POST",headers:{"Content-Type":"application/json","X-Room-UI":"1"},body:JSON.stringify(msg)}:{cache:"no-store"});
  const data=await res.json();
  if(!res.ok)throw Error(data.error||"请求失败，请重新打开应用");
  return data;
}
async function refresh(){
  if(busy)return;
  const stamp=++version;
  try{
    const data=await request("status");
    if(stamp!==version)return;
    state=data;render();
  }catch{
    $("#running").textContent="连接中断";
    $("#counts").textContent="控制状态未知";
    notice("#alert","无法连接应用，以下为上次读数。请检查应用状态。");
  }
}
async function send(action,key,config){
  if(busy)return;
  busy=true;version++;
  const inEdit=$("#edit").open;
  $("#save").disabled=true;
  try{
    state=await request("configure",{action,key,config,rev:inEdit?editRev:state.rev});
    if(inEdit)$("#edit").close();
    render();
    setTimeout(refresh,1200);
  }catch(e){notice(inEdit?"#error":"#alert",e.message)}
  finally{busy=false;$("#save").disabled=false}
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
function render(){
  const all=Object.entries(state.rooms);
  const stale=Date.now()/1000-state.last>180;
  notice("#alert",state.error||(stale?"最近采样超过三分钟，请检查应用运行状态。":""));
  $("#running").textContent=overview(state,stale);
  const enabled=all.filter(([,c])=>c.enabled&&!state.paused).length;
  $("#counts").textContent=enabled+" / "+all.length+" 间授权控制";
  $("#stamp").textContent="采集批次 "+clock(state.last);
  notice("#inflight",(state.inflight||[]).map(f=>
    (state.rooms[f.room]?.name||"房间")+" · "+(f.kind==="fan_mode"?"调风":"调温")+" "+f.value+
    " 请求已发出，等待 HA 响应。暂停后该指令仍可能生效。").join(" "));
  $("#pause").textContent=state.paused?"恢复全屋":"全部暂停";
  $("#pause").disabled=false;
  $("#add").disabled=$("#begin").disabled=!state.devices.length||all.length>=12;
  $("#empty").hidden=!!all.length;
  const cards=$("#cards");cards.replaceChildren();
  for(const [key,c] of all){
    const r=state.rows[key]||{}, box=el("article"), top=el("div",null,"line");
    const inactive=state.paused||!c.enabled;
    const diff=r.target!=null&&r.temp!=null?r.temp-r.target:null;
    const status={issue:"需核对",standby:"待机"}[r.status];
    const old=stale||state.error||(r.time&&Date.now()/1000-r.time>180);
    const flag=inactive?"已暂停":old?"读数待核对":status||(r.humidity_warning?"湿度异常":diff==null?"待核对":Math.abs(diff)<=.50001?"达标":(diff>0?"偏暖 ":"偏冷 ")+value(Math.abs(diff))+"°");
    top.append(el("h2",c.name),el("span",flag,flag==="达标"?"pill":"pill warn"));
    box.append(top);
    const metrics=el("div",null,"metrics");
    for(const [label,v,unit,goal] of [["实际室温",r.temp,"°C","生效目标 "+value(r.target)+"°C"],["相对湿度",r.rh,"%","参考 "+c.humidity+"% · 仅监测"]]){
      const d=r.sensors?.[unit==="%"?"rh":"temp"];
      const item=el("div");item.append(el("small",label),el("strong",v==null?"—":value(v)+unit),
        el("small",goal),el("small",sensorNote(d),d?.issue?"sensorIssue":""));metrics.append(item);
    }
    const ecoLine=el("div",null,"ecoTime");
    ecoLine.append(el("span","今日节电模式时长"),el("b",duration(state.today?(state.eco_days?.[key]?.[state.today]||0):null)));
    ecoLine.title="按 HA 本地日期统计两个有效采样间的时长，缺测不补算";
    box.append(metrics,ecoLine);
    const info=el("div",null,"info");
    const mode=({heat:"制热",cool:"制冷",off:"关机",dry:"除湿",fan_only:"送风",auto:"自动"})[r.mode]||"等待数据";
    const presence=r.signal||"人在未知";
    const idle=r.inactive_min==null?"":" "+r.inactive_min+" 分钟";
    info.append(el("span",mode+" · 空调设温 "+value(r.setting)+"°C · 机内 "+value(r.internal)+"°C"),
      el("span",presence+idle+" · 节电系数 "+c.eco+(r.eco?" · 已放宽目标":r.protected?" · 夜间保护":"")),
      el("span","本房采样 "+clock(r.time)+(r.eco_verified&&!inactive&&!old?" · 节电模式已核验":""),"muted"),
      el("span","调温 · "+(inactive?"已暂停":r.reason||"等待采样")),
      el("span","风档 "+(r.fan||"—")+" · "+(r.night?"夜间":"日间")+" · "+(inactive?"已暂停":r.fan_reason||"等待采样"),"muted"));
    box.append(info);
    const actions=el("div",null,"actions");
    actions.append(button("趋势与日志",()=>historyView(key,c)),button("设置",()=>edit(key)),button(c.enabled?"暂停":"启用",()=>send("toggle",key)));
    box.append(actions);cards.append(box);
  }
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
  return [...document.querySelectorAll("#sources input:checked")].map(e=>e.value);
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
  fans(c);describe();$("#edit").showModal();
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
for(const button of document.querySelectorAll("#presets button"))button.onclick=()=>{
  field("kp").value=button.dataset.p;
  field("ki").value=button.dataset.i;
};
field("fan").onchange=()=>{$("#fanFields").hidden=!field("fan").checked};
form.oninput=describe;
$("#remove").onclick=()=>{if(confirm("删除该房间和应用内的房间日志？已发出的空调设定会保留。"))send("delete",editing)};
$("#pause").onclick=()=>send(state.paused?"resume":"pause");
$("#add").onclick=$("#begin").onclick=()=>edit();
for(const b of document.querySelectorAll(".close"))b.onclick=()=>b.closest("dialog").close();
function draw(id,rows,fields){
  const canvas=$(id),ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);ctx.font="20px system-ui";ctx.fillStyle="#456567";
  const vals=rows.flatMap(r=>fields.map(k=>r[k])).filter(Number.isFinite);
  if(!vals.length){ctx.fillText("等待采样",30,55);return}
  const lo=Math.floor(Math.min(...vals)-.2),hi=Math.ceil(Math.max(...vals)+.2);
  const start=rows[0].time, end=rows.at(-1).time;
  ctx.fillText(hi,10,24);ctx.fillText(lo,10,h-34);
  ctx.fillText(clock(start),56,h-7);ctx.fillText(clock(end),w-104,h-7);
  fields.forEach((k,i)=>{
    ctx.strokeStyle=i?"#b35b31":"#0b7968";ctx.lineWidth=3;ctx.setLineDash(i?[8,8]:[]);
    let prev=null;
    for(const r of rows){
      if(!Number.isFinite(r[k])){prev=null;continue}
      const x=55+(w-70)*(r.time-start)/Math.max(1,end-start),y=16+(h-56)*(hi-r[k])/(hi-lo);
      ctx.beginPath();if(prev&&r.time-prev.t<=155)ctx.moveTo(prev.x,prev.y);else ctx.moveTo(x-2,y);
      ctx.lineTo(x,y);ctx.stroke();prev={x,y,t:r.time};
    }
    ctx.setLineDash([]);
  });
}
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
async function historyView(key,c){
  try{
    const rows=await request("history/"+key);
    $("#logTitle").textContent=c.name+" · 最近 24 小时";
    $("#ecoDays").textContent=Object.entries(state.eco_days?.[key]||{}).map(([d,n])=>d+"  "+duration(n)).join("   ·   ")||"暂无已确认时长";
    $("tbody").replaceChildren();
    for(const r of rows.slice(-90).reverse()){
      const tr=el("tr");
      for(const v of [clock(r.time),value(r.temp),value(r.target),value(r.integral,2),value(r.output,2),value(r.setting),r.fan,details(r,"temperature"),details(r,"fan_mode")])tr.append(el("td",v||"—"));
      $("tbody").append(tr);
    }
    $("#logs").showModal();draw("#chart",rows,["temp","target"]);draw("#hum",rows,["rh"]);
    $("#download").onclick=()=>{
      const link=el("a");link.download="room-log.json";link.href=URL.createObjectURL(new Blob([JSON.stringify(rows)],{type:"application/json"}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
    };
  }catch{notice("#alert","日志加载失败")}
}
refresh();setInterval(refresh,15000);
