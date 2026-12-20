// Build-time fragments are injected by tools/build_lovelace.py.
class RoomEnvironmentCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
  }
  setConfig(config) {
    if (typeof config?.addon_slug !== "string" || !/^(?:[a-z0-9]{1,64}_)?room_environment$/.test(config.addon_slug))
      throw new Error("请填写实际家庭环境 App 的 addon_slug");
    if (this.slug === config.addon_slug) return;
    this.slug = config.addon_slug;
    this.reset();
  }
  set hass(hass) {
    const user = hass?.user;
    const same = this._userId === user?.id && this._admin === !!user?.is_admin && this._connection === hass?.connection;
    this._userId=user?.id;this._admin=!!user?.is_admin;this._connection=hass?.connection;
    this._hass = hass;
    if (!same || !this.mounted) this.reset();
  }
  connectedCallback() { this.reset(); }
  disconnectedCallback() { this.stop(); }
  getCardSize() { return 6; }
  stop() { this.mounted?.destroy();this.mounted=null; }
  reset() {
    this.stop();
    if (!this.isConnected || !this.slug) return;
    const host=this.shadowRoot;
    if (!this._hass?.user?.is_admin) {
      const p=document.createElement("p");p.textContent="家庭环境控制仅对 HA 管理员开放。";
      p.setAttribute("role","status");host.replaceChildren(p);return;
    }
    const stylesheet=document.createElement("style");stylesheet.textContent=ROOM_STYLE;
    const content=document.createElement("template");content.innerHTML=ROOM_HTML;
    host.replaceChildren(stylesheet,content.content.cloneNode(true));
    let hash="#overview";
    const routeLocation={
      get hash(){return hash},
      set hash(v){const next=v.startsWith("#")?v:"#"+v;if(hash!==next){hash=next;this.onChange?.()}}
    };
    this.mounted=mountRoomEnvironment({
      root:host,native:true,visuals:createNativeVisuals(host,()=>this._hass),routeLocation,routeHistory:{replaceState(_a,_b,path){hash=path}},
      transport:createNativeIngress({
        addonSlug:this.slug,getHass:()=>this._hass,getOrigin:()=>location.origin,
        fetchImpl:window.fetch.bind(window),setCookie:cookie=>{document.cookie=cookie}
      })
    });
  }
}
if(!customElements.get("room-environment-card"))customElements.define("room-environment-card",RoomEnvironmentCard);
