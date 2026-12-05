"""Folds the damage panel chain. Run from the repo root.
  python tools/fold_dmg_ui.py           -> checks everything, writes nothing
  python tools/fold_dmg_ui.py --apply   -> does it
Before: dmgHtml and dmgWire were replaced five and three times (scripts 02, 03, 04, 13, 25), each wrapping the previous one.
After: 01g builds the panel (dmgHtmlBase, dmgWireBase) and runs a list of steps in load order. A script that adds to the panel
calls dmgHtmlStep(function (h) {...return h;}) and dmgWireStep(function (box) {...}). The step code itself is unchanged.
Run add_dmg_ui_tests.py first and make sure Self-test passes (with a character loaded)."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
FILES = ["01g-damage-ui-character.js", "02-paste-stats.js", "03-ui-layout.js", "04-ov-collapse.js", "13-passive-values.js", "25-combat-buffs.js"]
raw, T, NL = {}, {}, {}
for f in FILES:
    p = S / f
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
    raw[f] = p.read_bytes().decode("utf-8"); NL[f] = "\r\n" if "\r\n" in raw[f] else "\n"; T[f] = raw[f].replace("\r\n", "\n")
allx = {p.name: p.read_bytes().decode("utf-8").replace("\r\n", "\n") for p in S.glob("*.js")}
def die(msg): sys.exit(msg + " Nothing changed. Send me this message.")
if "DMG_HTML_STEPS" in T["01g-damage-ui-character.js"]: sys.exit("Already done.")
if "function dp(" not in allx.get("34-selftest.js", ""): die("Run add_dmg_ui_tests.py first (the tests are the safety net for this change).")
for nm in ("DMG_HTML_STEPS", "DMG_WIRE_STEPS", "dmgHtmlStep", "dmgWireStep", "dmgHtmlBase", "dmgWireBase"):
    for other, tx in allx.items():
        if re.search(r"(?<![\w$.])%s(?![\w$])" % nm, tx): die("The name %s is already used in %s." % (nm, other))
def once(t, pat, what, flags=0):
    m = list(re.finditer(pat, t, flags))
    if len(m) != 1: die("%s: expected exactly one match, found %d." % (what, len(m)))
    return m[0]
def swap(t, old, new, what):
    if t.count(old) != 1: die("%s: expected exactly one match, found %d." % (what, t.count(old)))
    return t.replace(old, new, 1)

# ---- 01g
t = T["01g-damage-ui-character.js"]
t = swap(t, "function dmgHtml(){const c=state.char;if(!c)return '';", "function dmgHtmlBase(){const c=state.char;if(!c)return '';", "01g: dmgHtml")
t = swap(t, "function dmgWire(box){const d=box.querySelector('#dmgbox');if(!d)return;", "function dmgWireBase(box){const d=box.querySelector('#dmgbox');if(!d)return;", "01g: dmgWire")
REG = """/* The damage panel is built in steps. dmgHtmlBase() makes the panel. A script that adds to it registers a step:
   dmgHtmlStep(function (h) { ...; return h; }) changes the panel's HTML, dmgWireStep(function (box) { ... }) attaches its buttons.
   Steps run in the order the scripts load. */
const DMG_HTML_STEPS=[],DMG_WIRE_STEPS=[];
function dmgHtmlStep(f){DMG_HTML_STEPS.push(f);}
function dmgWireStep(f){DMG_WIRE_STEPS.push(f);}
function dmgHtml(){let h=dmgHtmlBase();for(const f of DMG_HTML_STEPS)h=f(h);return h;}
function dmgWire(box){dmgWireBase(box);for(const f of DMG_WIRE_STEPS)f(box);}
"""
m = once(t, r"^function renderChar\(\)\{", "01g: renderChar", re.M)
t = t[:m.start()] + REG + t[m.start():]
T["01g-damage-ui-character.js"] = t

# ---- 02, 03, 04: same plumbing
HS = {"02-paste-stats.js": ("const oH=window.dmgHtml;\nwindow.dmgHtml=function(){let h=oH();if(!h)return h;", "return h.replace('<div class=\"dmg-grid\">',box+chk+'<div class=\"dmg-grid\">');};\nconst oW=window.dmgWire;\nwindow.dmgWire=function(box){oW(box);", "return h.replace('<div class=\"dmg-grid\">',box+chk+'<div class=\"dmg-grid\">');});\ndmgWireStep(function(box){", "yourself.';}};};", "yourself.';}};});"),
      "03-ui-layout.js": ("const oH=window.dmgHtml;\nwindow.dmgHtml=function(){const h=oH();if(!h)return h;", " return d.innerHTML;};\nconst oW=window.dmgWire;\nwindow.dmgWire=function(box){oW(box);", " return d.innerHTML;});\ndmgWireStep(function(box){", "charOpenInSoulbind(b.dataset.copen2);});}};", "charOpenInSoulbind(b.dataset.copen2);});}});"),
      "04-ov-collapse.js": ("const oH=window.dmgHtml;\nwindow.dmgHtml=function(){const h=oH();if(!h)return h;", " return d.innerHTML;};\nconst oW=window.dmgWire;\nwindow.dmgWire=function(box){oW(box);", " return d.innerHTML;});\ndmgWireStep(function(box){", "state.ui.dmg.ovOpen=t.open;save();}}},true);}};", "state.ui.dmg.ovOpen=t.open;save();}}},true);}});")}
for f, (a, b, b2, c, c2) in HS.items():
    t = T[f]
    t = swap(t, a, "dmgHtmlStep(function(h){if(!h)return h;", f + ": start of the dmgHtml wrapper")
    t = swap(t, b, b2, f + ": between the two wrappers")
    t = swap(t, c, c2, f + ": end of the dmgWire wrapper")
    if re.search(r"\boH\b|\boW\b", t): die("%s: oH or oW is still used." % f)
    T[f] = t

# ---- 13
t = T["13-passive-values.js"]
t = swap(t, "  const oHtml = window.dmgHtml;\n  window.dmgHtml = function () {\n    let h = oHtml.apply(this, arguments);\n    try { h = decorate(h); } catch (e) { console.error(e); }\n    return h;\n  };\n",
            "  dmgHtmlStep(function (h) {\n    try { h = decorate(h); } catch (e) { console.error(e); }\n    return h;\n  });\n", "13: dmgHtml wrapper")
if "oHtml" in t: die("13: oHtml is still used.")
T["13-passive-values.js"] = t

# ---- 25
t = T["25-combat-buffs.js"]
t = swap(t, "  const oHtml = window.dmgHtml;\n  window.dmgHtml = function () {\n    const h = oHtml.apply(this, arguments); if (!h) return h;\n",
            "  dmgHtmlStep(function (h) {\n    if (!h) return h;\n", "25: start of the dmgHtml wrapper")
t = swap(t, "    const k = h.lastIndexOf('</details>'); return k >= 0 ? h.slice(0, k) + panel() + h.slice(k) : h + panel();\n  };\n",
            "    const k = h.lastIndexOf('</details>'); return k >= 0 ? h.slice(0, k) + panel() + h.slice(k) : h + panel();\n  });\n", "25: end of the dmgHtml wrapper")
if "oHtml" in t: die("25: oHtml is still used.")
T["25-combat-buffs.js"] = t

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for f in FILES: print("  - %s: %+d characters" % (f, len(T[f]) - len(raw[f].replace("\r\n", "\n"))))
if apply:
    for f in FILES: (S / f).write_bytes(T[f].replace("\n", NL[f]).encode("utf-8"))
    print("Done. Run bump_version.bat, start the program, load a character, click Self-test (all damage panel checks must PASS), then open the Character tab and try the buttons.")
