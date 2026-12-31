import {strict as assert} from "node:assert";
import {test} from "node:test";
import {boundedEcoSeries,ecoApexConfig,visualHass} from "../lovelace/visuals.mjs";
const days=["2026-12-14","2026-12-15","2026-12-16","2026-12-17","2026-12-18","2026-12-19","2026-12-20"];

test("seven-day data uses authoritative dates and bounded nonnegative integer seconds",()=>{
  assert.deepEqual(boundedEcoSeries(days,[0,3600,null,4.5,-1,Infinity,1036801]).map(a=>a[1]),[0,1,null,null,null,null,null]);
  assert.deepEqual(boundedEcoSeries([],[]),[]);
});
test("Apex generator is numeric, transient, and has no HA history/cache fallback",()=>{
  const data=boundedEcoSeries(days,[0,3600,null,1,5,4,20]);
  const now=Date.parse("2026-12-19T20:00:00Z");
  const config=ecoApexConfig("sensor.bound_temperature",data,now);
  assert.equal(config.span.offset,"+1d");
  assert.equal(config.cache,false);
  assert.equal(config.series[0].entity,"sensor.bound_temperature");
  assert.deepEqual(JSON.parse(config.series[0].data_generator.slice(7,-1)),data);
  const injected=data.slice();injected[1]=[Date.now(),"globalThis.untrusted()"];
  assert.equal(ecoApexConfig("sensor.bound_temperature",injected),null);
  assert.equal(ecoApexConfig("sensor.entity;other_script",data),null);
  assert.equal(ecoApexConfig("sensor.bound_temperature",data.map(([t])=>[t,null])),null);
});
test("the chart receives only the anchor entity and safe locale metadata",()=>{
  const h={states:{"sensor.r1":{state:"20",attributes:{secret:"do not copy",device_class:"temperature"}},
   "sensor.r2":{state:"20"}},auth:{token:"secret"},callWS(){throw Error("forbidden")},callService(){throw Error("forbidden")}};
  const projected=visualHass(h,"sensor.r1");
  assert.deepEqual(Object.keys(projected.states),["sensor.r1"]);
  assert.equal(projected.states["sensor.r1"].attributes.secret,undefined);
  assert.equal(projected.auth,undefined);assert.equal(projected.callWS,undefined);assert.equal(projected.callService,undefined);
  assert.equal(visualHass(h,"sensor.unknown"),null);
});

test("actual bundled UI sums observed duration records without silently filling missing rooms or days",async()=>{
  const {readFileSync}=await import("node:fs");
  const {runInNewContext}=await import("node:vm");
  const source=readFileSync(new URL("../room_environment/ui.js",import.meta.url),"utf8");
  const coverage=runInNewContext(source+"\n;durationCoverage",{document:{}});
  const normalize=x=>JSON.parse(JSON.stringify(x));
  const snapshot={rooms:{r1:{},r2:{}},eco_strategy_days:{r1:{[days[0]]:60,[days[1]]:0}},eco_days:{r1:{[days[0]]:30},r2:{[days[0]]:0}}};
  assert.deepEqual(normalize(coverage(snapshot,"eco_strategy_days",[days[0]])),{seconds:60,rooms:1,roomTotal:2,known:1,expected:2});
  assert.deepEqual(normalize(coverage(snapshot,"eco_strategy_days",days)),{seconds:60,rooms:1,roomTotal:2,known:2,expected:14});
  assert.equal(coverage(snapshot,"eco_strategy_days",[days[1]],["r1"]).seconds,0);
  assert.equal(coverage(snapshot,"eco_strategy_days",[days[1]],["r2"]).seconds,null);
  assert.deepEqual(normalize(coverage(snapshot,"eco_days",[days[0]])),{seconds:30,rooms:2,roomTotal:2,known:2,expected:2});
  assert.equal(coverage(snapshot,"eco_strategy_days",[days[2]]).seconds,null);
});
