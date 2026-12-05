"""Folds the character page chain (renderChar and dmgApplyJson). Run from the repo root.
  python tools/fold_char_chain.py           -> checks everything, writes nothing
  python tools/fold_char_chain.py --apply   -> does it
Before: renderChar was replaced by 08 and 15, dmgApplyJson by 15 and 25, each wrapping the previous one.
After: 01g builds the page (renderCharBase) and runs steps registered with charRenderStep(function () {...}); 02 loads the file
(dmgApplyJsonBase) and runs steps registered with dmgApplyJsonStep(function (text, result) {...; return result;}).
The step code itself is unchanged. Run add_char_tests.py first and make sure Self-test passes (with a character loaded)."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
FILES = ["01g-damage-ui-character.js", "02-paste-stats.js", "08-char-json-full.js", "15-char-page.js", "25-combat-buffs.js"]
raw, T, NL = {}, {}, {}
for f in FILES:
    p = S / f
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
    raw[f] = p.read_bytes().decode("utf-8"); NL[f] = "\r\n" if "\r\n" in raw[f] else "\n"; T[f] = raw[f].replace("\r\n", "\n")
allx = {p.name: p.read_bytes().decode("utf-8").replace("\r\n", "\n") for p in S.glob("*.js")}
def die(msg): sys.exit(msg + " Nothing changed. Send me this message.")
if "CHAR_STEPS" in T["01g-damage-ui-character.js"]: sys.exit("Already done.")
if "function jsn(" not in allx.get("34-selftest.js", ""): die("Run add_char_tests.py first (the tests are the safety net for this change).")
if "DMG_HTML_STEPS" not in T["01g-damage-ui-character.js"]: die("Run fold_dmg_ui.py first.")
for nm in ("CHAR_STEPS", "charRenderStep", "renderCharBase", "dmgApplyJsonStep", "dmgApplyJsonBase", "JSON_STEPS"):
    for other, tx in allx.items():
        if re.search(r"(?<![\w$.])%s(?![\w$])" % nm, tx): die("The name %s is already used in %s." % (nm, other))
def swap(t, old, new, what):
    if t.count(old) != 1: die("%s: expected exactly one match, found %d." % (what, t.count(old)))
    return t.replace(old, new, 1)

t = T["01g-damage-ui-character.js"]
t = swap(t, "function renderChar(){charSelectOptions();", "function renderCharBase(){charSelectOptions();", "01g: renderChar")
if not t.rstrip().endswith("dmgWire(box);}"): die("01g: the file does not end with the end of renderChar.")
t = t.rstrip("\n") + "\n/* The Character tab is built by renderCharBase(); scripts that add to it register a step with charRenderStep(function () {...}). Steps run in load order. */\nconst CHAR_STEPS=[];\nfunction charRenderStep(f){CHAR_STEPS.push(f);}\nfunction renderChar(){renderCharBase();for(const f of CHAR_STEPS)f();}\n"
T["01g-damage-ui-character.js"] = t

t = T["02-paste-stats.js"]
t = swap(t, "window.dmgApplyJson=function(text){let j;try{j=JSON.parse(text);}catch(e){return 'That file is not valid JSON.';}", "const dmgApplyJsonBase=function(text){let j;try{j=JSON.parse(text);}catch(e){return 'That file is not valid JSON.';}", "02: dmgApplyJson")
t = swap(t, "side) are unchanged.');};\nasync function pickFile(fi){",
            "side) are unchanged.');};\n/* Scripts that add to the result register a step: window.dmgApplyJsonStep(function (text, result) { ...; return result; }). Steps run in load order. */\nconst JSON_STEPS=[];\nwindow.dmgApplyJsonStep=function(f){JSON_STEPS.push(f);};\nwindow.dmgApplyJson=function(text){let r=dmgApplyJsonBase(text);for(const f of JSON_STEPS)r=f(text,r);return r;};\nasync function pickFile(fi){", "02: end of dmgApplyJson")
T["02-paste-stats.js"] = t

t = T["08-char-json-full.js"]
t = swap(t, "  const prev = window.renderChar;\n  window.renderChar = function () {\n    const r = prev.apply(this, arguments);\n    try {\n      if (state.char) return r;\n      const box = document.getElementById('cresult');\n      if (!box || box.querySelector('#cjsonbtn')) return r;\n",
            "  charRenderStep(function () {\n    try {\n      if (state.char) return;\n      const box = document.getElementById('cresult');\n      if (!box || box.querySelector('#cjsonbtn')) return;\n", "08: start of the renderChar wrapper")
t = swap(t, "    } catch (e) { console.error(e); }\n    return r;\n  };\n  window.__charJsonOffline", "    } catch (e) { console.error(e); }\n  });\n  window.__charJsonOffline", "08: end of the renderChar wrapper")
if re.search(r"\bprev\b", t): die("08: prev is still used.")
T["08-char-json-full.js"] = t

t = T["15-char-page.js"]
t = swap(t, "  const oR = window.renderChar;\n  window.renderChar = function () { const r = oR.apply(this, arguments); try { decorate(); } catch (e) { console.error(e); } return r; };\n",
            "  charRenderStep(function () { try { decorate(); } catch (e) { console.error(e); } });\n", "15: renderChar wrapper")
t = swap(t, "  const oJ = window.dmgApplyJson;\n  if (typeof oJ === 'function') window.dmgApplyJson = function () { const r = oJ.apply(this, arguments); return /was not found in the file/.test(String(r)) ? r + ' To load a different character from a file, use \"Load characters.json\" at the top of this page.' : r; };\n",
            "  if (typeof window.dmgApplyJsonStep === 'function') window.dmgApplyJsonStep(function (text, r) { return /was not found in the file/.test(String(r)) ? r + ' To load a different character from a file, use \"Load characters.json\" at the top of this page.' : r; });\n", "15: dmgApplyJson wrapper")
if re.search(r"\boR\b|\boJ\b", t): die("15: oR or oJ is still used.")
T["15-char-page.js"] = t

t = T["25-combat-buffs.js"]
t = swap(t, "  const oJson = window.dmgApplyJson;\n  if (typeof oJson === 'function') window.dmgApplyJson = function (text) {\n    const r = oJson.apply(this, arguments);\n",
            "  if (typeof window.dmgApplyJsonStep === 'function') window.dmgApplyJsonStep(function (text, r) {\n", "25: start of the dmgApplyJson wrapper")
t = swap(t, "    } catch (e) { console.error(e); }\n    return r;\n  };\n\n  // ---- panel in the Character tab ----", "    } catch (e) { console.error(e); }\n    return r;\n  });\n\n  // ---- panel in the Character tab ----", "25: end of the dmgApplyJson wrapper")
if re.search(r"\boJson\b", t): die("25: oJson is still used.")
T["25-combat-buffs.js"] = t

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for f in FILES: print("  - %s: %+d characters" % (f, len(T[f]) - len(raw[f].replace("\r\n", "\n"))))
if apply:
    for f in FILES: (S / f).write_bytes(T[f].replace("\n", NL[f]).encode("utf-8"))
    print("Done. Run bump_version.bat, start the program, load a character, click Self-test (all checks must PASS), then try Load characters.json and switch characters.")
