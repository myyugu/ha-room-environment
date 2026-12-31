const MAX_DAILY_ROOM_SECONDS = 12 * 86400;
const BAR_COLORS=["#E6E5E1","#E6E5E1","#E6E5E1","#E6E5E1","#E6E5E1","#E6E5E1","#5B7B9A"];
const HA_TEMPERATURE_SENSOR = /^sensor\.[a-z0-9_]+$/;

export function boundedEcoSeries(days, seconds) {
  if (!Array.isArray(days) || !Array.isArray(seconds) || days.length !== 7 || seconds.length !== 7)
    return [];
  return days.flatMap((name,i)=>{
    if (typeof name !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(name))return [];
    const timestamp=Date.parse(name+"T12:00:00Z"), value=seconds[i];
    if (!Number.isFinite(timestamp)||new Date(timestamp).toISOString().slice(0,10)!==name)return [];
    return [[timestamp,Number.isInteger(value)&&value>=0&&value<=MAX_DAILY_ROOM_SECONDS ? value/3600 : null]];
  });
}

export function ecoApexConfig(entity, data, now=Date.now()) {
  if (typeof entity!=="string" || !HA_TEMPERATURE_SENSOR.test(entity) || data.length!==7 ||
      !data.some(([,v])=>v!==null))return null;
  // Only numeric timestamps, bounded numbers and null are serialized into the
  // generator. No entity ID, label, location, credentials or input code.
  if (data.some(pair=>!Array.isArray(pair)||pair.length!==2||!Number.isFinite(pair[0])||
      !(pair[1]===null||(Number.isFinite(pair[1])&&pair[1]>=0&&pair[1]<=MAX_DAILY_ROOM_SECONDS/3600))))return null;
  const dayOffset=Math.floor(data[6][0]/86400000)-Math.floor(now/86400000);
  if(!Number.isInteger(dayOffset)||Math.abs(dayOffset)>7)return null;
  const span={end:"day"};
  if(dayOffset)span.offset=(dayOffset>0?"+":"")+dayOffset+"d";
  return {
    type:"custom:apexcharts-card",graph_span:"7d",span,cache:false,
    header:{show:false},series:[{entity,name:"节能策略运行时长",unit:" 小时",type:"column",color:"#E6E5E1",
      data_generator:"return "+JSON.stringify(data)+";",extend_to:false,show:{in_header:false}}],
    apex_config:{chart:{height:144,toolbar:{show:false},animations:{enabled:false}},legend:{show:false},
      stroke:{width:0},grid:{show:false},dataLabels:{enabled:false},tooltip:{enabled:false},
      colors:BAR_COLORS,fill:{type:"solid",colors:BAR_COLORS,opacity:1},
      plotOptions:{bar:{distributed:true,columnWidth:"16%",borderRadius:2}},
      xaxis:{type:"datetime",labels:{show:false},
        axisTicks:{show:false},axisBorder:{show:false}},yaxis:{show:false,min:0}}
  };
}

// Expose only the real bound entity and display/timezone metadata to the chart.
// No long-lived token, frontend auth object or HA service method is passed on.
export function visualHass(hass, entity) {
  if(!hass?.states?.[entity])return null;
  const source=hass.states[entity], attributes=source.attributes??{};
  const item={entity_id:entity,state:String(source.state??"unknown"),
    attributes:{unit_of_measurement:attributes.unit_of_measurement,device_class:attributes.device_class},
    last_updated:source.last_updated,last_changed:source.last_changed};
  return {states:{[entity]:item},language:hass.language??"zh-Hans",locale:{language:hass.locale?.language??hass.language??"zh-Hans",time_zone:"server"},
    config:{time_zone:"UTC"},themes:{darkMode:false},connected:!!hass.connected};
}

export function createNativeVisuals(root,getHass) {
  let barKey,statusKey,pendingStatusKey,attempt=0,observer=null,verifyTimer=null;
  const statusLabels=new Set(["运行中","待机","需核对","全屋已暂停"]);
  const statusHost=root.querySelector("#nativeStatus"),statusFallback=root.querySelector("#statusFlag");
  const barHost=root.querySelector("#nativeBars"),barFallback=root.querySelector("#bars");
  const clearBars=()=>{
    attempt++;clearTimeout(verifyTimer);verifyTimer=null;observer?.disconnect();observer=null;
    barKey=undefined;barHost.replaceChildren();barHost.hidden=true;
    barHost.classList.remove("nativePreparing");barFallback.classList.remove("sr-only");
  };
  return {
    destroy(){clearBars();pendingStatusKey=statusKey=undefined;statusHost.replaceChildren();statusHost.hidden=true;},
    status(label,kind) {
      if(!statusLabels.has(label)||!customElements.get("button-card"))return;
      const key=label+":"+kind;if(key===statusKey||key===pendingStatusKey)return;
      statusKey=undefined;pendingStatusKey=key;
      const c=document.createElement("button-card");
      const color=kind==="warn"?"#85513E":kind==="neutral"?"#666A71":"#4D6C89";
      try {
        c.setConfig({type:"custom:button-card",name:label,show_state:false,show_icon:false,
          tap_action:{action:"none"},hold_action:{action:"none"},double_tap_action:{action:"none"},
          styles:{card:[{background:kind==="warn"?"#F5EBE5":"#EDF2F6"},{color},{boxShadow:"none"},
              {border:0},{borderRadius:"10px"},{pointerEvents:"none"},{padding:"5px 9px"}],
            name:[{fontSize:"12px"},{whiteSpace:"nowrap"}]}});
        // No device state, credentials, or service calls are needed by a badge.
        const h=getHass();
        c.hass={states:{},themes:{darkMode:false},locale:h?.locale??{language:"zh-Hans"},language:h?.language??"zh-Hans"};
        statusFallback.classList.remove("sr-only");statusHost.classList.add("nativePreparing");statusHost.replaceChildren(c);statusHost.hidden=false;
        Promise.resolve(c.updateComplete).then(()=>{
          if(!c.isConnected||statusHost.firstChild!==c||pendingStatusKey!==key)return;
          pendingStatusKey=undefined;
          if(c.shadowRoot?.textContent?.includes(label)){
            statusFallback.classList.add("sr-only");statusHost.classList.remove("nativePreparing");statusKey=key;
          }else statusHost.hidden=true;
        }).catch(()=>{
          if(statusHost.firstChild!==c||pendingStatusKey!==key)return;
          pendingStatusKey=undefined;statusHost.hidden=true;
        });
      }catch{pendingStatusKey=undefined;statusFallback.classList.remove("sr-only");statusHost.hidden=true}
    },
    bars(days,seconds,entity) {
      const h=getHass();
      if(!customElements.get("apexcharts-card")||!h?.states?.[entity]){if(barKey)clearBars();return;}
      const data=boundedEcoSeries(days,seconds), config=ecoApexConfig(entity,data), hass=visualHass(h,entity);
      if(!config||!hass){if(barKey)clearBars();return;}
      const key=entity+":"+JSON.stringify(data);
      if(key===barKey)return;
      clearBars();
      const thisAttempt=++attempt, card=document.createElement("apexcharts-card"),labels=document.createElement("div");
      const expected=data.filter(([,v])=>v!==null).length;
      labels.className="nativeBarLabels";
      labels.replaceChildren(...days.map((day,i)=>{
        const group=document.createElement("span"),value=document.createElement("strong"),label=document.createElement("span");
        const n=seconds[i];
        value.textContent=data[i][1]===null?"—":Math.floor(n/3600)+":"+String(Math.floor(n%3600/60)).padStart(2,"0");
        label.textContent=i===6?"今天":day.slice(5).replace("-","/");
        label.title=day;group.append(value,label);return group;
      }));
      barKey=key;
      try{
        card.setConfig(config);card.hass=hass;barHost.classList.add("nativePreparing");barHost.replaceChildren(card,labels);barHost.hidden=false;
        let deadline=performance.now()+4000, monitoring=false, ready=false;
        const verify=()=>{
          clearTimeout(verifyTimer);verifyTimer=null;
          if(thisAttempt!==attempt||!card.isConnected)return;
          const shadow=card.shadowRoot;
          if(shadow&&!monitoring){
            observer=new MutationObserver(verify);observer.observe(shadow,{childList:true,subtree:true});monitoring=true;
          }
          const marks=[...(shadow?.querySelectorAll(".apexcharts-bar-area")??[]),
            ...card.querySelectorAll(".apexcharts-bar-area")];
          const expectedSlot=marks.find(mark=>mark.getAttribute("j")==="6");
          const exactCalendar=marks.filter(mark=>mark.isConnected&&mark.getAttribute("d")).length>=expected&&
            (data[6][1]===null||expectedSlot);
          if(exactCalendar){
            if(shadow&&!shadow.querySelector("#roomEnvTodayTone")){
              const tone=document.createElement("style");tone.id="roomEnvTodayTone";
              tone.textContent='.apexcharts-bar-area[j="6"]{fill:#5B7B9A!important}';shadow.append(tone);
            }
            if(!ready){ready=true;barFallback.classList.add("sr-only");barHost.classList.remove("nativePreparing");}
          }else{
            // When upstream rebuilds its SVG, reinstate the readable built-in
            // seven-day chart until the real marks are present again.
            if(ready){ready=false;deadline=performance.now()+4000;}
            barFallback.classList.remove("sr-only");barHost.classList.add("nativePreparing");
            if(performance.now()<deadline)verifyTimer=setTimeout(verify,50);
            else{clearBars();barKey=key;}
          }
        };
        verify();
      }catch{clearBars();}
    }
  };
}
