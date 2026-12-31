// Generated. Run python3 tools/build_lovelace.py to regenerate.
const ROOM_STYLE="/* Shared design tokens. Sizes in rem follow browser text preferences. */\n:host{\n  --bg:#f5f2ed;--card:#fff;--ink:#193130;--sub:#596a66;--teal:#157b6e;--soft:#e7f2ee;\n  --line:#e2e8e4;--warn:#916025;--amber:#fcf2df;--gap:18px;--pad:22px;--rail:176px;\n  --radius:14px;--tap:44px;\n  font:100%/1.5 \"Segoe UI\",\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif;\n  font-variant-numeric:tabular-nums;color:var(--ink);background:var(--bg);scroll-padding-top:18px;\n}\n*{box-sizing:border-box;min-width:0}\n[hidden]{display:none!important}\nh1,h2,h3,p{margin:0}\n:host{font-size:.875rem;overflow-wrap:anywhere}\nh1,h2,h3,strong,b,button,summary{font-weight:600}\nh1{font-size:1.75rem;letter-spacing:-.035em;line-height:1.3}\nh2{font-size:1.09rem;line-height:1.45;letter-spacing:-.01em}\nh3{font-size:.94rem}\nsmall,footer,.muted,.subhead{font-size:.8125rem;color:var(--sub)}\nsvg{width:1.23rem;height:1.23rem;display:block;flex:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;fill:none}\nbutton,a,input,select,summary{-webkit-tap-highlight-color:transparent;touch-action:manipulation}\nbutton,input,select{font:inherit;color:inherit;background:var(--card);border:1px solid #d9e2dd;border-radius:9px;min-height:var(--tap);padding:8px 13px}\nbutton,select,summary,input[type=range]{cursor:pointer}\nbutton,a,[data-icon],.line,.tools,.subhead,.chartFoot,.legend,.pair,header,.connection,.brand,.controlActions{display:flex;align-items:center;gap:8px}\nbutton,a{font-weight:500;justify-content:center;text-decoration:none;color:var(--ink)}\nbutton.icon{width:var(--tap);padding:0;flex:none}\nbutton.text,.icon{color:var(--teal);background:transparent;border-color:transparent}\nbutton.text{padding-inline:6px}\nbutton.primary{background:var(--teal);border-color:var(--teal);color:white}\nbutton.danger{color:#9e4031}\nbutton:disabled{opacity:.5;cursor:default}\n:focus-visible{outline:3px solid #168474;outline-offset:2px}\nsection[tabindex=\"-1\"]:focus{outline:none}\n@media(hover:hover){\n  button:enabled:hover,a:hover,.source:hover{color:#10574f;background:var(--soft)}\n  button.primary:enabled:hover{background:#106c60;color:white}\n  button.text:enabled:hover{text-decoration:underline;background:transparent}\n}\naside{position:fixed;inset:0 auto 0 0;width:var(--rail);background:#fffdfa;border-right:1px solid #e7e4dd;display:flex;flex-direction:column;padding:30px 14px 20px;overflow:auto;z-index:3}\n.brand{padding-left:7px;font-size:1.13rem;font-weight:650;gap:10px;letter-spacing:-.03em}\n.brand span{background:var(--teal);color:white;padding:7px;border-radius:11px}\n.brand svg{height:1.4rem;width:1.4rem}\n.nav{display:grid;gap:5px}\n.nav{margin:34px 0 24px}\n.nav a{justify-content:start;gap:14px;padding:10px 15px;min-height:44px;border-radius:10px;color:var(--sub);font-size:.94rem}\n.nav a[aria-current]{color:var(--teal);font-weight:600;background:var(--soft)}\n\n.brandFoot{margin-top:auto;display:grid;gap:8px;padding:18px 6px 0;border-top:1px solid var(--line);font-size:.78rem}\n.brandFoot small{font-size:.7rem}\nmain{max-width:calc(1490px + var(--rail));margin:auto;padding:28px 32px 12px calc(var(--rail) + 32px)}\nheader,.line,.chartFoot,.pair{justify-content:space-between}\nheader,.line,.tools,.subhead,.chartFoot,.legend,.controlActions{flex-wrap:wrap}\nheader{margin-bottom:22px;gap:14px}\n.subhead{margin-top:5px;gap:12px}\n#stamp:not(:first-child){border-left:1px solid #cdcfc8;padding-left:12px}\n#date:empty+#stamp{border:0;padding:0}\n.tools{gap:12px}\n.connection:before{content:\"\";width:7px;height:7px;border-radius:50%;flex:none}\n.connection{font-size:.8125rem;color:var(--warn)}\n.connection:before{background:currentColor}\n.connection.online{color:var(--teal)}\n#refresh{color:var(--sub)}\n#refresh[aria-busy=true] svg{animation:spin 1s linear infinite}\n@keyframes spin{to{transform:rotate(360deg)}}\n@media(prefers-reduced-motion:reduce){#refresh[aria-busy=true] svg{animation:none}}\n#pause{padding-inline:17px;font-weight:550}\n.notice,#error,#note{color:#79501d;background:var(--amber);border-radius:10px;padding:11px 15px;margin-bottom:14px}\n#first,#empty{text-align:center;padding:55px 20px}\n#first p,#empty p{margin:12px auto;max-width:580px;color:var(--sub)}\n#first button,#empty button{margin:18px auto 0}\n.panel,.kpis article,dialog{border:1px solid var(--line);border-radius:var(--radius);background:var(--card);padding:var(--pad);color:var(--ink)}\n.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--gap);margin-bottom:var(--gap)}\n.kpis article{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:4px;padding-block:17px}\n.kpis article>[data-icon]{color:var(--sub);padding-right:35px;font-size:.875rem}\n.kpis svg{position:absolute;right:18px;top:17px;color:var(--teal);width:34px;height:34px;padding:7px;border-radius:10px;background:var(--soft)}\nstrong{font-size:1.875rem;letter-spacing:-.03em;line-height:1.35}\nstrong em{font-size:1.04rem;margin-left:4px;font-style:normal;font-weight:500;letter-spacing:0;color:var(--sub)}\n#todayEco em{font-size:.8rem}\n.kpis small{font-size:.78rem}\n.layout{display:grid;grid-template-columns:minmax(0,2.55fr) minmax(285px,1fr);gap:var(--gap);align-items:start;grid-template-areas:\"trend control\" \"rooms energy\"}\n.graph{grid-area:trend;align-self:stretch;display:flex;flex-direction:column;padding-bottom:10px}\n.graph .line{justify-content:start;gap:12px}\n#roomPick{max-width:36%;color:var(--teal);background:var(--soft);border:0;padding:6px 11px;min-width:82px;font-weight:600;text-overflow:ellipsis}\n.tabs{display:flex;gap:3px;padding:3px;border-radius:10px;background:#f3f5f3;margin-left:auto}\n.tabs button{color:var(--sub);padding:5px 15px;border:0;background:transparent;min-height:36px;border-radius:8px}\n.tabs button[aria-pressed=true]{background:white;color:var(--teal);box-shadow:0 1px 4px #19313012;font-weight:600}\n.legend{margin:13px 0 12px;gap:16px;color:var(--sub);font-size:.78rem}\n.legend span{display:flex;align-items:center;gap:6px}\n.legend span:before{content:\"\";display:block;width:21px;border-top:3px solid var(--teal);border-radius:2px}\n#goalLegend:before{border-top:2px dashed #b77e40}\n.legend small{margin-left:auto;font-size:inherit}\n.plot{position:relative;flex:1;min-height:190px}\ncanvas{display:block;width:100%;height:180px}\n#trend{height:100%;position:absolute;inset:0;touch-action:pan-y}\n#graphMessage,#retryHistory{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);padding:5px 10px;background:#fffffff2;border-radius:8px;text-align:center}\n#graphMessage{color:var(--sub);width:max-content;max-width:100%}\n#retryHistory{top:68%}\n.chartFoot{margin-top:2px;gap:0}\n.chartFoot small{font-size:.74rem}\n.control{grid-area:control}\n.pair{color:var(--sub);font-size:.855rem;gap:8px;padding:6px 0}\n.pair b{color:var(--ink);text-align:right;font-weight:550}\n.pair span{flex:none;max-width:55%}\n.control .line{min-height:36px}\n.control .line h2{flex:1}\n#pauseNote{display:block;margin-top:10px}\n.controlActions{gap:10px}\n.controlActions button{flex:1 0 auto;padding-inline:7px}\n.controlActions .primary{flex-grow:1.35}\n#diagnostics{margin-top:14px;border-top:1px solid var(--line)}\nsummary{padding:11px 0;min-height:44px;color:var(--sub);font-size:.84rem;font-weight:500}\n#diagnosticRows .pair{align-items:start;font-size:.8rem}\n#diagnosticRows .pair b{font-weight:400}\n.pill{display:inline-flex;align-items:center;gap:5px;background:var(--soft);color:#106958;padding:4px 9px;border-radius:7px;font-size:.78rem;justify-self:start;line-height:1.5}\n.pill.warn{background:var(--amber);color:var(--warn)}\n.pill.neutral{background:#f2f4f2;color:var(--sub)}\n.roomPanel{grid-area:rooms;align-self:stretch;padding:15px 0 8px}\n.roomPanel .line{padding:0 var(--pad) 12px}\n#add{color:var(--teal);font-size:.825rem}\n.roomGrid{display:grid;grid-template-columns:minmax(58px,1.14fr) 1fr .87fr 1fr 1.3fr 1.1fr 1.3rem;align-items:center;column-gap:5px;text-align:left;justify-content:stretch}\n.titles{padding:11px var(--pad) 11px var(--pad);color:var(--sub);font-size:.76rem;background:#f8faf8}\n.roomLine{display:flex;align-items:center;padding:0 var(--pad);border-top:1px solid #edf0ed}\n.selectRoom svg{color:var(--sub)}\n.selectRoom{flex:1;padding:9px 0;min-height:56px;border:0;background:transparent;font-size:.86rem}\n.selectRoom small{display:none}\n\n.roomLine .pill{font-size:.74rem;padding:4px 6px}\n.energy{grid-area:energy;align-self:stretch;display:flex;flex-direction:column}\n.energy strong{font-size:1.5rem;display:block;margin-block:13px 8px}\n#bars{display:flex;flex:1;gap:5px;min-height:120px;margin:4px -6px 14px}\n.bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:end;gap:5px;color:var(--sub);font-size:.67rem}\n.bar>div{position:relative;width:min(60%,24px);flex:1;min-height:48px}\n.bar i{position:absolute;width:100%;bottom:0;border-radius:4px 4px 1px 1px;background:#a0cdc1}\n.bar:last-child{color:var(--teal);font-weight:600}\n.bar:last-child i{background:var(--teal)}\n.energy small{font-size:.745rem}\n#weekInfo{font-weight:550;color:var(--ink);margin-bottom:3px}\nfooter{text-align:center;padding:17px 0;font-size:.75rem}\n\n/* Configuration and the exportable decision history */\ndialog{width:min(680px,96%);max-width:96%;max-height:90dvh;padding:0;overscroll-behavior:contain}\ndialog::backdrop{background:rgba(21,39,37,.36)}\n:host:has(dialog[open]){overflow:hidden}\n#form{padding:0 var(--pad)}\n.close{border:0;width:44px;font-size:1.45rem}\n#form>.line:first-child,.saveActions{position:sticky;top:0;background:var(--card);padding-block:8px;z-index:1;border-bottom:1px solid var(--line)}\n.saveActions{top:auto;bottom:0;border-top:1px solid var(--line);border-bottom:0}\n.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0}\nlabel{display:block;font-size:.875rem}\ninput,select{display:block;width:100%;margin-top:5px;min-width:0;accent-color:var(--teal);text-overflow:ellipsis}\n#roomPick{margin:0;width:auto}\ninput[type=range]{margin:0;padding:0}\ninput[type=checkbox]{width:18px;min-height:18px;flex:none;margin:0}\n.check,.source{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}\n.check{margin:8px 0}\n#form details{margin-top:16px;padding:5px 0;border-block:1px solid var(--line)}\n#form summary{color:var(--ink);font-weight:600}\n#presets{display:flex;margin-top:10px;gap:8px;flex-wrap:wrap}\nfieldset{min-width:0;border:1px solid var(--line);border-radius:10px;margin:14px 0;padding:12px}\nlegend{font-weight:600}\n#sources{max-height:200px;overflow:auto;margin-bottom:6px}\n.source{padding:8px 4px}\n.source:has(input:checked){background:var(--soft)}\n.source small{display:block;font-size:.75rem}\n#timeline{display:none}\n.scroll{max-height:44dvh;overflow:auto}\ntable{border-collapse:collapse;font-size:.8rem;width:100%;table-layout:fixed}\ntd,th{text-align:left;padding:9px 5px;border-bottom:1px solid var(--line);vertical-align:top}\nth{position:sticky;top:0;background:#f5f8f6}\ntd:nth-last-child(-n+2),th:nth-last-child(-n+2){white-space:pre-line;width:24%}\n@media(max-width:1370px){\n  :host{--gap:16px;--pad:18px}\n  main{padding-inline:calc(var(--rail) + 24px) 24px}\n  .layout{grid-template-columns:minmax(0,2.4fr) minmax(286px,1fr)}\n}\n@media(max-width:1200px) and (min-width:961px){\n  :host{--rail:76px}\n  .brand{font-size:0;gap:0;justify-content:center;padding:10px 0}\n  .nav a{flex-direction:column;font-size:.74rem;gap:5px;padding:8px 0}\n  .brandFoot{display:none}\n  .nav a svg{width:22px;height:22px}\n\n}\n@media(max-width:1080px){\n  :host{--pad:16px;--gap:14px}\n  .kpis svg{width:28px;height:28px;right:12px;top:14px;padding:5px}\n  .roomLine{padding-inline:12px}\n  .titles{padding-inline:12px}\n  .roomGrid{font-size:.8rem}\n  .titles{font-size:.71rem}\n}\n@media(max-width:960px){\n  :host{--rail:0px;--gap:12px;scroll-padding-top:12px;scroll-padding-bottom:90px}\n  aside{display:contents}\n  .brand,.brandFoot{display:none}\n  .nav{position:fixed;z-index:3;inset:auto 0 0;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;margin:0;\n    padding:5px max(10px,env(safe-area-inset-right)) calc(5px + env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));border-top:1px solid var(--line);background:white}\n  .nav a{flex-direction:column;gap:3px;justify-content:center;min-height:52px;font-size:.76rem;padding:4px 1px}\n  .nav a[aria-current]{background:var(--soft)}\n  .nav a svg{width:21px;height:21px}\n  main{padding:18px max(16px,env(safe-area-inset-right)) calc(74px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}\n  header{gap:8px;margin-bottom:16px}\n  h1{font-size:1.5rem}\n  h2{font-size:1.02rem}\n  strong{font-size:1.65rem}\n  .kpis small{font-size:.73rem}\n  .tabs button{min-width:44px;min-height:44px;padding-inline:10px}\n  .layout{grid-template-columns:minmax(0,1.9fr) minmax(254px,1fr);grid-template-areas:\"trend control\" \"rooms rooms\" \"energy energy\"}\n  .bar{font-size:.74rem}\n  .bar>div{width:min(65%,38px)}\n  .fields input,.fields select{font-size:1rem}\n  #roomPick{font-size:1rem}\n}\n@media(max-width:760px){\n  .layout{grid-template-columns:minmax(0,1fr);grid-template-areas:\"trend\" \"control\" \"rooms\" \"energy\"}\n  .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}\n  .kpis article{padding:14px;gap:3px}\n  .kpis article>[data-icon]{font-size:.82rem;padding-right:26px}\n  .kpis svg{width:24px;height:24px;padding:3px;right:11px;top:12px;border-radius:6px}\n  .kpis strong{font-size:1.67rem}\n  .tools{gap:5px}\n  #pause{padding-inline:12px}\n  .control .line{min-height:30px}\n\n  .pair{font-size:.82rem}\n\n  .graph .line{gap:7px}\n  #roomPick{padding:6px;min-width:70px;max-width:34%}\n  .tabs{padding:0}\n  .tabs button[aria-pressed=true]{box-shadow:inset 0 0 0 1px #dbe4df}\n  .legend{font-size:.72rem;gap:12px;margin:10px 0 14px}\n  .legend span:before{width:14px}\n  .plot{min-height:178px}\n  .chartFoot{gap:0}\n  .chartFoot .text{font-size:.8rem}\n  .chartFoot small{flex:1}\n  .titles{display:none}\n  .roomPanel{padding-top:10px}\n  .roomPanel .line{padding-bottom:8px}\n  .roomLine{padding:0}\n\n  .selectRoom{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));row-gap:9px;column-gap:5px;padding:12px var(--pad) 14px}\n  .selectRoom b{font-size:.96rem;grid-area:1/1/2/3;max-width:100%}\n\n  .selectRoom small{font-size:.68rem;display:block;margin-bottom:3px;font-weight:400}\n  .selectRoom>span:not(.pill){grid-row:2;font-size:.86rem;align-self:start}\n  .roomLine .pill{grid-area:1/3/2/5;justify-self:end;margin-right:24px;font-size:.72rem;max-width:calc(100% - 24px)}\n  .selectRoom>span:nth-child(5){text-align:right}\n  .fields{grid-template-columns:1fr}\n  .scroll{display:none}\n  #timeline{display:block}\n  .selectRoom svg{grid-area:1/4/2/5;justify-self:end}\n  .selectRoom>span:not(.pill){grid-row:2}\n  #logs .line{align-items:center}\n}\n@media(max-width:590px){\n  header{display:grid;grid-template-columns:1fr auto;position:relative;padding-bottom:27px}\n  h1{font-size:1.42rem}\n  .subhead{position:absolute;bottom:0;left:0;gap:7px;font-size:.73rem}\n  #stamp:not(:first-child){padding-left:7px}\n  .connection{position:absolute;bottom:0;right:0;font-size:.73rem;gap:5px}\n  .nav a{font-size:.72rem}\n  #todayEco em{font-size:.69rem}\n  .kpis article{padding:13px}\n  .kpis small{font-size:.71rem}\n  .energy strong{font-size:1.32rem}\n  .bar{font-size:.66rem}\n  #bars{margin-inline:-4px}\n  .graph{padding-bottom:6px}\n  dialog{width:100%;max-width:100%;max-height:94dvh;margin:auto 0 0;border-radius:18px 18px 0 0}\n\n  .saveActions{padding-bottom:calc(8px + env(safe-area-inset-bottom))}\n}\n@media(max-width:370px){\n  :host{--pad:12px}\n  .kpis article{padding:11px}\n  .kpis svg{display:none}\n  .kpis article>[data-icon]{padding:0}\n  .kpis strong{font-size:1.48rem}\n  #todayEco em{font-size:.63rem}\n  .subhead,.connection{font-size:.67rem}\n  .tabs button{padding-inline:5px}\n  .graph .line{gap:5px}\n  .legend{gap:6px}\n  #roomPick{max-width:29%;font-size:.875rem}\n  .selectRoom>span:not(.pill){font-size:.77rem}\n  .selectRoom small{font-size:.64rem}\n  .bar{font-size:.61rem}\n}\n@media(max-height:460px){\n  .nav a{flex-direction:row;min-height:44px}\n  dialog{max-height:98dvh}\n  #form>.line:first-child{position:static}\n}\n\n/* A single navigation destination per workflow. */\n#title:focus{outline:none}\n#more{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:var(--gap);align-items:start}\n#more .panel:nth-child(2){grid-area:1/2/3/3}\n#more h2{margin-bottom:16px}\n#more h3{margin:12px 0 4px}\n#more p{color:var(--sub);line-height:1.8}\n.switchLine,.roomHead,.roomHead>div{display:flex;align-items:center;justify-content:space-between;gap:15px}\n.switchLine button{flex:none}\n#pause{color:var(--teal);border-color:var(--teal)}\n#pause.resume{background:var(--teal);color:white}\n#serviceInfo .pair,#statusRows .pair,#equipment .pair{padding:10px 0;border-bottom:1px solid var(--line)}\n#serviceInfo .pair:last-child,#statusRows .pair:last-child,#equipment .pair:last-child{border:0}\n#overview:not([data-page=overview]) :is(.kpis,.roomPanel,.statusPanel),\n#overview:not([data-page=room]) :is(.control,.detailPanel),\n#overview:not([data-page=trends]) #logs,\n#overview[data-page=room] .graph{display:none}\n.statusPanel{grid-area:control;align-self:stretch;display:flex;flex-direction:column}\n#statusRows{flex:1;display:grid;margin:10px 0}\n#statusNote{font-size:.77rem}\n[data-page=trends] .layout{grid-template-areas:\"trend energy\" \"logs logs\"}\n#logs{grid-area:logs}\n#logNote,#noLog{margin:10px 0}\n[data-page=room] .layout{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);grid-template-areas:\"control detail\" \"energy detail\"}\n.detailPanel{grid-area:detail}\n#equipment{margin-top:14px}\n#equipment b,#timeline b{white-space:pre-line}\n.roomHead>div{flex-direction:column;gap:3px}\n.roomHead h2{font-size:1.35rem;text-align:center}\n.roomHead button{border-color:var(--line);border-radius:50%}\n#current{display:grid;grid-template-columns:1fr 1fr;margin:20px 0;gap:12px}\n#current>div{background:#f7f9f7;border-radius:10px;padding:16px}\n#current span{display:flex;gap:6px;color:var(--sub);align-items:center;font-size:.875rem}\n#current svg{color:var(--teal);width:1.12rem}\n#current b{display:block;font-size:1.55rem;margin-top:6px;letter-spacing:-.03em}\n.controlActions{border-top:1px solid var(--line);margin-top:16px;padding-top:16px}\n#timeline details{border-top:1px solid var(--line)}\n#timeline summary{display:flex;align-items:center;gap:9px;justify-content:space-between;padding:14px 0}\n#timeline summary:after{content:\"＋\";color:var(--teal)}\n#timeline details[open] summary:after{content:\"−\"}\n#timeline summary b{color:var(--teal)}\n#timeline .pair{align-items:start;font-size:.83rem}\n#switchCard{touch-action:pan-y pinch-zoom}\n#switchCard button{touch-action:manipulation}\n@media(max-width:960px){\n  [data-page=overview] .layout{grid-template-areas:\"trend control\" \"rooms rooms\" \"energy energy\"}\n  [data-page=trends] .layout{grid-template-areas:\"trend trend\" \"energy energy\" \"logs logs\"}\n  .energy .bar i{min-width:8px}\n  #current>div{padding:12px}\n}\n@media(max-width:760px){\n  [data-page=overview] .layout{grid-template-areas:\"trend\" \"rooms\" \"control\" \"energy\"}\n  [data-page=trends] .layout{grid-template-areas:\"trend\" \"logs\" \"energy\"}\n  [data-page=room] .layout{grid-template-columns:minmax(0,1fr);grid-template-areas:\"control\" \"detail\" \"energy\"}\n  #more{grid-template-columns:minmax(0,1fr)}\n  #more .panel:nth-child(2){grid-area:auto}\n  .switchLine{align-items:stretch;flex-direction:column}\n  #current{gap:9px;margin:16px 0}\n  #current span{font-size:.78rem}\n  #current b{font-size:1.32rem}\n  #timeline{max-height:62dvh;overflow:auto}\n  #logs .line h2{font-size:.96rem}\n  #download{font-size:.78rem;padding:6px 9px}\n  #download svg{width:1rem}\n  .roomHead h2{font-size:1.16rem}\n  .statusPanel .pair{padding-block:7px}\n}\n@media(max-width:590px){\n  header{padding-bottom:0;grid-template-columns:minmax(0,1fr) auto}\n  .tools{gap:2px;align-self:start}\n  .connection,.subhead{position:static}\n  .subhead{margin-right:-110px;gap:9px;max-width:calc(100vw - 36px)}\n  .tools .icon{margin-right:-8px}\n  .connection{font-size:.76rem}\n  .kpis article{padding:13px}\n  .kpis article>[data-icon]{padding-right:0;gap:6px}\n  .kpis svg{position:static;width:17px;height:17px;background:transparent;padding:0;display:block}\n}\n@media(max-width:370px){\n  #current>div,.kpis article{padding:10px}\n  #current b{font-size:1.14rem}\n  #current span,.kpis article>[data-icon]{font-size:.73rem}\n  .kpis small{font-size:.67rem}\n  #download svg{display:none}\n  #current{gap:6px}\n}\n\n#previewRoom{color:var(--teal);font-size:.9rem;font-weight:600;max-width:40%}\n[data-page=overview] #roomPick,[data-page=trends] #previewRoom{display:none}\n#form{scroll-padding-block:68px 110px}\n#edit{scroll-padding-block:72px 112px}\n.saveActions{display:block}\n#error{margin-bottom:6px}\n#switchCard .roomHead button,#form .close{min-width:44px}\n#switchCard .roomHead button:disabled{opacity:.42}\n#timeline summary:focus-visible{outline-offset:-2px}\n.nav a:focus-visible{outline-offset:-1px}\n#logs .scroll{scrollbar-gutter:stable}\n#statusRows .pair,#equipment .pair{gap:12px}\n@media(max-width:960px){\n  .tabs button{min-width:44px}\n  #more h3{margin-top:0}\n  .help h3:not(:first-child){margin-top:15px}\n}\n@media(max-width:590px){\n  dialog#edit{position:fixed;inset:auto 0 0}\n  #form>.line:first-child{top:0}\n  #form .fields>label{min-height:66px}\n  .saveActions{bottom:0;position:sticky}\n  #form label{font-size:.92rem}\n  #form input:not([type=checkbox]),#form select{font-size:1rem}\n  #current b{font-variant-numeric:tabular-nums}\n}\n@media(max-width:375px){\n  .fields{grid-template-columns:minmax(0,1fr)}\n  #form .saveActions button{font-size:.85rem;padding-inline:10px}\n  #equipment .pair{display:grid;gap:3px}\n  #equipment .pair span{max-width:none}\n  #equipment .pair b{text-align:left}\n}\n@media(max-height:375px){\n  #form>.line:first-child{position:static}\n  .saveActions{padding-block:3px}\n  #error{font-size:.78rem;padding:4px 7px;max-height:4.5em;overflow:auto}\n}\n\n#form>.line:first-child,.saveActions{margin-inline:calc(-1 * var(--pad));padding-inline:var(--pad)}\n#form>.line:first-child{padding-top:10px}\n#form input,#form select{scroll-margin-block:18px}\n#logs th:nth-child(6){width:10%}\n#current b,.kpis strong{overflow-wrap:normal}\n.brandFoot span{line-height:1.4}\n#title{min-width:0}\n@media(max-width:760px){\n  #form>.line:first-child,.saveActions{padding-inline:var(--pad)}\n  .saveActions{padding-bottom:max(10px,env(safe-area-inset-bottom))}\n  #current b,.kpis strong{overflow-wrap:anywhere}\n}\n@media(max-width:590px){\n  .subhead{margin-right:0;max-width:none}\n  header>div:first-child{display:contents}\n  header{grid-template-columns:minmax(0,1fr) auto;gap:0 4px}\n  h1{grid-area:1/1}\n  .subhead{grid-area:2/1/3/3;margin-top:1px}\n  .tools{grid-area:1/2}\n}\n\n/* Minimal Warm, from the user-supplied Lovelace design package. */\n:host{--bg:#F8F7F4;--card:#FFFFFF;--ink:#1F2429;--sub:#666A71;--teal:#4D6C89;\n  --brand-accent:#5B7B9A;--soft:#EDF2F6;--line:#E9E6E0;--warn:#85513E;--amber:#F5EBE5;--pad:20px;--radius:18px}\n.panel,.kpis article,dialog{border:0;box-shadow:none}\nbutton,input,select{border-color:var(--line)}\naside{background:var(--bg);border:0}\n:focus-visible{outline-color:var(--teal)}\n.brand span,button.primary{background:var(--teal);color:#fff}\nbutton.primary:enabled:hover{background:#3B5874;color:#fff}\nbutton:enabled:hover,a:hover,.source:hover{color:#38536E;background:var(--soft)}\n.panel,.kpis article{padding:var(--pad)}\n.kpis article:first-child strong{font-size:clamp(2.35rem,4vw,3.25rem);font-weight:350;line-height:1}\n#roomDots{display:flex;max-width:min(100%,270px);justify-content:center;flex-wrap:wrap;gap:2px}\n#roomDots button{position:relative;border:0;background:none;width:44px;height:44px;min-width:44px;padding:0}\n#roomDots button:before{content:\"\";width:7px;height:7px;border-radius:100%;background:#A7ABAE}\n#roomDots button[aria-pressed=true]:before{background:var(--teal);width:10px;height:10px}\n.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n#current{grid-template-columns:repeat(3,minmax(0,1fr));text-align:center}\n#current>div{background:none;border:none;padding:7px 4px;justify-items:center}\n#current>div:first-child,#current>div:last-child{grid-column:1/-1}\n#current>div:first-child b{font-weight:350;font-size:clamp(2.75rem,4vw,3.25rem);line-height:1.15}\n#current>div>span{justify-content:center;text-align:center}\n#first:not([hidden]) #firstTitle,#first:not([hidden]) #firstInfo{margin-inline:auto}\n#first:not(:has(#retry:not([hidden]))) p:after{content:\"\";display:block;width:min(260px,80%);height:4px;margin:16px auto;border-radius:99px;\n background:#E6E5E1;animation:placeholderFade 2s ease-in-out infinite}\n@keyframes placeholderFade{50%{opacity:.45}}\n@media(prefers-reduced-motion:reduce){#first p:after{animation:none!important}}\n#bars i{width:min(12px,65%);margin-inline:auto;background:#E6E5E1}\n#bars .today i{background:var(--brand-accent)}\n.stepper{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:2px;align-items:center}\n.stepper button{height:44px;padding:0}\n.stepper input{text-align:center}\n#confirmRemove{width:min(calc(100% - 32px),440px);inset:0;margin:auto;padding:24px;border:0;border-radius:18px}\n#confirmRemove p{color:var(--sub);margin-block:12px 20px}\n#confirmDelete{color:#883C30}\n@media(max-width:760px){\n main{padding-left:20px;padding-right:20px}\n .kpis{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:#fff;border-radius:18px;padding:12px}\n .kpis article{padding:5px;background:transparent}\n .kpis article:first-child{grid-column:1/-1;padding-block:10px}\n .kpis article:first-child strong{font-size:3rem}\n .kpis article:not(:first-child) strong{font-size:1.25rem}\n .kpis article>[data-icon]{padding:0;font-size:.72rem}\n .kpis svg{width:14px;height:14px}\n .kpis article:not(:first-child) small{font-size:.65rem}\n .panel{padding:18px}\n .layout{gap:24px}\n #roomDots{max-width:min(100%,226px)}\n #brand{font-size:1rem}\n #current{column-gap:2px}\n #current>div>span{font-size:.7rem}\n .plot{min-height:160px}\n}\n@media(max-width:375px){\n #form .fields{grid-template-columns:minmax(0,1fr)}\n #form .fields>label{border-bottom:.5px solid var(--line);padding-bottom:8px}\n .kpis{padding:8px}\n .kpis article>[data-icon]{gap:4px}\n}\n#goalLegend:before{border-top:1.2px dashed #777B82}\n.legend span:before{border-top-width:1.5px;border-top-color:var(--brand-accent)}\n#bars .bar:last-child i{background:var(--brand-accent)}\n.roomSummary{display:none}\n@media(max-width:760px){\n .selectRoom{grid-template-columns:minmax(0,1fr) auto 18px;gap:3px 8px;min-height:64px;padding:8px 4px}\n .selectRoom>b:first-child{grid-area:1/1;margin:0}\n .selectRoom>span:nth-child(2){grid-area:1/2/3/3;margin:0;padding:0;align-self:center;justify-self:end}\n .selectRoom>span:nth-child(2)>small{display:none}\n .selectRoom>span:nth-child(2)>span{font-size:1.5rem;line-height:1.2;font-weight:400}\n .selectRoom>span:nth-child(n+3):nth-child(-n+6){display:none}\n .selectRoom>svg{grid-area:1/3/3/4;align-self:center;margin:0}\n .selectRoom .roomSummary{display:block;grid-area:2/1;font-size:.73rem;color:var(--sub)}\n}\n#energy,.statusPanel .line{position:relative}\n.nativePreparing{position:absolute;inset-inline:0;visibility:hidden;pointer-events:none}\n#nativeBars{min-width:0}\n#nativeBars{max-width:100%;overflow:clip}\n#nativeBars.nativePreparing{inset-inline:var(--pad)}\n.nativeBarLabels{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center;color:var(--sub);font-size:.64rem}\n.nativeBarLabels>span{display:grid;gap:3px}\n.nativeBarLabels>span:last-child{color:var(--teal)}\n/* Setup and schedules */\n.helper,#trial{padding:12px 14px;border-radius:12px;background:var(--soft,#edf2f7);font-size:.88rem;color:var(--ink);line-height:1.65}\n#capability{grid-column:1/-1;white-space:pre-line}\n#guide,#trial,#temporary,#report,#includeManual,#form>label,#more details{margin-top:12px}\n#trial button{margin-top:8px;width:100%}\n#temporary,#schedule{border-block:1px solid var(--line)}\n#temporary button{flex:1 1 auto}\n#temporaryInfo{overflow-wrap:anywhere}\n#slots fieldset{margin:10px 0;padding:12px}\n#slots .days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:8px 0}\n@media(max-width:460px){#slots .days{grid-template-columns:repeat(4,1fr)}}\n#slots .days button{min-width:44px;min-height:44px;padding:5px;flex:auto}\n#slots .days [aria-pressed=true]{background:var(--brand-accent);color:white}\n#slots .fields{margin-bottom:0}\n#copyFrom{flex:1}\n#copyPlan{flex-shrink:0}\n#schedule>.line{margin-top:12px}\n#addSlot{margin:10px 0}\n#edit .fields select,#edit>form>label select{max-width:100%}\n#edit #includeManual{margin:0}\n#changes .pair{font-size:.85rem}\n#advanced nav{flex-wrap:wrap}\n#advanced nav button{flex:auto}\n#more .language{min-width:84px}\n\n#preferences>label{margin-top:12px}\n#guide{margin-bottom:12px}\n#binding:only-child,#binding>label:last-child{grid-column:1/-1}\n#binding:not([hidden])+#preferences .fields:first-child{margin-top:0}\n#edit .saveActions>.line{justify-content:space-between}\n#edit .saveActions>.line>.primary{margin-left:auto}\n\n#discovery{margin-bottom:var(--gap);scroll-margin-block-start:90px}\n#discovery p,#scanStatus{margin-block:10px;color:var(--sub);line-height:1.6}\n#scanStatus,.matchDevice small,.matchHead small{font-size:.83rem}\n#matches{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin:16px 0}\n.match{border:1px solid var(--line);border-radius:12px;padding:8px 14px 14px;min-width:0}\n.matchHead{display:flex;align-items:center;gap:10px;min-height:44px;margin-bottom:6px;border-bottom:1px solid var(--line);cursor:pointer}\n.matchHead b,.matchDevice span{overflow-wrap:anywhere}\n.matchHead small{margin-left:auto;text-align:right;flex:none;color:var(--sub)}\n.match:has(:checked){background:var(--soft,#f2f6fa);border-color:var(--teal)}\n.matchDevice{display:grid;grid-template-columns:minmax(64px,43%) minmax(0,1fr);align-items:center;gap:10px;line-height:1.5;padding-top:6px;font-size:.91rem}\n.matchDevice span{text-align:right}\n.matchDevice select{grid-column:1/-1;margin:0}\n#discovery button,#showScan,.matchDevice select{min-height:44px}\n#importRooms{margin-left:auto}\n#empty.panel{padding:var(--pad);text-align:left}\n#empty.panel p,#empty.panel button{margin:8px 0}\n@media(max-width:600px){#importRooms{width:100%;justify-content:center}.matchDevice select{font-size:1rem}}\n\n#verifiedDays{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px;font-size:.735rem;margin-bottom:12px;overflow-wrap:anywhere}\n#energy h3{font-size:.9rem;margin:12px 0 0}\n#todayVerified{color:var(--ink);font-weight:600}\n\n.ecoKpi #todayVerified{font-size:1.04rem;line-height:1.3}\n.ecoKpi .verifiedLabel{padding-top:5px}\n@media(max-width:760px){\n  .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}\n  .kpis .ecoKpi{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto auto auto;gap:5px 12px;border-top:1px solid var(--line);padding-top:10px;align-items:start}\n  .ecoKpi>span{grid-area:1/1;align-self:start}\n  .ecoKpi #todayEco{grid-area:2/1;white-space:nowrap}\n  .ecoKpi #todayCoverage{grid-area:3/1}\n  .ecoKpi #todayVerifiedCoverage{grid-area:3/2}\n  .ecoKpi .verifiedLabel{grid-area:1/2;font-size:.72rem!important;padding:0}\n  .ecoKpi #todayVerified{grid-area:2/2;font-size:1.25rem;white-space:nowrap}\n}\n\n:host{display:block;position:relative;min-height:280px;color:var(--ink);background:var(--bg);}\naside{position:sticky;top:0;width:100%;padding:8px 20px;border:0;background:var(--bg);display:block;}\naside .brand,aside .brandFoot{display:none;}\naside .nav{display:flex;margin:0;justify-content:center;gap:8px;}\nmain{padding-inline:20px;}\n@media(max-width:760px){\n aside{position:fixed;top:auto;bottom:0;z-index:3;border:0;padding-bottom:max(8px,env(safe-area-inset-bottom));}\n aside .nav{display:grid;}\n main{padding-bottom:calc(86px + env(safe-area-inset-bottom));}\n}\n";
const ROOM_HTML="\n<aside>\n  <div class=\"brand\"><span data-icon=\"home\"></span>家庭环境</div>\n  <nav class=\"nav\" aria-label=\"主导航\">\n    <a href=\"#overview\" data-icon=\"grid\" aria-label=\"全屋\" aria-current=\"page\">全屋</a>\n    <a href=\"#trends\" data-icon=\"trend\" aria-label=\"趋势\">趋势</a>\n    <a href=\"#more\" data-icon=\"more\" aria-label=\"更多\">更多</a>\n  </nav>\n  <div class=\"brandFoot\"><span data-icon=\"ha\">Home Assistant</span><small>家庭环境控制 · 2.0.2</small></div>\n</aside>\n<main id=\"overview\" data-page=\"overview\">\n<header>\n  <div><h1 id=\"title\" tabindex=\"-1\">全屋环境</h1><div class=\"subhead\"><b id=\"channel\">正式版</b><span id=\"date\"></span><span id=\"stamp\" title=\"HA 当地时间\">等待首次采样</span></div></div>\n  <div class=\"tools\">\n    <span class=\"connection\" id=\"connection\" role=\"status\">正在连接</span>\n    <button id=\"refresh\" hidden class=\"icon\" data-icon=\"refresh\" aria-label=\"重新读取状态\" title=\"重新读取状态\"></button>\n  </div>\n</header>\n<div class=\"notice\" id=\"alert\" role=\"alert\" hidden></div>\n<div class=\"notice\" id=\"writeError\" role=\"alert\" hidden></div>\n<div class=\"notice\" id=\"inflight\" role=\"status\" hidden></div>\n<div id=\"first\" class=\"panel\"><h2 id=\"firstTitle\">正在读取房间状态</h2><p id=\"firstInfo\">等待应用返回首次数据…</p><button id=\"retry\" hidden data-icon=\"refresh\">重新连接</button></div>\n<section id=\"discovery\" class=\"panel\" hidden>\n  <div class=\"line\"><h2>从 HA 导入房间</h2><button type=\"button\" id=\"rescan\" data-icon=\"refresh\">重新扫描</button></div>\n  <p>按 HA 区域匹配设备。仅导入勾选的房间，先观察，不控制空调。</p>\n  <small>温度计放在实际活动高度：坐姿约 0.6–0.8 米、站姿约 1.0–1.2 米、床边约 0.5–0.8 米。避开空调直吹、阳光、窗边和热源。多只温度计先在同一地点对比；移动同一温度计后也请暂停控制、重新观察与校准。</small>\n  <div class=\"line\"><div id=\"scanStatus\" role=\"status\"></div>\n  <div id=\"scanLimit\" class=\"notice\" role=\"status\" hidden></div>\n  <button type=\"button\" class=\"primary\" id=\"importRooms\" hidden disabled>一键导入</button></div>\n  <div id=\"matches\"></div>\n</section>\n<section id=\"empty\" class=\"panel\" hidden><div class=\"line\"><h2>手动绑定</h2><button class=\"language\" type=\"button\">English</button></div>\n<p id=\"precheck\"></p><button id=\"begin\">手动添加房间</button></section>\n<section id=\"more\" hidden>\n  <div class=\"panel\"><div class=\"line\"><h2>偏好设置</h2><button class=\"language\" type=\"button\">English</button></div><p>显示单位跟随 HA。历史导出和 PI 参数使用摄氏度。</p><button id=\"report\" type=\"button\">导出脱敏诊断</button><details><summary>最近的设置变更</summary><div id=\"changes\"></div></details></div>\n  <div class=\"panel\"><h2>全屋控制</h2>\n    <div class=\"switchLine\"><div><h3 id=\"globalState\"></h3><b>此按钮只控制正式版。恢复前请确认测试版已暂停。</b><p>从旧版原位升级后，全屋自动暂停，每房进入观察；请检查设备绑定与温控建议，再恢复全屋并逐房启用。正式版不自动开关机。暂停不会主动关闭空调。已发出的指令仍可能生效；恢复后只调控已启用且通过观察复核的房间。</p></div>\n      <button id=\"pause\" disabled><span data-icon=\"pause\"></span><span id=\"pauseText\">全部暂停</span></button>\n    </div>\n  </div>\n  <div class=\"panel\"><h2>运行信息</h2><div id=\"serviceInfo\"></div></div>\n  <div class=\"panel help\"><div class=\"line\"><h2>房间管理</h2><button id=\"add\" data-icon=\"plus\" disabled>添加房间</button></div><button id=\"showScan\" hidden>从 HA 导入房间</button><h3>控制说明</h3>\n    <h3>温度与湿度</h3><p>以独立温度计为准。生效目标包含节电调整，空调回报设温是设备当前报告的设定值。湿度仅监测。开启体感补偿后可用湿度参与 PI，缺失时按温度调节。</p>\n    <h3>手动操作</h3><p>使用遥控器前先暂停对应房间。只想自行调风时，在房间设置中关闭智能调风。</p>\n    <h3>节能策略运行时长</h3><p>统计无人节能目标实际放宽且有效调控的时间。待回读或单一请求隔离不一定停止策略。缺测、暂停和重启不补算。旧策略历史未知。</p><h3>HA 回读验证设温时长</h3><p>仅统计 HA 回读设温相对同状态舒适设温参考方向性降低需求且连续核验的区间。不是设备物理确认、压缩机运行时间或实测省电量。各房间时长相加，按 HA 日期跨日拆分。</p>\n  </div>\n</section>\n<div id=\"dashboard\" hidden>\n  <div id=\"globalNotice\" class=\"notice\" hidden>全屋已暂停，前往「更多」可恢复。</div>\n  <div class=\"kpis\">\n    <article><span data-icon=\"temp\">平均室温</span><strong id=\"tempAvg\">—</strong><small id=\"tempCount\"></small></article>\n    <article><span data-icon=\"drop\">平均湿度</span><strong id=\"rhAvg\">—</strong><small id=\"rhCount\"></small></article>\n    <article><span data-icon=\"rooms\">已启用房间</span><strong id=\"counts\">—</strong><small id=\"running\"></small></article>\n    <article class=\"ecoKpi\"><span data-icon=\"leaf\">今日节能策略运行时长</span><strong id=\"todayEco\">—</strong><small id=\"todayCoverage\"></small><small class=\"verifiedLabel\">今日 HA 回读验证设温时长</small><strong id=\"todayVerified\">—</strong><small id=\"todayVerifiedCoverage\"></small></article>\n  </div>\n  <div class=\"layout\">\n    <section class=\"panel statusPanel\">\n      <div class=\"line\"><h2>调控状态</h2><span id=\"statusFlag\" class=\"pill\"></span><div id=\"nativeStatus\" hidden inert aria-hidden=\"true\"></div></div>\n      <div id=\"statusRows\"></div>\n      <small id=\"statusNote\"></small>\n    </section>\n    <section class=\"panel graph\" id=\"chartPanel\">\n      <div class=\"line\">\n        <h2>环境趋势</h2>\n        <span id=\"previewRoom\"></span><select id=\"roomPick\" aria-label=\"趋势房间\"></select>\n        <div class=\"tabs\" aria-label=\"趋势指标\" role=\"group\">\n          <button id=\"showTemp\" aria-pressed=\"true\">温度</button><button id=\"showRh\" aria-pressed=\"false\">湿度</button>\n        </div>\n      </div>\n      <div class=\"legend\"><span id=\"legend\">实测室温</span><span id=\"goalLegend\">生效目标</span><small>近 24 小时</small></div>\n      <div class=\"plot\"><canvas id=\"trend\" role=\"img\" tabindex=\"0\" aria-label=\"近 24 小时趋势，左右方向键逐条查看\"></canvas>\n      <div id=\"graphMessage\" hidden></div><button id=\"retryHistory\" hidden>重新读取</button></div>\n      <div class=\"chartFoot\"><small id=\"chartTime\" aria-live=\"polite\">HA 当地时间</small><small id=\"lastPoint\"></small></div>\n    </section>\n    <section class=\"panel control\" id=\"control\">\n      <div id=\"switchCard\" role=\"region\" aria-roledescription=\"轮播\" aria-label=\"房间切换\">\n        <div class=\"roomHead\">\n          <button id=\"prev\" class=\"icon\" data-icon=\"prev\" aria-label=\"上一间\"></button>\n          <div aria-live=\"polite\" aria-atomic=\"true\"><h2 id=\"roomTitle\"></h2><small id=\"position\" class=\"sr-only\"></small><div id=\"roomDots\" role=\"group\" aria-label=\"切换房间\"></div></div>\n          <button id=\"next\" class=\"icon\" data-icon=\"next\" aria-label=\"下一间\"></button>\n        </div>\n        <div id=\"current\"></div>\n        <div class=\"line roomStatus\"><span id=\"roomFlag\" class=\"pill\"></span><span id=\"sampleAt\" class=\"muted\"></span></div>\n      </div>\n      <div class=\"controlActions\"><button id=\"settings\" data-icon=\"gear\">房间设置</button><button id=\"toggle\" class=\"primary\" aria-describedby=\"pauseNote\"></button></div>\n      <div id=\"trial\" hidden><p id=\"advice\"></p><p>启用前请先暂停测试版对同一空调的控制，等在途指令完成。</p><button class=\"primary roomAction\" id=\"activate\">启用自动控制</button></div>\n      <details id=\"temporary\"><summary>临时调整</summary>\n        <p id=\"temporaryInfo\" class=\"muted\"></p>\n        <div class=\"fields\"><label>持续时间<select id=\"until\"><option value=\"30\">30 分钟</option><option value=\"120\">2 小时</option><option value=\"next\">到下一计划</option><option value=\"clock\">到指定时间（HA）</option><option value=\"manual\">自定义分钟</option></select></label>\n        <label id=\"absoluteTime\" hidden>结束时间（HA）<input id=\"clockTime\" type=\"time\" value=\"07:00\"></label>\n        <label id=\"manualTime\" hidden>分钟<input id=\"mins\" type=\"number\" min=\"1\" max=\"1440\" value=\"60\"></label>\n        <label>临时目标 <span class=\"degrees\"></span><input id=\"manualTarget\" type=\"number\" step=\"any\"></label></div>\n        <div class=\"line\"><button id=\"hold\" class=\"roomAction\">定时暂停</button><button id=\"override\" class=\"roomAction\">应用临时目标</button>\n        <button id=\"clearOverride\" class=\"roomAction\">取消临时目标</button></div>\n      </details>\n      <small id=\"pauseNote\">暂停不会关闭空调，已发出的指令仍可能生效。</small>\n    </section>\n    <section class=\"panel detailPanel\">\n      <h2>设备与调控</h2><div id=\"equipment\"></div>\n      <details id=\"diagnostics\"><summary>控制诊断</summary><div id=\"diagnosticRows\"></div></details>\n    </section>\n    <section class=\"panel roomPanel\" id=\"rooms\">\n      <div class=\"line\"><h2>房间概览</h2></div>\n      <div class=\"roomGrid titles\" aria-hidden=\"true\"><span>房间</span><span>实测室温</span><span>湿度</span><span>生效目标</span><span>空调回报设温</span><span>状态</span></div>\n      <div id=\"cards\"></div>\n    </section>\n    <section class=\"panel energy\" id=\"energy\" tabindex=\"-1\">\n      <div class=\"line\"><h2>节能策略运行时长</h2><span class=\"muted\">近 7 日</span></div>\n      <strong id=\"weekTotal\">—</strong>\n      <div id=\"bars\"></div><div id=\"nativeBars\" hidden aria-hidden=\"true\"></div>\n      <small id=\"weekInfo\"></small>\n      <h3>HA 回读验证设温时长</h3><strong id=\"verifiedWeekTotal\">—</strong><small id=\"verifiedWeekInfo\"></small><div id=\"verifiedDays\"></div><small>各房间时长相加；缺测和旧策略历史未知。房间日覆盖仅表示存在日记录，不保证全天采样。HA 回读验证是相对舒适设温参考，不是设备确认或实测省电量。</small>\n    </section>\n    <section class=\"panel\" id=\"logs\">\n      <div class=\"line\"><h2 id=\"logTitle\">最近决策</h2><button id=\"download\" data-icon=\"export\">导出日志</button></div>\n      <p class=\"muted\" id=\"logNote\"></p>\n      <div id=\"noLog\" hidden>最近 24 小时暂无记录</div>\n      <div class=\"scroll\"><table><thead><tr><th>时间</th><th>室温</th><th>目标</th><th>积分</th><th>输出</th><th>空调回报设温</th><th>空调回报风档</th><th>调温 · 请求 → 回读</th><th>调风 · 请求 → 回读</th></tr></thead><tbody></tbody></table></div>\n      <div id=\"timeline\"></div>\n    </section>\n  </div>\n</div>\n<footer>按房间周期调温 · 每分钟检查风速 · 日志保留 14 天</footer>\n</main>\n<dialog id=\"edit\" aria-labelledby=\"heading\"><form id=\"form\">\n<div class=\"line\"><h2 id=\"heading\">添加房间</h2><button type=\"button\" class=\"close\" aria-label=\"关闭\">×</button></div>\n<p id=\"guide\" class=\"helper\"></p>\n<div class=\"fields\" id=\"binding\">\n<label>房间名称<input name=\"name\" maxlength=\"20\" required placeholder=\"输入名称\"></label>\n<label>空调<select name=\"ac\" required></select></label>\n<div id=\"capability\" aria-live=\"polite\" class=\"helper\"></div>\n<label>独立温度计<select name=\"temp\" required></select></label>\n<small>温度计放在实际活动高度：坐姿约 0.6–0.8 米、站姿约 1.0–1.2 米、床边约 0.5–0.8 米。避开空调直吹、阳光、窗边和热源。多只温度计先在同一地点对比；移动同一温度计后也请暂停控制、重新观察与校准。</small>\n</div><section id=\"preferences\"><div class=\"fields\">\n<label>湿度计（可选）<select name=\"rh\"></select></label>\n<label>室外温度计（可选）<select name=\"outdoor\"></select></label>\n<small>室外温差较大时缩小无人节电温差，优先恢复舒适。</small>\n<label>制热室温目标 <span class=\"degrees\"></span><span class=\"stepper\"><button type=\"button\" data-step-field=\"heat\" data-dir=\"-1\" aria-label=\"降低制热目标\">−</button><input name=\"heat\" type=\"number\" min=\"16\" max=\"28\" step=\".1\" required><button type=\"button\" data-step-field=\"heat\" data-dir=\"1\" aria-label=\"提高制热目标\">+</button></span></label>\n<label>制冷目标 <span class=\"degrees\"></span><span class=\"stepper\"><button type=\"button\" data-step-field=\"cool\" data-dir=\"-1\" aria-label=\"降低制冷目标\">−</button><input name=\"cool\" type=\"number\" min=\"16\" max=\"30\" step=\".1\" required><button type=\"button\" data-step-field=\"cool\" data-dir=\"1\" aria-label=\"提高制冷目标\">+</button></span></label>\n<label>控制方式<select name=\"basis\"><option value=\"internal\">机内偏差校准 PI</option><option value=\"target\">目标温度基准 PI</option><option value=\"direct\">直接目标控制</option></select></label>\n<label>湿度参考 %<input name=\"humidity\" type=\"number\" min=\"30\" max=\"80\" required></label>\n</div>\n<label class=\"check\"><input type=\"checkbox\" name=\"comfort\">制冷时使用湿度体感补偿</label>\n<label class=\"check\"><input type=\"checkbox\" name=\"native_step\">按设备实际步长调温</label>\n<label>门窗保护（开启或未知时暂停）<select name=\"opening\"></select></label>\n<fieldset><legend>人在传感器 · 可多选</legend>\n<label class=\"check\"><input type=\"checkbox\" id=\"includeManual\">显示未分类的二元传感器（仅选择有人时为 on 的信号）</label><div id=\"sources\"></div>\n<small id=\"selected\"></small>\n<label class=\"check\"><input type=\"checkbox\" name=\"night_guard\">夜间保持舒适温度（卧室建议开启）</label>\n<small>任一传感器检测到活动就恢复舒适目标。静坐或睡眠可能没有移动信号。夜间时段与下方风速设置共用。</small>\n</fieldset>\n<div class=\"line\"><label for=\"eco\">节电系数</label><b id=\"strength\"></b></div>\n<input type=\"range\" id=\"eco\" name=\"eco\" min=\"0\" max=\"100\" step=\"5\"><small id=\"saving\"></small>\n<div class=\"fields\"><label>节电策略<select name=\"eco_policy\"><option value=\"slider\">智能节电</option><option value=\"deep\">深度节电</option><option value=\"custom\">自定义节电</option></select></label>\n<label id=\"waitLabel\">无人等待（分钟）<input name=\"away_minutes\" type=\"number\" min=\"1\" max=\"720\" required></label>\n<label id=\"deltaLabel\">目标放宽（°C）<input name=\"setback\" type=\"number\" min=\"0\" max=\"6\" step=\".1\" required></label></div>\n<details id=\"advanced\"><summary>PI 参数与智能风速</summary>\n<nav id=\"presets\"><button type=\"button\" data-p=\"1\" data-i=\"0.2\">均衡</button><button type=\"button\" data-p=\"1\" data-i=\"0.1\">温和</button><button type=\"button\" data-p=\"1.4\" data-i=\"0.3\">精准</button></nav>\n<div class=\"fields\">\n<label>比例增益 Kp<input name=\"kp\" type=\"number\" min=\"0\" max=\"3\" step=\".05\" required></label>\n<label>积分增益 Ki<input name=\"ki\" type=\"number\" min=\"0\" max=\"1\" step=\".05\" required></label></div>\n<div class=\"fields\">\n<label>调温周期（秒）<input name=\"period\" type=\"number\" min=\"60\" max=\"600\" step=\"60\" required></label>\n<label>最小调温间隔（秒）<input name=\"min_interval\" type=\"number\" min=\"0\" max=\"1800\" required></label>\n<label>积分限幅 ±<input name=\"limit\" type=\"number\" min=\"0\" max=\"10\" step=\".1\" required></label>\n<label>最大偏移（°C，0 不限）<input name=\"max_offset\" type=\"number\" min=\"0\" max=\"30\" step=\".1\" required></label>\n<label>最低设温 <span class=\"degrees\"></span><input name=\"lower\" type=\"number\" required></label>\n<label>最高设温 <span class=\"degrees\"></span><input name=\"upper\" type=\"number\" required></label></div>\n<label class=\"check\"><input type=\"checkbox\" name=\"fan\">制热时自动调风</label>\n<label class=\"check\"><input type=\"checkbox\" name=\"cool_fan\">制冷时自动调风</label>\n<div id=\"fanFields\" hidden>\n<label class=\"check\"><input type=\"checkbox\" name=\"night_low\">夜间仅低风</label>\n<label>最小换档间隔（分钟）<input name=\"fan_delay\" type=\"number\" min=\"2\" max=\"60\" required></label>\n<label class=\"check\"><input type=\"checkbox\" name=\"custom_fan\">手动映射设备风档（请核对顺序）</label><div class=\"fields\">\n<label>最小固定风<select name=\"low\"></select></label><label>中风<select name=\"medium\"></select></label>\n<label>高风<select name=\"high\"></select></label></div>\n<small>请指定三个不同的固定风档，夜间最高中风。</small></div>\n<div class=\"fields\"><label>夜间开始<input type=\"time\" name=\"night\" required></label>\n<label>夜间结束<input type=\"time\" name=\"morning\" required></label></div></details>\n<details id=\"schedule\"><summary>每周温度计划</summary>\n<p class=\"muted\">按 HA 当地时间执行，持续至下一时段，未添加时使用全天目标。计划中的系数替代全天节电系数。</p>\n<div class=\"line\"><select id=\"copyFrom\" aria-label=\"计划来源\"></select><button type=\"button\" id=\"copyPlan\">复制计划</button></div>\n<div id=\"slots\"></div><button type=\"button\" id=\"addSlot\">添加时段</button></details>\n<label class=\"check\"><input type=\"checkbox\" name=\"enabled\">保存后运行本房间</label>\n<label class=\"check\"><input type=\"checkbox\" name=\"observe\">仅观察，不发送指令</label>\n<p id=\"note\"></p></section>\n<dialog id=\"confirmRemove\"><div class=\"confirmPanel\"><h2>删除房间？</h2><p>将删除房间配置与应用内日志，已发出的空调设定会保留。</p><div class=\"line\"><button type=\"button\" id=\"keepRoom\">保留房间</button><button type=\"button\" id=\"confirmDelete\" class=\"danger\">确认删除</button></div></div></dialog>\n<div class=\"saveActions\"><p id=\"error\" role=\"alert\" hidden></p><div class=\"line\"><button type=\"button\" id=\"remove\" class=\"danger\">删除房间</button><button type=\"button\" id=\"backSetup\">上一步</button><button type=\"button\" id=\"nextSetup\" class=\"primary\">下一步</button><button class=\"primary\" id=\"save\">保存并控制</button></div></div>\n</form></dialog>\n";
// UI strings only. Leave HA entity names, user input and JSON exports untouched.
const roomEnglish={
  "有记录房间 ":"Rooms with records ",
  "有记录房间日 ":"Room-days with records ",
  "部分缺测 · 已知累计下限":"Partial records · known lower bound",
  "各房间时长相加；缺测和旧策略历史未知。房间日覆盖仅表示存在日记录，不保证全天采样。HA 回读验证是相对舒适设温参考，不是设备确认或实测省电量。":"Room times add up; gaps and older strategy runtime are unknown. Room-day coverage means a daily record exists, not uninterrupted sampling. HA readback is relative to the comfort reference, not physical confirmation or measured savings.",
  "今日节能策略运行时长":"Strategy runtime today",
  "节能策略运行时长":"Eco strategy runtime",
  "今日 HA 回读验证设温时长":"HA-verified setpoint time today",
  "HA 回读验证设温时长":"HA-verified setpoint duration",
  "HA 回读验证":"HA readback verified",
  "统计无人节能目标实际放宽且有效调控的时间。待回读或单一请求隔离不一定停止策略。缺测、暂停和重启不补算。旧策略历史未知。":"Time with an effective unoccupied setback and valid regulation. Pending or isolated requests do not necessarily stop the strategy. Missing samples, pauses and restarts are excluded. Older strategy runtime is unknown.",
  "仅统计 HA 回读设温相对同状态舒适设温参考方向性降低需求且连续核验的区间。不是设备物理确认、压缩机运行时间或实测省电量。各房间时长相加，按 HA 日期跨日拆分。":"Only continuously corroborated HA setpoints in the lower-demand direction relative to the same-state comfort reference. Not physical confirmation, compressor runtime or measured electricity savings. Room times add and split by HA date.",
  "各房间时长相加；缺测和旧策略历史未知。HA 回读验证是相对舒适设温参考，不是设备确认或实测省电量。":"Room durations add up; gaps and older strategy runtime are unknown. HA readback is relative to the comfort reference, not physical confirmation or measured savings.",
  "目标风档": "Target fan level",
  "空调回报风档": "Reported fan level",
  "HA回读匹配（非实机确认）": "HA readback matches (not physically confirmed)",
  "风档反馈不一致": "Fan feedback mismatch",
  "风档请求失败": "Fan request failed",
  "风档安全状态异常": "Invalid fan safety state",
  "等待120秒重发": "Wait for 120-second retry",
  "重发目标风档": "Retry target fan level",
  "升级 · 全屋暂停并观察": "Upgrade: pause and observe all rooms",
  "正式版": "Stable",
  "正式版不支持自动启停": "Automatic power control is unavailable in the stable release.",
  "从旧版原位升级后，全屋自动暂停，每房进入观察；请检查设备绑定与温控建议，再恢复全屋并逐房启用。正式版不自动开关机。暂停不会主动关闭空调。已发出的指令仍可能生效；恢复后只调控已启用且通过观察复核的房间。": "An in-place upgrade pauses all rooms and puts them in observation. Verify bindings and suggestions, resume the home, then activate rooms individually. Stable never turns the AC on/off. Pausing does not turn off the AC; already-sent commands may take effect.",
  "设备现场资格未确认或身份发生变化": "Device field qualification missing or identity changed.",
  "暂停不会主动关闭空调。已发出的指令仍可能生效；恢复后只调控已启用且通过观察复核的房间。": "Pause does not turn ACs off or automatically resume a device stopped by thermal standby. Sent requests may still take effect; check and restore manually. Resume controls enabled rooms only.",
  "归属不明 · 需手动核对": "Ownership unverified; check manually",
  "持续过冲": "Sustained overshoot",
  "降低最低需求方向": "Reduce towards minimum demand",
  "温度计放在实际活动高度：坐姿约 0.6–0.8 米、站姿约 1.0–1.2 米、床边约 0.5–0.8 米。避开空调直吹、阳光、窗边和热源。多只温度计先在同一地点对比；移动同一温度计后也请暂停控制、重新观察与校准。": "Place the sensor at occupied height: seated about 0.6–0.8 m, standing 1.0–1.2 m, bedside 0.5–0.8 m. Avoid direct airflow, sun, windows and heat sources. Compare sensors side by side; after moving even the same sensor, pause, observe and recalibrate.",
  "仅在验证本设备支持原模式恢复后启用；先保存并观察。应用仅尝试恢复自己关停且HA归属可核实的设备。回读缺失、外部覆盖或暂停时可能保持关机，需手动核对并恢复；不得用于需要连续供暖或制冷的房间。": "Enable only after verifying the device can resume its original mode; save and observe first. The app only attempts to resume a device it stopped with corroborated HA ownership. Missing feedback, external overrides or pause may leave the device off; check and restore manually. Never use in rooms requiring continuous heating or cooling.",
  "风档回读": "Fan feedback",
  "未请求": "Not requested",
  "HA初次回读": "Initial HA echo",
  "HA稳定回读（非实机确认）": "HA-stable readback (not device-confirmed)",
  "回退退避": "Reversal backoff",
  "风档控制已暂停": "Fan control suspended",
  "正常调温": "Normal temperature control",
  "关停请求待确认": "Awaiting off feedback",
  "恢复请求待确认": "Awaiting resume feedback",
  "归属不明": "Ownership unverified",
  "需手动核对": "Check manually",
  "舒适恢复": "Comfort recovery",
  "暂缓增强需求": "Hold stronger demand",
  "等待恢复间隔": "Wait recovery interval",
  "分步恢复": "Stepwise recovery",
  "恢复观察": "Observe recovery",
  "风档回退或外部覆盖": "Fan reverted or externally overridden",
  "已暂停风档控制": "Fan control suspended",
  "保持风档（HA回读非实机确认）": "Keep fan level (HA readback is not device-confirmed)",
  "等待风档稳定回读或退避": "Wait for stable fan readback or backoff",
  "舒适目标已恢复": "Comfort target restored",
  "请手动核对空调": "Check the AC manually",
  "HA回读非设备确认": "HA readback is not device confirmation",
  "预测舒适边界，准备恢复原模式": "Predicted comfort boundary; prepare original-mode resume",
  "等待恢复模式的独立HA回读": "Awaiting separate HA readback of resumed mode",
  "持续过冲且降至最小需求": "Sustained overshoot at minimum demand",
  "恢复阶段的最终原生输出不一致": "Recovery native output mismatch",
  "恢复目标不需增强需求": "Comfort recovery does not need stronger demand.",
  "未核实本App关停归属，不开机": "Off ownership not verified; no restart.",
  "独立温度读数变化，重新评估": "Room sensor changed; re-evaluate.",
  "机内温度暂不可用，保留校准值": "AC temperature unavailable; using retained bias",
  "按 HA 本地日期记录已核验策略时长，跨日拆分，各房间分别计时。升级前后统计口径不同，不能据此推算用电量。": "Verified strategy intervals split at HA-local midnight and counted separately by room. Accounting changed in this version and does not measure energy.",
  "按 HA 日期统计本房间已核验策略时长，缺测不补算。不是实测省电量。": "Verified strategy time by HA date; missing intervals excluded. Not measured energy savings.",
  "按 HA 日期汇总已核验策略时长，缺测不补算。不是实测省电量。": "Verified strategy time by HA date; missing intervals excluded. Not measured energy savings.",
  "控制用室温": "Estimated room temperature for PI",
  "机内偏差校准": "Calibrated AC bias",
  "节电舒适设温参考": "Comfort setpoint reference",
  "室温突跳待核验": "Awaiting confirmation of temperature jump",
  "室温突跳已复核": "Temperature jump confirmed by another report",
  "正常": "Normal",
  "开启体感补偿后可用湿度参与 PI，缺失时按温度调节。": "When enabled, valid humidity is used for cooling comfort; otherwise temperature-only PI.",
  "室外温度计（可选）": "Outdoor thermometer (optional)",
  "室外温度": "Outdoor temperature",
  "室外温差较大时缩小无人节电温差，优先恢复舒适。": "Reduce away setback when outdoor demand is high, prioritizing comfort recovery.",
  "室外温度计不能与室内温度计相同": "Outdoor and indoor thermometers must differ.",
  "人在信号超过 16 个，请导入后手动选择。":"More than 16 presence signals. Choose sources manually after import.",
  "从 HA 导入房间":"Import rooms from HA",
  "重新扫描":"Rescan",
  "按 HA 区域匹配设备。仅导入勾选的房间，先观察，不控制空调。":"Devices are matched by HA area. Selected rooms start in observation with no AC commands.",
  "一键导入":"Import selected",
  "手动绑定":"Manual setup",
  "手动添加房间":"Add a room manually",
  "剩余房间名额":"Remaining slots",
  "缺少独立温度计":"No room sensor",
  "可导入":"Ready",
  "请选择设备":"Select devices",
  "湿度计":"Humidity sensor",
  "未发现可导入的区域。请检查 HA 区域分配，或手动绑定。":"No eligible areas found. Check HA area assignments or add a room manually.",
  "未分配区域的空调":"ACs without an area",
  "正在读取 HA 区域和设备…":"Reading HA areas and devices…",
  "区域查询不完整，请重新扫描":"Could not read all areas. Rescan to retry.",
  "区域信息已变化，请重新扫描":"Area assignments changed. Rescan before importing.",
  "最多添加 12 个房间":"Up to 12 rooms are supported",
  "请选择 1–12 个房间":"Select 1–12 rooms",
  "人在传感器":"Presence sensors",
  "设备不支持当前模式":"Unsupported HVAC mode",
  "不支持单一目标温度":"Single setpoint not supported",
  "时间无效":"Invalid local time",
  "版本不匹配，已禁用写入。请核对应用与卡片版本并刷新。":"Version mismatch. Writes disabled. Check app and card versions and reload.",
  "按周计划中的节电系数执行。":"The schedule sets the savings level.",
  "按 HA 时间":"HA time",
  "结束时间（HA）":"End time (HA)",
  "到指定时间（HA）":"Until local time (HA)",
  "上一步":"Back",
  "下一步":"Next",
  "步长":"Step",
  "未绑定湿度计时仅按温度调节。":"Without humidity data, temperature-only control is used.",
  "启用前请先暂停测试版对同一空调的控制，等在途指令完成。":"Pause 1.3 for this AC first. Wait for in-flight commands to finish.",
  "此按钮只控制正式版。恢复前请确认测试版已暂停。":"This controls only the stable release. Pause the Beta before resuming.",
  "家庭环境控制": "Room environment control",
  "家庭环境": "Room climate",
  "主导航": "Navigation",
  "全屋": "Home",
  "趋势": "Trends",
  "更多": "More",
  "家庭环境控制 · 2.0.2": "Room climate · 2.0.2",
  "全屋环境": "Home climate",
  "HA 当地时间": "HA time",
  "等待首次采样": "Awaiting first sample",
  "正在连接": "Connecting",
  "重新读取状态": "Refresh status",
  "正在读取房间状态": "Loading rooms",
  "等待应用返回首次数据…": "Waiting for the first reading…",
  "重新连接": "Retry",
  "从一个房间开始": "Set up your first room",
  "选择空调和独立温度计，先观察建议，再决定是否启用控制。应用默认不开关空调。": "Select an AC and independent thermometer. Review suggestions before enabling control. The app does not switch the AC on or off by default.",
  "请先暂停其他平台对该房间的自动调温。湿度参考仅用于监测。": "Pause other automations for this room first. The humidity target is for reference only.",
  "绑定第一个房间": "Set up room",
  "偏好设置": "Preferences",
  "显示单位跟随 HA。历史导出和 PI 参数使用摄氏度。": "Display units follow HA. The log export and PI parameters use Celsius.",
  "导出脱敏诊断": "Export anonymous diagnostics",
  "最近的设置变更": "Recent configuration changes",
  "全屋控制": "Whole home",
  "暂停不会关闭空调，并保留各房间启用设置。已发出的指令仍可能生效，恢复后只调控已启用的房间。": "Pausing leaves the AC on and retains individual preferences. Commands already sent may still take effect. Only enabled rooms resume.",
  "全部暂停": "Pause all",
  "运行信息": "System",
  "房间管理": "Manage rooms",
  "添加房间": "Add room",
  "控制说明": "How it works",
  "温度与湿度": "Temperature and humidity",
  "以独立温度计为准。生效目标包含节电调整，空调回报设温是设备当前报告的设定值。湿度仅监测。开启体感补偿后制冷需要有效湿度。": "Room readings come from the independent sensor. The effective target includes savings adjustments. The AC setpoint is reported by the unit. Humidity compensation requires a valid reading while cooling.",
  "手动操作": "Manual control",
  "使用遥控器前先暂停对应房间。只想自行调风时，在房间设置中关闭智能调风。": "Pause the room before using your remote. Disable smart fan control if you prefer to set the fan yourself.",
  "节电时长": "Savings time",
  "按 HA 本地日期记录已确认区间，跨日拆分。不同房间同时节电会分别计时，不能据此推算用电量。": "Confirmed intervals are split at local HA midnight. Concurrent room times add up. This does not measure energy.",
  "全屋已暂停，前往「更多」可恢复。": "All rooms paused. Resume under More.",
  "平均室温": "Mean temperature",
  "平均湿度": "Mean humidity",
  "已启用房间": "Enabled rooms",
  "今日节电策略时长": "Savings today",
  "各房间时长相加": "Sum of room times",
  "调控状态": "Control status",
  "环境趋势": "Room trends",
  "趋势房间": "Select room",
  "趋势指标": "Metric",
  "温度": "Temperature",
  "湿度": "Humidity",
  "实测室温": "Measured",
  "生效目标": "Effective target",
  "近 24 小时": "Last 24 h",
  "近 24 小时趋势，左右方向键逐条查看": "24 h trend. Use left and right arrows to explore.",
  "重新读取": "Retry",
  "轮播": "Carousel",
  "房间切换": "Room selector",
  "上一间": "Previous room",
  "切换房间": "Switch rooms",
  "下一间": "Next room",
  "房间设置": "Room settings",
  "启用自动控制": "Enable control",
  "临时调整": "Temporary changes",
  "持续时间": "Duration",
  "30 分钟": "30 min",
  "2 小时": "2 hours",
  "到下一计划": "Until next schedule",
  "自定义分钟": "Custom duration",
  "分钟": "Minutes",
  "临时目标": "Temporary target",
  "定时暂停": "Pause for duration",
  "应用临时目标": "Apply target",
  "取消临时目标": "Clear temporary target",
  "暂停不会关闭空调，已发出的指令仍可能生效。": "Pausing leaves the AC on. Commands already sent may take effect.",
  "设备与调控": "Equipment & control",
  "控制诊断": "Diagnostics",
  "房间概览": "Rooms",
  "房间": "Room",
  "空调回报设温": "AC setpoint",
  "状态": "Status",
  "节电策略时长": "Savings mode",
  "近 7 日": "Last 7 days",
  "按 HA 日期汇总各房间已确认时长，重叠时段分别累计。缺测不补算。": "Confirmed time by HA date. Concurrent room times add up. Missing intervals are excluded.",
  "最近决策": "Recent decisions",
  "导出日志": "Export log",
  "最近 24 小时暂无记录": "No records in the last 24 hours",
  "时间": "Time",
  "室温": "Room temp",
  "目标": "Target",
  "积分": "Integral",
  "输出": "Output",
  "实际风档": "Fan speed",
  "调温 · 请求 → 回读": "Setpoint · request → reading",
  "调风 · 请求 → 回读": "Fan · request → reading",
  "按房间周期调温 · 每分钟检查风速 · 日志保留 14 天": "Per-room cycles · Fan checked every minute · Logs kept for 14 days",
  "关闭": "Close",
  "房间名称": "Room name",
  "输入名称": "Enter a name",
  "空调": "Air conditioner",
  "独立温度计": "Room thermometer",
  "湿度计（可选）": "Humidity sensor (optional)",
  "制热室温目标": "Heating target",
  "降低制热目标": "Lower heating target",
  "提高制热目标": "Raise heating target",
  "制冷目标": "Cooling target",
  "降低制冷目标": "Lower cooling target",
  "提高制冷目标": "Raise cooling target",
  "控制方式": "Control strategy",
  "机内偏差校准 PI": "PI with calibrated AC sensor bias",
  "目标温度基准 PI": "PI from room target",
  "直接目标控制": "Direct setpoint",
  "湿度参考 %": "Humidity reference %",
  "制冷时使用湿度体感补偿": "Humidity compensation in cooling mode",
  "按设备实际步长调温": "Use device temperature steps",
  "门窗保护（开启或未知时暂停）": "Window interlock (pause if open or unknown)",
  "人在传感器 · 可多选": "Occupancy · select multiple",
  "显示未分类的二元传感器（仅选择有人时为 on 的信号）": "Show unclassified binary sensors (choose on = occupied only)",
  "夜间保持舒适温度（卧室建议开启）": "Keep comfort target at night (recommended in bedrooms)",
  "任一传感器检测到活动就恢复舒适目标。静坐或睡眠可能没有移动信号。夜间时段与下方风速设置共用。": "Activity on any source restores comfort. Sleeping or sitting still may not trigger motion. Night hours also apply to the fan.",
  "节电系数": "Savings level",
  "节电策略": "Savings strategy",
  "智能节电": "Smart setback",
  "深度节电": "Deep setback",
  "自定义节电": "Custom setback",
  "无人等待（分钟）": "Vacancy delay (min)",
  "目标放宽（°C）": "Setback (°C)",
  "PI 参数与智能风速": "PI and smart fan",
  "均衡": "Balanced",
  "温和": "Gentle",
  "精准": "Responsive",
  "比例增益 Kp": "Proportional gain Kp",
  "积分增益 Ki": "Integral gain Ki",
  "调温周期（秒）": "Control period (s)",
  "最小调温间隔（秒）": "Minimum command interval (s)",
  "积分限幅 ±": "Integral limit ±",
  "最大偏移（°C，0 不限）": "Max offset (°C, 0 = no extra limit)",
  "最低设温": "Minimum setpoint",
  "最高设温": "Maximum setpoint",
  "制热时自动调风": "Smart fan for heating",
  "制冷时自动调风": "Smart fan for cooling",
  "夜间仅低风": "Low speed only at night",
  "最小换档间隔（分钟）": "Minimum fan interval (min)",
  "手动映射设备风档（请核对顺序）": "Map speeds manually (check order)",
  "最小固定风": "Lowest fixed speed",
  "中风": "Medium",
  "高风": "High",
  "请指定三个不同的固定风档，夜间最高中风。": "Choose three distinct fixed speeds. Night speed is capped at medium.",
  "夜间开始": "Night starts",
  "夜间结束": "Night ends",
  "每周温度计划": "Weekly schedule",
  "按 HA 当地时间执行，持续至下一时段，未添加时使用全天目标。计划中的系数替代全天节电系数。": "Uses HA local time. Each entry lasts until the next. Without entries the room defaults apply. The scheduled savings level replaces the default.",
  "计划来源": "Schedule source",
  "复制计划": "Copy schedule",
  "添加时段": "Add time slot",
  "保存后运行本房间": "Run this room after saving",
  "仅观察，不发送指令": "Observe only, send no commands",
  "删除房间？": "Remove room?",
  "将删除房间配置与应用内日志，已发出的空调设定会保留。": "This deletes room settings and logs. Existing AC settings remain in effect.",
  "保留房间": "Keep room",
  "确认删除": "Confirm removal",
  "删除房间": "Remove room",
  "保存并控制": "Save & control",
  "制热": "Heating",
  "制冷": "Cooling",
  "关机": "Off",
  "除湿": "Dry",
  "送风": "Fan only",
  "自动": "Auto",
  "冷暖": "Heat / cool",
  "请求失败，请检查应用": "Request failed. Check the app.",
  "连接超时": "Connection timeout",
  "应用返回的状态不完整": "Incomplete status response",
  "连接中断": "Disconnected",
  "暂时无法连接应用": "Unable to reach the app",
  "尚未收到房间数据，将自动重试。": "No room data yet. Retrying automatically.",
  "请求超时": "Request timed out",
  "。未自动重发，正在重新读取状态，请核对后再操作。": ". Not resent. Check the refreshed state before trying again.",
  "全屋已暂停": "All paused",
  "连接待核对": "Check connection",
  "等待绑定房间": "No rooms configured",
  "所有房间已暂停": "All rooms paused",
  "观察中": "Observing",
  "已暂停": "Paused",
  "自动控制": "Active",
  "待机": "Standby",
  "需核对": "Check",
  "间": "rooms",
  "等待采样": "Awaiting sample",
  "HA 上报": "HA report",
  "秒": "s",
  "小时": "h",
  "分": "min",
  "间数据有效": "valid",
  "读数待核对": "Check readings",
  "湿度异常": "Check humidity",
  "待核对": "Check",
  "达标": "On target",
  "偏暖": "Warm by",
  "偏冷": "Cool by",
  "· 设温": "· Setpoint",
  "，实测室温": ", measured ",
  "，湿度": ", humidity ",
  "，生效目标": ", target ",
  "，空调回报设温": ", AC setpoint ",
  "，查看房间详情": ", open room",
  "切换至": "Switch to ",
  "第": "Room ",
  "间 / 共": " of ",
  "采样": "Sample",
  "相对湿度": "Humidity",
  "机内温度": "AC sensor",
  "空调模式": "AC mode",
  "未知": "Unknown",
  "调温": "Temperature",
  "调风": "Fan",
  "结束定时暂停": "End timed pause",
  "暂停房间": "Pause room",
  "启用房间": "Enable room",
  "仅观察 · 建议设温": "Preview · suggested setpoint",
  "· 未发送": "· Not sent",
  "目标调整仅适用于当前模式，节电策略继续生效。": "Target applies to the current mode only. Savings rules still apply.",
  "暂停至": "Paused until",
  "已核验": "Verified",
  "已放宽目标": "Setback active",
  "夜间保护": "Night protection",
  "本房采样": "Last room sample",
  "湿度参考": "Humidity reference",
  "% · 仅监测": "% · monitor only",
  "时段": "Period",
  "夜间": "Night",
  "日间": "Day",
  "人在信号": "Occupancy",
  "积分 / 输出": "Integral / output",
  "· 有记录": "· Days recorded ",
  "天": "days",
  "暂无可用记录": "No records",
  "按 HA 日期统计本房间已确认时长。缺测不补算。": "Confirmed room time by HA date. Missing intervals are excluded.",
  "今天": "Today",
  "运行中": "Running",
  "自动调控": "Active",
  "设备待机": "Standby",
  "需核对或待采样": "Check / awaiting data",
  "温湿度均有效": "Both readings valid",
  "采集批次": "Sample",
  "按房间配置调控": "Room settings active",
  "应用版本": "App version",
  "HA 日期": "HA date",
  "温度单位": "Temperature unit",
  "调风检查": "Fan check",
  "每分钟": "Every minute",
  "日志保留": "Log retention",
  "14 天": "14 days",
  "· 温度计": "· Thermometers",
  "· 湿度计": "· Humidity sensors",
  "切换启用状态": "Toggle room",
  "全屋暂停": "Pause all",
  "恢复全屋": "Resume all",
  "保存设置": "Save settings",
  "趋势与诊断": "Trends & diagnostics",
  "房间详情": "Room details",
  "HA 待核对": "Check HA",
  "采样待核对": "Check sample",
  "HA 已连接": "HA connected",
  "HA 日期未知": "HA date unknown",
  "更新于": "Updated",
  "应用连接中断，以下为上次读数。": "Connection lost. Showing previous readings.",
  "连接中断，尚无采样。": "Disconnected. No readings yet.",
  "采样超过 3 分钟或时间异常，以下为上次读数。": "Sample older than 3 minutes or clock mismatch. Showing previous readings.",
  "时 : 分": "h : min",
  "请求已发出，等待 HA 响应。暂停后该指令仍可能生效。": "Request sent. Awaiting HA. The command may still take effect after pausing.",
  "低风": "Low",
  "一": "Mon",
  "二": "Tue",
  "三": "Wed",
  "四": "Thu",
  "五": "Fri",
  "六": "Sat",
  "日": "Sun",
  "开始时间": "Start time",
  "制热目标": "Heating target",
  "最高风档": "Fan limit",
  "移除时段": "Remove slot",
  "替换当前表单中的计划？": "Replace the schedule in this form?",
  "请选择": "Select",
  "未选择": "None",
  "待核对 ·": "Check ·",
  "存在 / 移动": "Presence / motion",
  "移动事件": "Motion event",
  "无移动时长": "Time without motion",
  "家庭成员": "Person",
  "自定义信号": "Custom signal",
  "旧绑定不可用，请取消勾选": "Old binding unavailable, uncheck to remove",
  "+ 无移动时长": "+ time without motion",
  "没有检测到兼容的人体存在或移动信号": "No compatible occupancy or motion sensors",
  "已选": "Selected",
  "个信号源 · 不选则关闭无人节电": "sources · none disables vacancy savings",
  "全天保持舒适目标": "Comfort target all day",
  "未绑定人在传感器，不会触发节电": "No occupancy sensor. Vacancy savings disabled.",
  "连续无人": "Vacant for",
  "分钟，制热降低、制冷提高": "minutes. Lower heating or raise cooling by ",
  "°C。有人或信号未知时恢复。": "°C. Activity or unknown state restores comfort.",
  "无人满两小时再放宽 2°C。": " After two hours, increase setback by another 2°C.",
  "模式待核对": "Check mode",
  "默认 1": "Default 1",
  "设备范围或设温待核对": "Check range or setpoint",
  "建议使用缓慢机内偏差校准 PI": "Recommended PI with slow AC bias calibration",
  "机内温度缺失，建议使用目标温度基准 PI": "No AC reading. Use PI from room target.",
  "固定风档不足或无风速回报": "Missing fixed speeds or fan reading",
  "· 回读待实际验证": "· Confirmation unverified",
  "选择空调后检查模式、步长与风档": "Select an AC to check modes, steps and speeds",
  "保存设置后仍处于暂停状态。": "This room will remain paused.",
  "先观察建议，不下发控制。请到房间详情确认启用。": "Preview only. Enable control on the room page after reviewing.",
  "保存后自动控制可能覆盖遥控器或米家设置。要自行调节，请先暂停本房间。": "Automatic control can override other settings. Pause this room before adjusting manually.",
  "保存并观察": "Save & observe",
  "同区域建议 ·": "Same area ·",
  "· 请核对绑定": "· Check bindings",
  "绑定新房间": "Set up room",
  "更换空调、温度计或控制方式后会回到观察模式。": "Changing AC, thermometer or strategy returns the room to observation.",
  "1 绑定设备　2 选择目标与偏好　3 观察后启用": "1 Select devices　2 Set preferences　3 Review and enable",
  "单位已变化，请重新打开设置": "Units changed. Reopen settings.",
  "等待回读": "Pending",
  "温度请求保护": "Temperature request guard",
  "温度请求暂缓或隔离": "Temperature request deferred or isolated",
  "HA 后续报告稳定，设备未核实": "Subsequent HA reports stable; device not verified",
  "回读不明，暂缓重试": "Readback unknown; retry deferred",
  "请求值已隔离": "Requested value isolated",
  "temperature_value_backoff_or_isolated": "Temperature request deferred or isolated",
  "HA 回显匹配，设备未核实": "HA state matched; device not verified",
  "HA 回显恢复，设备未核实": "HA state matched after retry; device not verified",
  "湿度补偿暂不可用，仅按温度调节": "Humidity compensation unavailable; temperature-only control",
  "空调归属未核实，仅观察": "AC ownership unknown; observation only",
  "空调归属冲突，仅观察": "AC ownership conflict; observation only",
  "空调归属未核实或冲突，仅观察": "AC ownership unknown or conflicting; observation only",
  "配置变化，重新核实空调归属": "Configuration changed; verify AC ownership again",
  "已确认": "Confirmed",
  "已恢复": "Recovered",
  "状态变化，取消旧请求": "Changed state. Cancelled old request.",
  "状态变化（旧记录）": "Changed state (legacy)",
  "待重试": "Will retry",
  "冷却中": "Cooling down",
  "冷却结束": "Cooldown ended",
  "次 ·": " · ",
  "未发送 · 目标": "Not sent · target",
  "· 第": "· attempt ",
  "次 · 目标": " · target",
  "末次": "Latest",
  "正在读取历史…": "Loading history…",
  "历史更新失败，显示上次记录": "History update failed. Showing previous records.",
  "历史读取失败": "Could not load history",
  "近 24 小时暂无有效读数": "No valid readings in the last 24 hours",
  "近24小时": "Last 24 h",
  "室温和目标": "Temperature and target",
  "，左右方向键逐条查看": ", use left and right arrow keys",
  "/ 目标": "/ Target",
  "相对湿度 %": "Humidity %",
  "· 最近决策": "· Recent decisions",
  "显示最近 90 条 · 导出近 24 小时 JSON · HA 当地时间": "Last 90 entries · Export 24h JSON · HA time",
  "关": "Off",
  "正在连接 HA": "Connecting to HA",
  "请求格式有误": "Invalid request",
  "无效房间": "Invalid room",
  "配置已变化，请刷新后再试": "Settings changed. Refresh first.",
  "该空调已绑定，不能重复控制": "AC already assigned to another room",
  "请等待有效的观察结果再启用": "Wait for a valid preview before enabling",
  "请先恢复房间并等待有效采样": "Resume and wait for a valid reading",
  "请检查临时设置": "Check temporary settings",
  "未设置下一计划": "No upcoming schedule",
  "时长应为 1–1440 分钟": "Duration must be 1–1440 minutes",
  "目标范围 16–30°C": "Target must be 16–30°C",
  "请核对当前空调模式和目标": "Check mode and target",
  "请在本轮处理完成后删除房间": "Wait for this cycle to finish before removing",
  "操作或房间无效": "Invalid action or room",
  "暂停或配置变化，取消": "Cancelled after pause or edit",
  "采样过期，取消": "Sample expired. Cancelled.",
  "时段或单位变化，跳过": "Schedule or units changed. Skipped.",
  "设温范围或步长变化，跳过": "Range or step changed. Skipped.",
  "时段或档位变化，跳过": "Time or speed changed. Skipped.",
  "复核": "Recheck",
  "设备状态变化，跳过": "Device changed. Skipped.",
  "连接": "Connection",
  "登记": "Registration",
  "发送": "Send",
  "调用": "Call",
  "已请求": "Requested",
  "失败 ·": "failed ·",
  "本房间采样或存储异常 ·": "Room sample or storage error ·",
  "HA 采样失败，暂停本轮输出": "HA sampling failed. No output this cycle.",
  "本轮已中止，请检查 HA 连接、时区、温度单位和应用存储": "Cycle stopped. Check HA, time zone, units and storage.",
  "配置长度无效": "Invalid payload size",
  "无法保存，请检查 HA 连接与应用存储": "Save failed. Check HA connection and storage",
  "请刷新页面，再检查设置": "Refresh and check settings",
  "字段类型或长度有误": "Invalid field type or length",
  "房间名请填写 1–20 个字符": "Enter a name of 1–20 characters",
  "开关无效": "Invalid switch",
  "请重新选择门窗": "Select a contact sensor",
  "请重新选择有效的人在传感器，最多 16 个": "Select up to 16 valid occupancy sources",
  "参数超出范围": "Out of range",
  "请绑定有效实体": "Bind a valid entity",
  "请核对传感器类别和单位": "Check sensor type and unit",
  "请设置不同的夜间开始和结束时间": "Night start and end must differ",
  "请核对空调支持的三个不同固定风档及当前风档": "Check current speed and three distinct fixed speeds",
  "低": "Low",
  "低速": "Low",
  "低风速": "Low",
  "微风": "Low",
  "静音": "Silent",
  "弱风": "Low",
  "中": "Medium",
  "中速": "Medium",
  "中风速": "Medium",
  "高": "High",
  "高速": "High",
  "高风速": "High",
  "强风": "High",
  "回读失败，超时": "Readback timeout",
  "等待温度回读": "Waiting for temperature readback",
  "等待风档回读": "Waiting for fan readback",
  "· 冷却中": "· Cooling down",
  "· 等待重试": "· Retry pending",
  "未启用": "Disabled",
  "门窗开启或未知，暂停输出": "Window open or unknown. Output paused.",
  "空调不可用，暂停输出": "AC unavailable. Output paused.",
  "等待空调恢复": "Waiting for AC",
  "等待制热或制冷": "Waiting for heat or cool",
  "超过30分钟未报告": "No report for 30 minutes",
  "制冷湿度": "Cooling humidity",
  "等待有效温度": "Waiting for valid temperature",
  "核对空调内温、设温和步长": "Check AC sensor, setpoint and step",
  "等待最小指令间隔": "Waiting for minimum command interval",
  "保持设温": "Hold setpoint",
  "等待下一次 PI 采样": "Next PI cycle pending",
  "风档映射不可用": "Invalid speed mapping",
  "保持风档": "Hold speed",
  "等待换档": "Fan change pending",
  "夜间降档": "Night reduction",
  "调整风档": "Adjust fan",
  "模板核验失败 ·": "Template check failed ·",
  "缺少实体": "Missing entity",
  "实体不可用": "Unavailable entity",
  "同轮读数不一致": "Readings disagree",
  "报告时间缺失或无效": "Missing or invalid timestamp",
  "报告时间倒退": "Timestamp moved backwards",
  "未绑定": "Unbound",
  "单位或类别错误": "Invalid unit or class",
  "报告时间超前": "Future timestamp",
  "数值无效或越界": "Invalid or out of bounds",
  "控制方式无效": "Invalid strategy",
  "核对设温范围与采样周期": "Check range and cycle",
  "计划最多 32 条": "Up to 32 entries",
  "请检查计划时间、星期和目标": "Check time, weekdays and target",
  "星期无效或计划时间重复": "Invalid weekday or duplicate time",
  "检测到活动": "Activity",
  "信号缺失或过期": "Missing or stale signal",
  "未检测到活动": "No activity"
};

function roomLocale(root){
  let english=false;
  try{english=localStorage.getItem("room.environment.language")==="en"}catch{}
  const tr=text=>{
    if(!english||typeof text!=="string")return text;
    const key=text.trim();
    if(Object.hasOwn(roomEnglish,key))return text.replace(key,roomEnglish[key]);
    return text;
  };
  for(const b of root.querySelectorAll(".language")){
    b.textContent=english?"简体中文":"English";
    b.onclick=()=>{
      try{
        localStorage.setItem("room.environment.language",english?"zh":"en");
        location.reload();
      }catch{b.textContent="Storage unavailable"}
    };
  }
  if(english){
    (root.host||document.documentElement).lang="en";
    for(const el of root.querySelectorAll("*")){
      if(["SCRIPT","STYLE"].includes(el.tagName))continue;
      for(const child of el.childNodes)if(child.nodeType===3)child.textContent=tr(child.textContent);
      for(const attr of ["title","placeholder","aria-label","aria-roledescription"])
        if(el.hasAttribute(attr))el.setAttribute(attr,tr(el.getAttribute(attr)));
    }
  }
  return tr;
}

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
    header:{show:false},series:[{entity,name:"已确认节电时长",unit:" 小时",type:"column",color:"#E6E5E1",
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
  const statusLabels=new Set(["运行中","待机","需核对","全屋已暂停","观察中",
    "Running","Standby","Check","All paused","Observing"]);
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
      if(!statusLabels.has(label)||!customElements.get("button-card")){
        pendingStatusKey=statusKey=undefined;
        statusHost.replaceChildren();statusHost.hidden=true;
        statusHost.classList.remove("nativePreparing");statusFallback.classList.remove("sr-only");
        return;
      }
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
