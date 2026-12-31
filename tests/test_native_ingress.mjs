import {strict as assert} from "node:assert";
import {test} from "node:test";
import {createNativeIngress} from "../lovelace/ingress.mjs";
const slug="abcd0123_room_environment", route="/api/hassio_ingress/mock-r00m--env/";
const post={method:"POST",headers:{"X-Room-UI":"2.0.2","Content-Type":"application/json"},body:'{"action":"toggle","key":"r1","rev":4}'};
function fixture() {
  const events=[],cookies=[],calls=[],answers=[];
  const hass={user:{is_admin:true,id:"admin-a"},callWS:async msg=>{
    events.push(msg);
    return msg.type.endsWith("/info") ? {slug,ingress_url:route} : {session:"session_mock123"};
  }};
  const request=createNativeIngress({addonSlug:slug,getHass:()=>hass,getOrigin:()=>"https://ha.example.test",
    fetchImpl:async (url,opts)=>{calls.push([url,opts]);return {status:answers.shift()??200}},
    setCookie:cookie=>cookies.push(cookie)});
  return {hass,events,cookies,calls,answers,request};
}
test("same origin, scoped cookie, exact app, narrow paths and POST metadata", async()=>{
  const {request,events,cookies,calls}=fixture();
  await request("./status");await request("./areas");await request("./discover");await request("./history/r12");await request("./configure",post);
  assert.deepEqual(events.map(e=>e.type),["supervisor/ingress/info","supervisor/ingress/session"]);
  assert.ok(events.every(e=>e.slug===slug));
  assert.deepEqual(calls.map(e=>e[0]),["status","areas","discover","history/r12","configure"].map(x=>"https://ha.example.test"+route+x));
  assert.ok(calls.every(e=>e[1].credentials==="same-origin"&&e[1].redirect==="error"));
  assert.equal(cookies[0],"ingress_session=session_mock123;path=/api/hassio_ingress/;SameSite=Strict;Secure");
  assert.deepEqual(calls[4][1].headers,post.headers);
  for(const p of ["../configure","./history/r13","./status?x=1","https://other.invalid/status"])
    await assert.rejects(request(p),/不支持/);
  await assert.rejects(request("./configure"),/不支持/);
  await assert.rejects(request("./status",post),/不支持/);
});
test("non-admin and forged ingress origin never reach transport or write cookies", async()=>{
  const {request,hass,calls,cookies}=fixture();
  hass.user.is_admin=false;
  await assert.rejects(request("./status"),/管理员/);
  hass.user.is_admin=true;
  hass.callWS=async ()=>({slug,ingress_url:"//hack.invalid/api/hassio_ingress/x"});
  await assert.rejects(request("./status"),/未找到/);
  assert.deepEqual(calls,[]);assert.deepEqual(cookies,[]);
});
test("one expired GET renewed, no POST replay",async()=>{
  const {request,events,answers,calls}=fixture();
  answers.push(401,200,401,200);
  assert.equal((await request("./status")).status,200);
  assert.equal((await request("./configure",post)).status,401);
  assert.equal(calls.filter(c=>c[1].method==="POST").length,1);
  assert.equal((await request("./status")).status,200);
  assert.equal(events.filter(c=>c.type.endsWith("/session")).length,3);
});
test("aborted read or admin identity change cannot set stale cookies",async()=>{
  const {request,hass,calls,cookies}=fixture();
  let complete;
  const orig=hass.callWS;
  hass.callWS=(msg)=>msg.type.endsWith("/session")?new Promise(r=>{complete=r}):orig(msg);
  const c=new AbortController(), t=request("./status",{signal:c.signal});
  await new Promise(r=>setImmediate(r));c.abort();
  await assert.rejects(t,{name:"AbortError"});
  complete({session:"session_mock123"});
  assert.equal(cookies.length,0);assert.equal(calls.length,0);
  const next=request("./status");
  await new Promise(r=>setImmediate(r));hass.user={id:"admin-b",is_admin:true};
  complete({session:"session_mock456"});
  await assert.rejects(next,/会话已变化/);
  assert.equal(cookies.length,0);assert.equal(calls.length,0);
});

test("actual generated card uses the same stable version-specific authenticated transport", async()=>{
  const {readFile}=await import("node:fs/promises");
  const source=await readFile(new URL("../lovelace/www/room-environment-card.js",import.meta.url),"utf8");
  globalThis.HTMLElement=class {};
  globalThis.customElements={get:()=>undefined,define:()=>{}};
  const actual=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
  const calls=[], cookies=[];
  const hass={user:{is_admin:true,id:"test-admin"},callWS:async msg=>msg.type.endsWith("/info")?{slug,ingress_url:route}:{session:"session_mock123"}};
  const request=actual.createNativeIngress({addonSlug:slug,getHass:()=>hass,getOrigin:()=> "https://ha.example.test",fetchImpl:async (url,opts)=>{calls.push([url,opts]);return {status:200}},setCookie:c=>cookies.push(c)});
  await request("./areas");await request("./discover");await request("./configure",post);
  assert.equal(calls[2][1].headers["X-Room-UI"],"2.0.2");
  for(const version of ["1","2.0.0","2.0.0b4","2.0.0b6","2.0.1"])await assert.rejects(request("./configure",{...post,headers:{...post.headers,"X-Room-UI":version}}),/不支持/);
  assert.equal(calls.length,3);
});
