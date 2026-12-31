// Mirrors Home Assistant's same-origin, user-authenticated Supervisor ingress
// setup. Does not read an HA token or accept a URL from dashboard configuration.
const APP_SLUG = /^(?:[a-z0-9]{1,64}_)?room_environment$/;
const INGRESS = /^\/api\/hassio_ingress\/[A-Za-z0-9_-]{8,128}\/?$/;
const SESSION = /^[A-Za-z0-9_-]{8,256}$/;
const READ = /^\.\/(?:status|areas|discover|history\/r(?:[1-9]|1[0-2]))$/;

function waitWithSignal(value, signal) {
  if (signal?.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException("Aborted", "AbortError"));
    signal?.addEventListener("abort", abort, { once: true });
    Promise.resolve(value).then(resolve, reject).finally(() => signal?.removeEventListener("abort", abort));
  });
}

export function createNativeIngress({getHass, addonSlug, getOrigin, fetchImpl, setCookie}) {
  if (typeof addonSlug !== "string" || !APP_SLUG.test(addonSlug)) throw Error("无效的家庭环境 App slug");
  let ingressBase, owner, connection, pending, generation=0;
  const current = () => {
    const h = getHass();
    if (!h?.user?.is_admin || typeof h.user.id !== "string" || !h.user.id || typeof h.callWS !== "function")
      throw Error("请用 HA 管理员账号打开家庭环境控制");
    return h;
  };
  const clear = () => { ingressBase = owner = connection = pending = null;generation++; };
  async function acquire(signal) {
    const h = current(), uid=h.user.id, ws=h.connection;
    if (owner && (owner !== uid || connection !== ws)) clear();
    if (ingressBase) return ingressBase;
    if (pending && owner === uid) {
      try { return await waitWithSignal(pending,signal); }
      catch (e) { if (e.name !== "AbortError" || signal?.aborted) throw e; }
    }
    owner = uid;connection=ws;
    const epoch=generation;
    const verify = () => {
      if (signal?.aborted) throw new DOMException("Aborted","AbortError");
      const now=current();
      if (generation!==epoch || now.user.id!==uid || now.connection!==ws) throw Error("HA 会话已变化");
    };
    const origin = new URL(getOrigin());
    if (!["https:", "http:"].includes(origin.protocol)) throw Error("必须从 HA 打开面板");
    const resolve = async () => {
      const info = await waitWithSignal(h.callWS({type:"supervisor/ingress/info",slug:addonSlug}),signal);
      verify();
      if (info?.slug !== addonSlug || typeof info.ingress_url !== "string" || !INGRESS.test(info.ingress_url))
        throw Error("未找到家庭环境控制的 Ingress 路径");
      const session = await waitWithSignal(h.callWS({type:"supervisor/ingress/session",slug:addonSlug}),signal);
      verify();
      if (typeof session?.session !== "string" || !SESSION.test(session.session))
        throw Error("未获得有效的 HA Ingress 会话");
      setCookie("ingress_session="+session.session+";path=/api/hassio_ingress/;SameSite=Strict"+(origin.protocol==="https:"?";Secure":""));
      return ingressBase = new URL(info.ingress_url.replace(/\/?$/, "/"), origin).href;
    };
    const task = pending = resolve();
    try { return await task; } finally { if (pending === task) pending = null; }
  }
  return async function nativeIngress(path, options={}) {
    const write = path === "./configure";
    if (!(write ? options.method === "POST" && options.headers?.["X-Room-UI"] === "2.0.2" &&
      options.headers["Content-Type"] === "application/json" && typeof options.body === "string" : READ.test(path) &&
      (options.method === undefined || options.method === "GET"))) throw Error("不支持的家庭环境请求");
    const h = current(),uid=h.user.id,ws=h.connection;
    const send = async () => {
      const base = await acquire(options.signal);
      if (options.signal?.aborted) throw new DOMException("Aborted","AbortError");
      const now=current();
      if (now.user.id!==uid || now.connection!==ws || owner!==uid || connection!==ws) throw Error("HA 会话已变化");
      return fetchImpl(new URL(path,base).href,{...options,cache:"no-store",credentials:"same-origin",redirect:"error"});
    };
    const response = await send();
    if ([401,403].includes(response.status)) {
      if (owner===uid && connection===ws) clear();
      // Never replay configure, even if a session expired during the submit.
      if (!write && response.status === 401) return send();
    }
    return response;
  };
}
