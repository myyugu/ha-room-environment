"""Generate the optional HA Lovelace resource from the same audited UI source."""
from pathlib import Path
import argparse
import json
import re

ROOT = Path(__file__).resolve().parent.parent
app = ROOT / "room_environment"
native = ROOT / "lovelace"
target = native / "www" / "room-environment-card.js"


def build():
    html = app.joinpath("index.html").read_text().split('<body id="room-environment-app">', 1)[1].split("</body>", 1)[0]
    base = app.joinpath("style.css").read_text()
    # CSS is otherwise shared; scope the two root selectors to the card host.
    scoped = re.sub(r"\bbody\b", ":host", base.replace(":root", ":host"))
    scoped = scoped.replace(":host,h1,h2,h3,p", "h1,h2,h3,p")
    scoped += """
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
    return ("// Generated. Run python3 tools/build_lovelace.py to regenerate.\n"
            f"const ROOM_STYLE={json.dumps(scoped, ensure_ascii=False)};\n"
            f"const ROOM_HTML={json.dumps(html, ensure_ascii=False)};\n"
            + app.joinpath("ui.js").read_text().split('if(typeof document.getElementById',1)[0]
            + native.joinpath("ingress.mjs").read_text()
            + native.joinpath("visuals.mjs").read_text()
            + native.joinpath("card.mjs").read_text())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    source = build()
    if parser.parse_args().check:
        if source != target.read_text(encoding="utf-8"):
            raise SystemExit("Lovelace resource out of date")
    else:
        target.write_text(source, encoding="utf-8")
