// Generated. Run python3 tools/build_lovelace.py to regenerate.
const ROOM_STYLE="/* Shared design tokens. Sizes in rem follow browser text preferences. */\n:host{\n  --bg:#f5f2ed;--card:#fff;--ink:#193130;--sub:#596a66;--teal:#157b6e;--soft:#e7f2ee;\n  --line:#e2e8e4;--warn:#916025;--amber:#fcf2df;--gap:18px;--pad:22px;--rail:176px;\n  --radius:14px;--tap:44px;\n  font:100%/1.5 \"Segoe UI\",\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif;\n  font-variant-numeric:tabular-nums;color:var(--ink);background:var(--bg);scroll-padding-top:18px;\n}\n*{box-sizing:border-box;min-width:0}\n[hidden]{display:none!important}\nh1,h2,h3,p{margin:0}\n:host{font-size:.875rem;overflow-wrap:anywhere}\nh1,h2,h3,strong,b,button,summary{font-weight:600}\nh1{font-size:1.75rem;letter-spacing:-.035em;line-height:1.3}\nh2{font-size:1.09rem;line-height:1.45;letter-spacing:-.01em}\nh3{font-size:.94rem}\nsmall,footer,.muted,.subhead{font-size:.8125rem;color:var(--sub)}\nsvg{width:1.23rem;height:1.23rem;display:block;flex:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;fill:none}\nbutton,a,input,select,summary{-webkit-tap-highlight-color:transparent;touch-action:manipulation}\nbutton,input,select{font:inherit;color:inherit;background:var(--card);border:1px solid #d9e2dd;border-radius:9px;min-height:var(--tap);padding:8px 13px}\nbutton,select,summary,input[type=range]{cursor:pointer}\nbutton,a,[data-icon],.line,.tools,.subhead,.chartFoot,.legend,.pair,header,.connection,.brand,.controlActions{display:flex;align-items:center;gap:8px}\nbutton,a{font-weight:500;justify-content:center;text-decoration:none;color:var(--ink)}\nbutton.icon{width:var(--tap);padding:0;flex:none}\nbutton.text,.icon{color:var(--teal);background:transparent;border-color:transparent}\nbutton.text{padding-inline:6px}\nbutton.primary{background:var(--teal);border-color:var(--teal);color:white}\nbutton.danger{color:#9e4031}\nbutton:disabled{opacity:.5;cursor:default}\n:focus-visible{outline:3px solid #168474;outline-offset:2px}\nsection[tabindex=\"-1\"]:focus{outline:none}\n@media(hover:hover){\n  button:enabled:hover,a:hover,.source:hover{color:#10574f;background:var(--soft)}\n  button.primary:enabled:hover{background:#106c60;color:white}\n  button.text:enabled:hover{text-decoration:underline;background:transparent}\n}\naside{position:fixed;inset:0 auto 0 0;width:var(--rail);background:#fffdfa;border-right:1px solid #e7e4dd;display:flex;flex-direction:column;padding:30px 14px 20px;overflow:auto;z-index:3}\n.brand{padding-left:7px;font-size:1.13rem;font-weight:650;gap:10px;letter-spacing:-.03em}\n.brand span{background:var(--teal);color:white;padding:7px;border-radius:11px}\n.brand svg{height:1.4rem;width:1.4rem}\n.nav{display:grid;gap:5px}\n.nav{margin:34px 0 24px}\n.nav a{justify-content:start;gap:14px;padding:10px 15px;min-height:44px;border-radius:10px;color:var(--sub);font-size:.94rem}\n.nav a[aria-current]{color:var(--teal);font-weight:600;background:var(--soft)}\n\n.brandFoot{margin-top:auto;display:grid;gap:8px;padding:18px 6px 0;border-top:1px solid var(--line);font-size:.78rem}\n.brandFoot small{font-size:.7rem}\nmain{max-width:calc(1490px + var(--rail));margin:auto;padding:28px 32px 12px calc(var(--rail) + 32px)}\nheader,.line,.chartFoot,.pair{justify-content:space-between}\nheader,.line,.tools,.subhead,.chartFoot,.legend,.controlActions{flex-wrap:wrap}\nheader{margin-bottom:22px;gap:14px}\n.subhead{margin-top:5px;gap:12px}\n#stamp:not(:first-child){border-left:1px solid #cdcfc8;padding-left:12px}\n#date:empty+#stamp{border:0;padding:0}\n.tools{gap:12px}\n.connection:before{content:\"\";width:7px;height:7px;border-radius:50%;flex:none}\n.connection{font-size:.8125rem;color:var(--warn)}\n.connection:before{background:currentColor}\n.connection.online{color:var(--teal)}\n#refresh{color:var(--sub)}\n#refresh[aria-busy=true] svg{animation:spin 1s linear infinite}\n@keyframes spin{to{transform:rotate(360deg)}}\n@media(prefers-reduced-motion:reduce){#refresh[aria-busy=true] svg{animation:none}}\n#pause{padding-inline:17px;font-weight:550}\n.notice,#error,#note{color:#79501d;background:var(--amber);border-radius:10px;padding:11px 15px;margin-bottom:14px}\n#first,#empty{text-align:center;padding:55px 20px}\n#first p,#empty p{margin:12px auto;max-width:580px;color:var(--sub)}\n#first button,#empty button{margin:18px auto 0}\n.panel,.kpis article,dialog{border:1px solid var(--line);border-radius:var(--radius);background:var(--card);padding:var(--pad);color:var(--ink)}\n.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--gap);margin-bottom:var(--gap)}\n.kpis article{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:4px;padding-block:17px}\n.kpis article>[data-icon]{color:var(--sub);padding-right:35px;font-size:.875rem}\n.kpis svg{position:absolute;right:18px;top:17px;color:var(--teal);width:34px;height:34px;padding:7px;border-radius:10px;background:var(--soft)}\nstrong{font-size:1.875rem;letter-spacing:-.03em;line-height:1.35}\nstrong em{font-size:1.04rem;margin-left:4px;font-style:normal;font-weight:500;letter-spacing:0;color:var(--sub)}\n#todayEco em{font-size:.8rem}\n.kpis small{font-size:.78rem}\n.layout{display:grid;grid-template-columns:minmax(0,2.55fr) minmax(285px,1fr);gap:var(--gap);align-items:start;grid-template-areas:\"trend control\" \"rooms energy\"}\n.graph{grid-area:trend;align-self:stretch;display:flex;flex-direction:column;padding-bottom:10px}\n.graph .line{justify-content:start;gap:12px}\n#roomPick{max-width:36%;color:var(--teal);background:var(--soft);border:0;padding:6px 11px;min-width:82px;font-weight:600;text-overflow:ellipsis}\n.tabs{display:flex;gap:3px;padding:3px;border-radius:10px;background:#f3f5f3;margin-left:auto}\n.tabs button{color:var(--sub);padding:5px 15px;border:0;background:transparent;min-height:36px;border-radius:8px}\n.tabs button[aria-pressed=true]{background:white;color:var(--teal);box-shadow:0 1px 4px #19313012;font-weight:600}\n.legend{margin:13px 0 12px;gap:16px;color:var(--sub);font-size:.78rem}\n.legend span{display:flex;align-items:center;gap:6px}\n.legend span:before{content:\"\";display:block;width:21px;border-top:3px solid var(--teal);border-radius:2px}\n#goalLegend:before{border-top:2px dashed #b77e40}\n.legend small{margin-left:auto;font-size:inherit}\n.plot{position:relative;flex:1;min-height:190px}\ncanvas{display:block;width:100%;height:180px}\n#trend{height:100%;position:absolute;inset:0;touch-action:pan-y}\n#graphMessage,#retryHistory{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);padding:5px 10px;background:#fffffff2;border-radius:8px;text-align:center}\n#graphMessage{color:var(--sub);width:max-content;max-width:100%}\n#retryHistory{top:68%}\n.chartFoot{margin-top:2px;gap:0}\n.chartFoot small{font-size:.74rem}\n.control{grid-area:control}\n.pair{color:var(--sub);font-size:.855rem;gap:8px;padding:6px 0}\n.pair b{color:var(--ink);text-align:right;font-weight:550}\n.pair span{flex:none;max-width:55%}\n.control .line{min-height:36px}\n.control .line h2{flex:1}\n#pauseNote{display:block;margin-top:10px}\n.controlActions{gap:10px}\n.controlActions button{flex:1 0 auto;padding-inline:7px}\n.controlActions .primary{flex-grow:1.35}\n#diagnostics{margin-top:14px;border-top:1px solid var(--line)}\nsummary{padding:11px 0;min-height:44px;color:var(--sub);font-size:.84rem;font-weight:500}\n#diagnosticRows .pair{align-items:start;font-size:.8rem}\n#diagnosticRows .pair b{font-weight:400}\n.pill{display:inline-flex;align-items:center;gap:5px;background:var(--soft);color:#106958;padding:4px 9px;border-radius:7px;font-size:.78rem;justify-self:start;line-height:1.5}\n.pill.warn{background:var(--amber);color:var(--warn)}\n.pill.neutral{background:#f2f4f2;color:var(--sub)}\n.roomPanel{grid-area:rooms;align-self:stretch;padding:15px 0 8px}\n.roomPanel .line{padding:0 var(--pad) 12px}\n#add{color:var(--teal);font-size:.825rem}\n.roomGrid{display:grid;grid-template-columns:minmax(58px,1.14fr) 1fr .87fr 1fr 1.3fr 1.1fr 1.3rem;align-items:center;column-gap:5px;text-align:left;justify-content:stretch}\n.titles{padding:11px var(--pad) 11px var(--pad);color:var(--sub);font-size:.76rem;background:#f8faf8}\n.roomLine{display:flex;align-items:center;padding:0 var(--pad);border-top:1px solid #edf0ed}\n.selectRoom svg{color:var(--sub)}\n.selectRoom{flex:1;padding:9px 0;min-height:56px;border:0;background:transparent;font-size:.86rem}\n.selectRoom small{display:none}\n\n.roomLine .pill{font-size:.74rem;padding:4px 6px}\n.energy{grid-area:energy;align-self:stretch;display:flex;flex-direction:column}\n.energy strong{font-size:1.5rem;display:block;margin-block:13px 8px}\n#bars{display:flex;flex:1;gap:5px;min-height:120px;margin:4px -6px 14px}\n.bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:end;gap:5px;color:var(--sub);font-size:.67rem}\n.bar>div{position:relative;width:min(60%,24px);flex:1;min-height:48px}\n.bar i{position:absolute;width:100%;bottom:0;border-radius:4px 4px 1px 1px;background:#a0cdc1}\n.bar:last-child{color:var(--teal);font-weight:600}\n.bar:last-child i{background:var(--teal)}\n.energy small{font-size:.745rem}\n#weekInfo{font-weight:550;color:var(--ink);margin-bottom:3px}\nfooter{text-align:center;padding:17px 0;font-size:.75rem}\n\n/* Configuration and the exportable decision history */\ndialog{width:min(680px,96%);max-width:96%;max-height:90dvh;padding:0;overscroll-behavior:contain}\ndialog::backdrop{background:rgba(21,39,37,.36)}\n:host:has(dialog[open]){overflow:hidden}\n#form{padding:0 var(--pad)}\n.close{border:0;width:44px;font-size:1.45rem}\n#form>.line:first-child,.saveActions{position:sticky;top:0;background:var(--card);padding-block:8px;z-index:1;border-bottom:1px solid var(--line)}\n.saveActions{top:auto;bottom:0;border-top:1px solid var(--line);border-bottom:0}\n.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0}\nlabel{display:block;font-size:.875rem}\ninput,select{display:block;width:100%;margin-top:5px;min-width:0;accent-color:var(--teal);text-overflow:ellipsis}\n#roomPick{margin:0;width:auto}\ninput[type=range]{margin:0;padding:0}\ninput[type=checkbox]{width:18px;min-height:18px;flex:none;margin:0}\n.check,.source{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}\n.check{margin:8px 0}\n#form details{margin-top:16px;padding:5px 0;border-block:1px solid var(--line)}\n#form summary{color:var(--ink);font-weight:600}\n#presets{display:flex;margin-top:10px;gap:8px;flex-wrap:wrap}\nfieldset{min-width:0;border:1px solid var(--line);border-radius:10px;margin:14px 0;padding:12px}\nlegend{font-weight:600}\n#sources{max-height:200px;overflow:auto;margin-bottom:6px}\n.source{padding:8px 4px}\n.source:has(input:checked){background:var(--soft)}\n.source small{display:block;font-size:.75rem}\n#timeline{display:none}\n.scroll{max-height:44dvh;overflow:auto}\ntable{border-collapse:collapse;font-size:.8rem;width:100%;table-layout:fixed}\ntd,th{text-align:left;padding:9px 5px;border-bottom:1px solid var(--line);vertical-align:top}\nth{position:sticky;top:0;background:#f5f8f6}\ntd:nth-last-child(-n+2),th:nth-last-child(-n+2){white-space:pre-line;width:24%}\n@media(max-width:1370px){\n  :host{--gap:16px;--pad:18px}\n  main{padding-inline:calc(var(--rail) + 24px) 24px}\n  .layout{grid-template-columns:minmax(0,2.4fr) minmax(286px,1fr)}\n}\n@media(max-width:1200px) and (min-width:961px){\n  :host{--rail:76px}\n  .brand{font-size:0;gap:0;justify-content:center;padding:10px 0}\n  .nav a{flex-direction:column;font-size:.74rem;gap:5px;padding:8px 0}\n  .brandFoot{display:none}\n  .nav a svg{width:22px;height:22px}\n\n}\n@media(max-width:1080px){\n  :host{--pad:16px;--gap:14px}\n  .kpis svg{width:28px;height:28px;right:12px;top:14px;padding:5px}\n  .roomLine{padding-inline:12px}\n  .titles{padding-inline:12px}\n  .roomGrid{font-size:.8rem}\n  .titles{font-size:.71rem}\n}\n@media(max-width:960px){\n  :host{--rail:0px;--gap:12px;scroll-padding-top:12px;scroll-padding-bottom:90px}\n  aside{display:contents}\n  .brand,.brandFoot{display:none}\n  .nav{position:fixed;z-index:3;inset:auto 0 0;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;margin:0;\n    padding:5px max(10px,env(safe-area-inset-right)) calc(5px + env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));border-top:1px solid var(--line);background:white}\n  .nav a{flex-direction:column;gap:3px;justify-content:center;min-height:52px;font-size:.76rem;padding:4px 1px}\n  .nav a[aria-current]{background:var(--soft)}\n  .nav a svg{width:21px;height:21px}\n  main{padding:18px max(16px,env(safe-area-inset-right)) calc(74px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}\n  header{gap:8px;margin-bottom:16px}\n  h1{font-size:1.5rem}\n  h2{font-size:1.02rem}\n  strong{font-size:1.65rem}\n  .kpis small{font-size:.73rem}\n  .tabs button{min-width:44px;min-height:44px;padding-inline:10px}\n  .layout{grid-template-columns:minmax(0,1.9fr) minmax(254px,1fr);grid-template-areas:\"trend control\" \"rooms rooms\" \"energy energy\"}\n  .bar{font-size:.74rem}\n  .bar>div{width:min(65%,38px)}\n  .fields input,.fields select{font-size:1rem}\n  #roomPick{font-size:1rem}\n}\n@media(max-width:760px){\n  .layout{grid-template-columns:minmax(0,1fr);grid-template-areas:\"trend\" \"control\" \"rooms\" \"energy\"}\n  .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}\n  .kpis article{padding:14px;gap:3px}\n  .kpis article>[data-icon]{font-size:.82rem;padding-right:26px}\n  .kpis svg{width:24px;height:24px;padding:3px;right:11px;top:12px;border-radius:6px}\n  .kpis strong{font-size:1.67rem}\n  .tools{gap:5px}\n  #pause{padding-inline:12px}\n  .control .line{min-height:30px}\n\n  .pair{font-size:.82rem}\n\n  .graph .line{gap:7px}\n  #roomPick{padding:6px;min-width:70px;max-width:34%}\n  .tabs{padding:0}\n  .tabs button[aria-pressed=true]{box-shadow:inset 0 0 0 1px #dbe4df}\n  .legend{font-size:.72rem;gap:12px;margin:10px 0 14px}\n  .legend span:before{width:14px}\n  .plot{min-height:178px}\n  .chartFoot{gap:0}\n  .chartFoot .text{font-size:.8rem}\n  .chartFoot small{flex:1}\n  .titles{display:none}\n  .roomPanel{padding-top:10px}\n  .roomPanel .line{padding-bottom:8px}\n  .roomLine{padding:0}\n\n  .selectRoom{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));row-gap:9px;column-gap:5px;padding:12px var(--pad) 14px}\n  .selectRoom b{font-size:.96rem;grid-area:1/1/2/3;max-width:100%}\n\n  .selectRoom small{font-size:.68rem;display:block;margin-bottom:3px;font-weight:400}\n  .selectRoom>span:not(.pill){grid-row:2;font-size:.86rem;align-self:start}\n  .roomLine .pill{grid-area:1/3/2/5;justify-self:end;margin-right:24px;font-size:.72rem;max-width:calc(100% - 24px)}\n  .selectRoom>span:nth-child(5){text-align:right}\n  .fields{grid-template-columns:1fr}\n  .scroll{display:none}\n  #timeline{display:block}\n  .selectRoom svg{grid-area:1/4/2/5;justify-self:end}\n  .selectRoom>span:not(.pill){grid-row:2}\n  #logs .line{align-items:center}\n}\n@media(max-width:590px){\n  header{display:grid;grid-template-columns:1fr auto;position:relative;padding-bottom:27px}\n  h1{font-size:1.42rem}\n  .subhead{position:absolute;bottom:0;left:0;gap:7px;font-size:.73rem}\n  #stamp:not(:first-child){padding-left:7px}\n  .connection{position:absolute;bottom:0;right:0;font-size:.73rem;gap:5px}\n  .nav a{font-size:.72rem}\n  #todayEco em{font-size:.69rem}\n  .kpis article{padding:13px}\n  .kpis small{font-size:.71rem}\n  .energy strong{font-size:1.32rem}\n  .bar{font-size:.66rem}\n  #bars{margin-inline:-4px}\n  .graph{padding-bottom:6px}\n  dialog{width:100%;max-width:100%;max-height:94dvh;margin:auto 0 0;border-radius:18px 18px 0 0}\n\n  .saveActions{padding-bottom:calc(8px + env(safe-area-inset-bottom))}\n}\n@media(max-width:370px){\n  :host{--pad:12px}\n  .kpis article{padding:11px}\n  .kpis svg{display:none}\n  .kpis article>[data-icon]{padding:0}\n  .kpis strong{font-size:1.48rem}\n  #todayEco em{font-size:.63rem}\n  .subhead,.connection{font-size:.67rem}\n  .tabs button{padding-inline:5px}\n  .graph .line{gap:5px}\n  .legend{gap:6px}\n  #roomPick{max-width:29%;font-size:.875rem}\n  .selectRoom>span:not(.pill){font-size:.77rem}\n  .selectRoom small{font-size:.64rem}\n  .bar{font-size:.61rem}\n}\n@media(max-height:460px){\n  .nav a{flex-direction:row;min-height:44px}\n  dialog{max-height:98dvh}\n  #form>.line:first-child{position:static}\n}\n\n/* A single navigation destination per workflow. */\n#title:focus{outline:none}\n#more{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:var(--gap);align-items:start}\n#more .panel:nth-child(2){grid-area:1/2/3/3}\n#more h2{margin-bottom:16px}\n#more h3{margin:12px 0 4px}\n#more p{color:var(--sub);line-height:1.8}\n.switchLine,.roomHead,.roomHead>div{display:flex;align-items:center;justify-content:space-between;gap:15px}\n.switchLine button{flex:none}\n#pause{color:var(--teal);border-color:var(--teal)}\n#pause.resume{background:var(--teal);color:white}\n#serviceInfo .pair,#statusRows .pair,#equipment .pair{padding:10px 0;border-bottom:1px solid var(--line)}\n#serviceInfo .pair:last-child,#statusRows .pair:last-child,#equipment .pair:last-child{border:0}\n#overview:not([data-page=overview]) :is(.kpis,.roomPanel,.statusPanel),\n#overview:not([data-page=room]) :is(.control,.detailPanel),\n#overview:not([data-page=trends]) #logs,\n#overview[data-page=room] .graph{display:none}\n.statusPanel{grid-area:control;align-self:stretch;display:flex;flex-direction:column}\n#statusRows{flex:1;display:grid;margin:10px 0}\n#statusNote{font-size:.77rem}\n[data-page=trends] .layout{grid-template-areas:\"trend energy\" \"logs logs\"}\n#logs{grid-area:logs}\n#logNote,#noLog{margin:10px 0}\n[data-page=room] .layout{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);grid-template-areas:\"control detail\" \"energy detail\"}\n.detailPanel{grid-area:detail}\n#equipment{margin-top:14px}\n#equipment b,#timeline b{white-space:pre-line}\n.roomHead>div{flex-direction:column;gap:3px}\n.roomHead h2{font-size:1.35rem;text-align:center}\n.roomHead button{border-color:var(--line);border-radius:50%}\n#current{display:grid;grid-template-columns:1fr 1fr;margin:20px 0;gap:12px}\n#current>div{background:#f7f9f7;border-radius:10px;padding:16px}\n#current span{display:flex;gap:6px;color:var(--sub);align-items:center;font-size:.875rem}\n#current svg{color:var(--teal);width:1.12rem}\n#current b{display:block;font-size:1.55rem;margin-top:6px;letter-spacing:-.03em}\n.controlActions{border-top:1px solid var(--line);margin-top:16px;padding-top:16px}\n#timeline details{border-top:1px solid var(--line)}\n#timeline summary{display:flex;align-items:center;gap:9px;justify-content:space-between;padding:14px 0}\n#timeline summary:after{content:\"＋\";color:var(--teal)}\n#timeline details[open] summary:after{content:\"−\"}\n#timeline summary b{color:var(--teal)}\n#timeline .pair{align-items:start;font-size:.83rem}\n#switchCard{touch-action:pan-y pinch-zoom}\n#switchCard button{touch-action:manipulation}\n@media(max-width:960px){\n  [data-page=overview] .layout{grid-template-areas:\"trend control\" \"rooms rooms\" \"energy energy\"}\n  [data-page=trends] .layout{grid-template-areas:\"trend trend\" \"energy energy\" \"logs logs\"}\n  .energy .bar i{min-width:8px}\n  #current>div{padding:12px}\n}\n@media(max-width:760px){\n  [data-page=overview] .layout{grid-template-areas:\"trend\" \"rooms\" \"control\" \"energy\"}\n  [data-page=trends] .layout{grid-template-areas:\"trend\" \"logs\" \"energy\"}\n  [data-page=room] .layout{grid-template-columns:minmax(0,1fr);grid-template-areas:\"control\" \"detail\" \"energy\"}\n  #more{grid-template-columns:minmax(0,1fr)}\n  #more .panel:nth-child(2){grid-area:auto}\n  .switchLine{align-items:stretch;flex-direction:column}\n  #current{gap:9px;margin:16px 0}\n  #current span{font-size:.78rem}\n  #current b{font-size:1.32rem}\n  #timeline{max-height:62dvh;overflow:auto}\n  #logs .line h2{font-size:.96rem}\n  #download{font-size:.78rem;padding:6px 9px}\n  #download svg{width:1rem}\n  .roomHead h2{font-size:1.16rem}\n  .statusPanel .pair{padding-block:7px}\n}\n@media(max-width:590px){\n  header{padding-bottom:0;grid-template-columns:minmax(0,1fr) auto}\n  .tools{gap:2px;align-self:start}\n  .connection,.subhead{position:static}\n  .subhead{margin-right:-110px;gap:9px;max-width:calc(100vw - 36px)}\n  .tools .icon{margin-right:-8px}\n  .connection{font-size:.76rem}\n  .kpis article{padding:13px}\n  .kpis article>[data-icon]{padding-right:0;gap:6px}\n  .kpis svg{position:static;width:17px;height:17px;background:transparent;padding:0;display:block}\n}\n@media(max-width:370px){\n  #current>div,.kpis article{padding:10px}\n  #current b{font-size:1.14rem}\n  #current span,.kpis article>[data-icon]{font-size:.73rem}\n  .kpis small{font-size:.67rem}\n  #download svg{display:none}\n  #current{gap:6px}\n}\n\n#previewRoom{color:var(--teal);font-size:.9rem;font-weight:600;max-width:40%}\n[data-page=overview] #roomPick,[data-page=trends] #previewRoom{display:none}\n#form{scroll-padding-block:68px 110px}\n#edit{scroll-padding-block:72px 112px}\n.saveActions{display:block}\n#error{margin-bottom:6px}\n#switchCard .roomHead button,#form .close{min-width:44px}\n#switchCard .roomHead button:disabled{opacity:.42}\n#timeline summary:focus-visible{outline-offset:-2px}\n.nav a:focus-visible{outline-offset:-1px}\n#logs .scroll{scrollbar-gutter:stable}\n#statusRows .pair,#equipment .pair{gap:12px}\n@media(max-width:960px){\n  .tabs button{min-width:44px}\n  #more h3{margin-top:0}\n  .help h3:not(:first-child){margin-top:15px}\n}\n@media(max-width:590px){\n  dialog#edit{position:fixed;inset:auto 0 0}\n  #form>.line:first-child{top:0}\n  #form .fields>label{min-height:66px}\n  .saveActions{bottom:0;position:sticky}\n  #form label{font-size:.92rem}\n  #form input:not([type=checkbox]),#form select{font-size:1rem}\n  #current b{font-variant-numeric:tabular-nums}\n}\n@media(max-width:375px){\n  .fields{grid-template-columns:minmax(0,1fr)}\n  #form .saveActions button{font-size:.85rem;padding-inline:10px}\n  #equipment .pair{display:grid;gap:3px}\n  #equipment .pair span{max-width:none}\n  #equipment .pair b{text-align:left}\n}\n@media(max-height:375px){\n  #form>.line:first-child{position:static}\n  .saveActions{padding-block:3px}\n  #error{font-size:.78rem;padding:4px 7px;max-height:4.5em;overflow:auto}\n}\n\n#form>.line:first-child,.saveActions{margin-inline:calc(-1 * var(--pad));padding-inline:var(--pad)}\n#form>.line:first-child{padding-top:10px}\n#form input,#form select{scroll-margin-block:18px}\n#logs th:nth-child(6){width:10%}\n#current b,.kpis strong{overflow-wrap:normal}\n.brandFoot span{line-height:1.4}\n#title{min-width:0}\n@media(max-width:760px){\n  #form>.line:first-child,.saveActions{padding-inline:var(--pad)}\n  .saveActions{padding-bottom:max(10px,env(safe-area-inset-bottom))}\n  #current b,.kpis strong{overflow-wrap:anywhere}\n}\n@media(max-width:590px){\n  .subhead{margin-right:0;max-width:none}\n  header>div:first-child{display:contents}\n  header{grid-template-columns:minmax(0,1fr) auto;gap:0 4px}\n  h1{grid-area:1/1}\n  .subhead{grid-area:2/1/3/3;margin-top:1px}\n  .tools{grid-area:1/2}\n}\n\n/* Minimal Warm, from the user-supplied Lovelace design package. */\n:host{--bg:#F8F7F4;--card:#FFFFFF;--ink:#1F2429;--sub:#666A71;--teal:#4D6C89;\n  --brand-accent:#5B7B9A;--soft:#EDF2F6;--line:#E9E6E0;--warn:#85513E;--amber:#F5EBE5;--pad:20px;--radius:18px}\n.panel,.kpis article,dialog{border:0;box-shadow:none}\nbutton,input,select{border-color:var(--line)}\naside{background:var(--bg);border:0}\n:focus-visible{outline-color:var(--teal)}\n.brand span,button.primary{background:var(--teal);color:#fff}\nbutton.primary:enabled:hover{background:#3B5874;color:#fff}\nbutton:enabled:hover,a:hover,.source:hover{color:#38536E;background:var(--soft)}\n.panel,.kpis article{padding:var(--pad)}\n.kpis article:first-child strong{font-size:clamp(2.35rem,4vw,3.25rem);font-weight:350;line-height:1}\n#roomDots{display:flex;max-width:min(100%,270px);justify-content:center;flex-wrap:wrap;gap:2px}\n#roomDots button{position:relative;border:0;background:none;width:44px;height:44px;min-width:44px;padding:0}\n#roomDots button:before{content:\"\";width:7px;height:7px;border-radius:100%;background:#A7ABAE}\n#roomDots button[aria-pressed=true]:before{background:var(--teal);width:10px;height:10px}\n.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n#current{grid-template-columns:repeat(3,minmax(0,1fr));text-align:center}\n#current>div{background:none;border:none;padding:7px 4px;justify-items:center}\n#current>div:first-child,#current>div:last-child{grid-column:1/-1}\n#current>div:first-child b{font-weight:350;font-size:clamp(2.75rem,4vw,3.25rem);line-height:1.15}\n#current>div>span{justify-content:center;text-align:center}\n#first:not([hidden]) #firstTitle,#first:not([hidden]) #firstInfo{margin-inline:auto}\n#first:not(:has(#retry:not([hidden]))) p:after{content:\"\";display:block;width:min(260px,80%);height:4px;margin:16px auto;border-radius:99px;\n background:#E6E5E1;animation:placeholderFade 2s ease-in-out infinite}\n@keyframes placeholderFade{50%{opacity:.45}}\n@media(prefers-reduced-motion:reduce){#first p:after{animation:none!important}}\n#bars i{width:min(12px,65%);margin-inline:auto;background:#E6E5E1}\n#bars .today i{background:var(--brand-accent)}\n.stepper{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:2px;align-items:center}\n.stepper button{height:44px;padding:0}\n.stepper input{text-align:center}\n#confirmRemove{width:min(calc(100% - 32px),440px);inset:0;margin:auto;padding:24px;border:0;border-radius:18px}\n#confirmRemove p{color:var(--sub);margin-block:12px 20px}\n#confirmDelete{color:#883C30}\n@media(max-width:760px){\n main{padding-left:20px;padding-right:20px}\n .kpis{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:#fff;border-radius:18px;padding:12px}\n .kpis article{padding:5px;background:transparent}\n .kpis article:first-child{grid-column:1/-1;padding-block:10px}\n .kpis article:first-child strong{font-size:3rem}\n .kpis article:not(:first-child) strong{font-size:1.25rem}\n .kpis article>[data-icon]{padding:0;font-size:.72rem}\n .kpis svg{width:14px;height:14px}\n .kpis article:not(:first-child) small{font-size:.65rem}\n .panel{padding:18px}\n .layout{gap:24px}\n #roomDots{max-width:min(100%,226px)}\n #brand{font-size:1rem}\n #current{column-gap:2px}\n #current>div>span{font-size:.7rem}\n .plot{min-height:160px}\n}\n@media(max-width:375px){\n #form .fields{grid-template-columns:minmax(0,1fr)}\n #form .fields>label{border-bottom:.5px solid var(--line);padding-bottom:8px}\n .kpis{padding:8px}\n .kpis article>[data-icon]{gap:4px}\n}\n#goalLegend:before{border-top:1.2px dashed #777B82}\n.legend span:before{border-top-width:1.5px;border-top-color:var(--brand-accent)}\n#bars .bar:last-child i{background:var(--brand-accent)}\n.roomSummary{display:none}\n@media(max-width:760px){\n .selectRoom{grid-template-columns:minmax(0,1fr) auto 18px;gap:3px 8px;min-height:64px;padding:8px 4px}\n .selectRoom>b:first-child{grid-area:1/1;margin:0}\n .selectRoom>span:nth-child(2){grid-area:1/2/3/3;margin:0;padding:0;align-self:center;justify-self:end}\n .selectRoom>span:nth-child(2)>small{display:none}\n .selectRoom>span:nth-child(2)>span{font-size:1.5rem;line-height:1.2;font-weight:400}\n .selectRoom>span:nth-child(n+3):nth-child(-n+6){display:none}\n .selectRoom>svg{grid-area:1/3/3/4;align-self:center;margin:0}\n .selectRoom .roomSummary{display:block;grid-area:2/1;font-size:.73rem;color:var(--sub)}\n}\n#energy,.statusPanel .line{position:relative}\n.nativePreparing{position:absolute;inset-inline:0;visibility:hidden;pointer-events:none}\n#nativeBars{min-width:0}\n#nativeBars{max-width:100%;overflow:clip}\n#nativeBars.nativePreparing{inset-inline:var(--pad)}\n.nativeBarLabels{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center;color:var(--sub);font-size:.64rem}\n.nativeBarLabels>span{display:grid;gap:3px}\n.nativeBarLabels>span:last-child{color:var(--teal)}\n\n:host{display:block;position:relative;min-height:280px;color:var(--ink);background:var(--bg);}\naside{position:sticky;top:0;width:100%;padding:8px 20px;border:0;background:var(--bg);display:block;}\naside .brand,aside .brandFoot{display:none;}\naside .nav{display:flex;margin:0;justify-content:center;gap:8px;}\nmain{padding-inline:20px;}\n@media(max-width:760px){\n aside{position:fixed;top:auto;bottom:0;z-index:3;border:0;padding-bottom:max(8px,env(safe-area-inset-bottom));}\n aside .nav{display:grid;}\n main{padding-bottom:calc(86px + env(safe-area-inset-bottom));}\n}\n";
const ROOM_HTML="\n<aside>\n  <div class=\"brand\"><span data-icon=\"home\"></span>家庭环境</div>\n  <nav class=\"nav\" aria-label=\"主导航\">\n    <a href=\"#overview\" data-icon=\"grid\" aria-label=\"全屋\" aria-current=\"page\">全屋</a>\n    <a href=\"#trends\" data-icon=\"trend\" aria-label=\"趋势\">趋势</a>\n    <a href=\"#more\" data-icon=\"more\" aria-label=\"更多\">更多</a>\n  </nav>\n  <div class=\"brandFoot\"><span data-icon=\"ha\">Home Assistant</span><small>家庭环境控制 · 1.3.0</small></div>\n</aside>\n<main id=\"overview\" data-page=\"overview\">\n<header>\n  <div><h1 id=\"title\" tabindex=\"-1\">全屋环境</h1><div class=\"subhead\"><span id=\"date\"></span><span id=\"stamp\" title=\"浏览器当地时间\">等待首次采样</span></div></div>\n  <div class=\"tools\">\n    <span class=\"connection\" id=\"connection\" role=\"status\">正在连接</span>\n    <button id=\"refresh\" hidden class=\"icon\" data-icon=\"refresh\" aria-label=\"重新读取状态\" title=\"重新读取状态\"></button>\n  </div>\n</header>\n<div class=\"notice\" id=\"alert\" role=\"alert\" hidden></div>\n<div class=\"notice\" id=\"writeError\" role=\"alert\" hidden></div>\n<div class=\"notice\" id=\"inflight\" role=\"status\" hidden></div>\n<div id=\"first\" class=\"panel\"><h2 id=\"firstTitle\">正在读取房间状态</h2><p id=\"firstInfo\">等待应用返回首次数据…</p><button id=\"retry\" hidden data-icon=\"refresh\">重新连接</button></div>\n<section id=\"empty\" class=\"panel\" hidden><h2>从一个房间开始</h2><p>选择已经接入 HA 的空调和独立温湿度计。启用后直接按 PI 控制，空调关机时不主动开机。</p>\n<p>请先暂停其他平台对该房间的自动调温。湿度参考仅用于监测。</p><button id=\"begin\" class=\"primary\">绑定第一个房间</button></section>\n<section id=\"more\" hidden>\n  <div class=\"panel\"><h2>全屋控制</h2>\n    <div class=\"switchLine\"><div><h3 id=\"globalState\"></h3><p>暂停不会关闭空调，并保留各房间启用设置。已发出的指令仍可能生效，恢复后只调控已启用的房间。</p></div>\n      <button id=\"pause\" disabled><span data-icon=\"pause\"></span><span id=\"pauseText\">全部暂停</span></button>\n    </div>\n  </div>\n  <div class=\"panel\"><h2>运行信息</h2><div id=\"serviceInfo\"></div></div>\n  <div class=\"panel help\"><div class=\"line\"><h2>房间管理</h2><button id=\"add\" data-icon=\"plus\" disabled>添加房间</button></div><h3>控制说明</h3>\n    <h3>温度与湿度</h3><p>以独立温度计为准。生效目标包含节电调整，空调回报设温是设备当前报告的设定值。湿度仅监测，并在制冷时参与体感补偿。</p>\n    <h3>手动操作</h3><p>使用遥控器前先暂停对应房间。只想自行调风时，在房间设置中关闭智能调风。</p>\n    <h3>节电时长</h3><p>按 HA 本地日期记录已确认区间，跨日拆分。不同房间同时节电会分别计时，不能据此推算用电量。</p>\n  </div>\n</section>\n<div id=\"dashboard\" hidden>\n  <div id=\"globalNotice\" class=\"notice\" hidden>全屋已暂停，前往「更多」可恢复。</div>\n  <div class=\"kpis\">\n    <article><span data-icon=\"temp\">平均室温</span><strong id=\"tempAvg\">—</strong><small id=\"tempCount\"></small></article>\n    <article><span data-icon=\"drop\">平均湿度</span><strong id=\"rhAvg\">—</strong><small id=\"rhCount\"></small></article>\n    <article><span data-icon=\"rooms\">已启用房间</span><strong id=\"counts\">—</strong><small id=\"running\"></small></article>\n    <article><span data-icon=\"leaf\">今日节电时长</span><strong id=\"todayEco\">—</strong><small>各房间时长相加</small></article>\n  </div>\n  <div class=\"layout\">\n    <section class=\"panel statusPanel\">\n      <div class=\"line\"><h2>调控状态</h2><span id=\"statusFlag\" class=\"pill\"></span><div id=\"nativeStatus\" hidden inert aria-hidden=\"true\"></div></div>\n      <div id=\"statusRows\"></div>\n      <small id=\"statusNote\"></small>\n    </section>\n    <section class=\"panel graph\" id=\"chartPanel\">\n      <div class=\"line\">\n        <h2>环境趋势</h2>\n        <span id=\"previewRoom\"></span><select id=\"roomPick\" aria-label=\"趋势房间\"></select>\n        <div class=\"tabs\" aria-label=\"趋势指标\" role=\"group\">\n          <button id=\"showTemp\" aria-pressed=\"true\">温度</button><button id=\"showRh\" aria-pressed=\"false\">湿度</button>\n        </div>\n      </div>\n      <div class=\"legend\"><span id=\"legend\">实测室温</span><span id=\"goalLegend\">生效目标</span><small>近 24 小时</small></div>\n      <div class=\"plot\"><canvas id=\"trend\" role=\"img\" tabindex=\"0\" aria-label=\"近 24 小时趋势，左右方向键逐条查看\"></canvas>\n      <div id=\"graphMessage\" hidden></div><button id=\"retryHistory\" hidden>重新读取</button></div>\n      <div class=\"chartFoot\"><small id=\"chartTime\" aria-live=\"polite\">浏览器当地时间</small><small id=\"lastPoint\"></small></div>\n    </section>\n    <section class=\"panel control\" id=\"control\">\n      <div id=\"switchCard\" role=\"region\" aria-roledescription=\"轮播\" aria-label=\"房间切换\">\n        <div class=\"roomHead\">\n          <button id=\"prev\" class=\"icon\" data-icon=\"prev\" aria-label=\"上一间\"></button>\n          <div aria-live=\"polite\" aria-atomic=\"true\"><h2 id=\"roomTitle\"></h2><small id=\"position\" class=\"sr-only\"></small><div id=\"roomDots\" role=\"group\" aria-label=\"切换房间\"></div></div>\n          <button id=\"next\" class=\"icon\" data-icon=\"next\" aria-label=\"下一间\"></button>\n        </div>\n        <div id=\"current\"></div>\n        <div class=\"line roomStatus\"><span id=\"roomFlag\" class=\"pill\"></span><span id=\"sampleAt\" class=\"muted\"></span></div>\n      </div>\n      <div class=\"controlActions\"><button id=\"settings\" data-icon=\"gear\">房间设置</button><button id=\"toggle\" class=\"primary\" aria-describedby=\"pauseNote\"></button></div>\n      <small id=\"pauseNote\">暂停不会关闭空调，已发出的指令仍可能生效。</small>\n    </section>\n    <section class=\"panel detailPanel\">\n      <h2>设备与调控</h2><div id=\"equipment\"></div>\n      <details id=\"diagnostics\"><summary>控制诊断</summary><div id=\"diagnosticRows\"></div></details>\n    </section>\n    <section class=\"panel roomPanel\" id=\"rooms\">\n      <div class=\"line\"><h2>房间概览</h2></div>\n      <div class=\"roomGrid titles\" aria-hidden=\"true\"><span>房间</span><span>实测室温</span><span>湿度</span><span>生效目标</span><span>空调回报设温</span><span>状态</span></div>\n      <div id=\"cards\"></div>\n    </section>\n    <section class=\"panel energy\" id=\"energy\" tabindex=\"-1\">\n      <div class=\"line\"><h2>节电模式时长</h2><span class=\"muted\">近 7 日</span></div>\n      <strong id=\"weekTotal\">—</strong>\n      <div id=\"bars\"></div><div id=\"nativeBars\" hidden aria-hidden=\"true\"></div>\n      <small id=\"weekInfo\"></small>\n      <small>按 HA 日期汇总各房间已确认时长，重叠时段分别累计。缺测不补算。</small>\n    </section>\n    <section class=\"panel\" id=\"logs\">\n      <div class=\"line\"><h2 id=\"logTitle\">最近决策</h2><button id=\"download\" data-icon=\"export\">导出日志</button></div>\n      <p class=\"muted\" id=\"logNote\"></p>\n      <div id=\"noLog\" hidden>最近 24 小时暂无记录</div>\n      <div class=\"scroll\"><table><thead><tr><th>时间</th><th>室温</th><th>目标</th><th>积分</th><th>输出</th><th>空调回报设温</th><th>实际风档</th><th>调温 · 请求 → 回读</th><th>调风 · 请求 → 回读</th></tr></thead><tbody></tbody></table></div>\n      <div id=\"timeline\"></div>\n    </section>\n  </div>\n</div>\n<footer>调温每 2 分钟 · 调风每分钟 · 日志保留 14 天</footer>\n</main>\n<dialog id=\"edit\" aria-labelledby=\"heading\"><form id=\"form\">\n<div class=\"line\"><h2 id=\"heading\">添加房间</h2><button type=\"button\" class=\"close\" aria-label=\"关闭\">×</button></div>\n<div class=\"fields\">\n<label>房间名称<input name=\"name\" maxlength=\"20\" required placeholder=\"输入名称\"></label>\n<label>空调<select name=\"ac\" required></select></label>\n<label>独立温度计（°C）<select name=\"temp\" required></select></label>\n<label>湿度计（制冷必选）<select name=\"rh\"></select></label>\n<label>制热室温目标 °C<span class=\"stepper\"><button type=\"button\" data-step-field=\"heat\" data-dir=\"-1\" aria-label=\"降低制热目标\">−</button><input name=\"heat\" type=\"number\" min=\"16\" max=\"28\" step=\".1\" required><button type=\"button\" data-step-field=\"heat\" data-dir=\"1\" aria-label=\"提高制热目标\">+</button></span></label>\n<label>制冷体感目标 °C<span class=\"stepper\"><button type=\"button\" data-step-field=\"cool\" data-dir=\"-1\" aria-label=\"降低制冷目标\">−</button><input name=\"cool\" type=\"number\" min=\"16\" max=\"30\" step=\".1\" required><button type=\"button\" data-step-field=\"cool\" data-dir=\"1\" aria-label=\"提高制冷目标\">+</button></span></label>\n<label>湿度参考 %<input name=\"humidity\" type=\"number\" min=\"30\" max=\"80\" required></label>\n</div>\n<fieldset><legend>人在传感器 · 可多选</legend>\n<div id=\"sources\"></div>\n<small id=\"selected\"></small>\n<label class=\"check\"><input type=\"checkbox\" name=\"night_guard\">夜间保持舒适温度（卧室建议开启）</label>\n<small>任一传感器检测到活动就恢复舒适目标。静坐或睡眠可能没有移动信号。夜间时段与下方风速设置共用。</small>\n</fieldset>\n<div class=\"line\"><label for=\"eco\">节电系数</label><b id=\"strength\"></b></div>\n<input type=\"range\" id=\"eco\" name=\"eco\" min=\"0\" max=\"100\" step=\"5\"><small id=\"saving\"></small>\n<details><summary>PI 参数与智能风速</summary>\n<nav id=\"presets\"><button type=\"button\" data-p=\"1\" data-i=\"0.5\">1.0 / 0.5</button><button type=\"button\" data-p=\"1\" data-i=\"0.3\">1.0 / 0.3</button><button type=\"button\" data-p=\"1.4\" data-i=\"0.3\">1.4 / 0.3</button></nav>\n<div class=\"fields\">\n<label>比例增益 Kp<input name=\"kp\" type=\"number\" min=\"0\" max=\"3\" step=\".05\" required></label>\n<label>积分增益 Ki<input name=\"ki\" type=\"number\" min=\"0\" max=\"1\" step=\".05\" required></label></div>\n<label class=\"check\"><input type=\"checkbox\" name=\"fan\">制热时自动调风</label>\n<div id=\"fanFields\" hidden><div class=\"fields\">\n<label>最小固定风<select name=\"low\"></select></label><label>中风<select name=\"medium\"></select></label>\n<label>高风<select name=\"high\"></select></label></div>\n<small>核对设备实际风档。夜间最高中风，非制热模式不调风。</small></div>\n<div class=\"fields\"><label>夜间开始<input type=\"time\" name=\"night\" required></label>\n<label>夜间结束<input type=\"time\" name=\"morning\" required></label></div></details>\n<label class=\"check\"><input type=\"checkbox\" name=\"enabled\">保存后启用控制</label>\n<p id=\"note\"></p>\n<dialog id=\"confirmRemove\"><div class=\"confirmPanel\"><h2>删除房间？</h2><p>将删除房间配置与应用内日志，已发出的空调设定会保留。</p><div class=\"line\"><button type=\"button\" id=\"keepRoom\">保留房间</button><button type=\"button\" id=\"confirmDelete\" class=\"danger\">确认删除</button></div></div></dialog>\n<div class=\"saveActions\"><p id=\"error\" role=\"alert\" hidden></p><div class=\"line\"><button type=\"button\" id=\"remove\" class=\"danger\">删除房间</button><button class=\"primary\" id=\"save\">保存并控制</button></div></div>\n</form></dialog>\n";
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
// Mirrors Home Assistant's same-origin, user-authenticated Supervisor ingress
// setup. Does not read an HA token or accept a URL from dashboard configuration.
const APP_SLUG = /^(?:[a-z0-9]{1,64}_)?room_environment$/;
const INGRESS = /^\/api\/hassio_ingress\/[A-Za-z0-9_-]{8,128}\/?$/;
const SESSION = /^[A-Za-z0-9_-]{8,256}$/;
const READ = /^\.\/(?:status|history\/r(?:[1-9]|1[0-2]))$/;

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
    if (!(write ? options.method === "POST" && options.headers?.["X-Room-UI"] === "1" &&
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
