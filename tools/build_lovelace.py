#!/usr/bin/env python3
"""Rebuild shared Lovelace assets, retaining the maintained native adapter tail."""
from pathlib import Path
import argparse
import json

ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/"room_environment"
CARD=ROOT/"lovelace/www/room-environment-card.js"
MARKER="// Mirrors Home Assistant's same-origin, user-authenticated Supervisor ingress"
STYLE_TAIL="""
:host{display:block;position:relative;min-height:280px;color:var(--ink);background:var(--bg);}
aside{position:sticky;top:0;width:100%;padding:8px 20px;border:0;background:var(--bg);display:block;}
aside .brand,aside .brandFoot{display:none;}
aside .nav{display:flex;margin:0;justify-content:center;gap:8px;}
main{padding-inline:20px;}
@media(max-width:760px){
 aside{position:fixed;top:auto;bottom:0;z-index:3;border:0;padding-bottom:max(8px,env(safe-area-inset-bottom));}
 aside .nav{display:grid;}
 main{padding-bottom:calc(86px + env(safe-area-inset-bottom));}
}
"""
LAUNCH='if(typeof document.getElementById==="function"&&document.getElementById("room-environment-app"))mountRoomEnvironment();'

def render(card):
    if card.count(MARKER)!=1:
        raise ValueError("native adapter marker missing or ambiguous")
    native=MARKER+card.split(MARKER,1)[1]
    visual_marker="const MAX_DAILY_ROOM_SECONDS ="
    if native.count(visual_marker)!=1:
        raise ValueError("native visuals marker missing or ambiguous")
    ingress=(ROOT/"lovelace/ingress.mjs").read_text(encoding="utf-8")
    native=ingress.rstrip()+"\n"+visual_marker+native.split(visual_marker,1)[1]
    css=(APP/"style.css").read_text(encoding="utf-8").replace(":root{",":host{").replace(
        "body,h1,h2,h3,p{","h1,h2,h3,p{").replace("body{",":host{").replace("body:has(",":host:has(")
    css+=STYLE_TAIL
    source=(APP/"index.html").read_text(encoding="utf-8")
    html=source.split("<body",1)[1].split(">",1)[1].rsplit("</body>",1)[0]
    i18n=(APP/"i18n.js").read_text(encoding="utf-8")
    ui=(APP/"ui.js").read_text(encoding="utf-8")
    if ui.count(LAUNCH)!=1 or not ui.endswith(LAUNCH+"\n"):
        raise ValueError("app entry mismatch")
    ui=ui[:-len(LAUNCH+"\n")]
    return ("// Generated. Run python3 tools/build_lovelace.py to regenerate.\n"
            +"const ROOM_STYLE="+json.dumps(css,ensure_ascii=False)+";\n"
            +"const ROOM_HTML="+json.dumps(html,ensure_ascii=False)+";\n"
            +i18n+"\n"+ui+native)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    old=CARD.read_text(encoding="utf-8")
    new=render(old)
    if args.check:
        if old!=new:
            raise SystemExit("Lovelace shared assets differ; regenerate")
    else:
        CARD.write_text(new,encoding="utf-8",newline="\n")
    print("Lovelace shared assets match")

if __name__=="__main__":
    main()
