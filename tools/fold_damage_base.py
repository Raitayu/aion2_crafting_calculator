"""Stage 1 of the damage-model fold. Run from the repo root.
  python tools/fold_damage_base.py           -> checks everything, writes nothing
  python tools/fold_damage_base.py --apply   -> does it
Moves the model functions and default values from script 02 into the damage-model files, and removes the
dead dmgSkillFactor override in script 05 (script 25 replaces it later anyway). Behavior stays the same."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv; S = root / "src" / "scripts"
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
files = {k: S / v for k, v in dict(defs="01f-damage-defaults.js", model="01f-damage-model.js", p02="02-paste-stats-v4.js", p05="05-speed-v8.js").items()}
for k, p in files.items():
    if not p.exists(): sys.exit("%s not found. Run this from the repo root; script 01f must already be split (tools/split_damage.py)." % p.name)
T = {k: rd(p) for k, p in files.items()}
def once(s, needle, what):
    if s.count(needle) != 1: sys.exit("Expected exactly one %s (found %d). Nothing changed. Send me this message." % (what, s.count(needle)))
    return s.index(needle)

if "window.dmgModelBase=function(s){" not in T["p02"]: sys.exit("Already done (script 02 no longer defines the model).")

# ---- 02: pull out the model functions and the default-value edits
p02 = T["p02"]
a = once(p02, "DMG_DEFAULT.atk=2176;DMG_DEFAULT.ab=285;DMG_DEFAULT.chi=8.3;", "default-value line in 02")
m0 = once(p02, "window.dmgModelBase=function(s){", "dmgModelBase in 02")
m1 = once(p02, "window.dmgApplyBase=function(s,name,v){", "dmgApplyBase in 02")
e = once(p02, "const MAP={'Attack Bonus':'ab'", "MAP line in 02")
if not a < m0 < m1 < e: sys.exit("Unexpected order of statements in 02. Nothing changed. Send me this message.")
def as_decl(txt, old, new):
    txt = txt.rstrip()
    if not txt.endswith("};"): sys.exit("Unexpected end of a function in 02. Nothing changed. Send me this message.")
    return new + txt[len(old):-2] + "}"
nl = "\r\n" if "\r\n" in p02 else "\n"
fn_model = as_decl(p02[m0:m1], "window.dmgModelBase=function(s){", "function dmgModelBase(s){")
fn_apply = as_decl(p02[m1:e], "window.dmgApplyBase=function(s,name,v){", "function dmgApplyBase(s,name,v){")
new02 = p02[:a] + p02[e:]

# ---- defaults: atk/ab/chi and the two extra field rows
d = T["defs"]
once(d, "const DMG_DEFAULT={atk:2829,", "DMG_DEFAULT start"); once(d, "csEff:100};", "DMG_DEFAULT end")
once(d, "['atk','Attack','']", "atk field row"); once(d, "['crit','Critical Hit','']", "crit field row")
newd = (d.replace("const DMG_DEFAULT={atk:2829,", "const DMG_DEFAULT={atk:2176,", 1).replace("csEff:100};", "csEff:100,ab:285,chi:8.3};", 1)
          .replace("['atk','Attack','']", "['atk','Attack + average of Min/Max Attack (before boosts)',''],['ab','Attack Bonus','']", 1)
          .replace("['crit','Critical Hit','']", "['crit','Critical Hit',''],['chi','Critical Hit increase (already inside your Critical Hit total)','%']", 1))

# ---- model file: swap the two functions
mdl = T["model"]
b0 = once(mdl, "function dmgModelBase(s){", "dmgModelBase in 01f"); b1 = once(mdl, "function dmgApplyBase(s,name,v){", "dmgApplyBase in 01f"); b2 = once(mdl, "function dmgNum(str){", "dmgNum in 01f")
if not b0 < b1 < b2: sys.exit("Unexpected order in 01f. Nothing changed. Send me this message.")
newm = mdl[:b0] + fn_model + nl + fn_apply + nl + mdl[b2:]

# ---- 05: dead dmgSkillFactor override
p05 = T["p05"]
c0 = once(p05, "let actC=null,actK=null;", "start of the dead block in 05"); c1 = once(p05, "const oS=window.dmgSheet;", "dmgSheet line in 05")
blk = p05[c0:c1]
if not c0 < c1 or "window.dmgSkillFactor=function" not in blk or blk.count("window.") != 1: sys.exit("Unexpected content in 05. Nothing changed. Send me this message.")
new05 = p05[:c0] + p05[c1:]

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01f-damage-defaults: Attack 2176, Attack Bonus 285 and Critical Hit increase 8.3 now live in the default sheet; the two field rows added")
print("  - 01f-damage-model: dmgModelBase and dmgApplyBase are now the versions from script 02")
print("  - 02: the model functions and default-value edits removed (the rest of the script stays)")
print("  - 05: removed the unused dmgSkillFactor override (script 25 replaces it)")
if apply:
    files["defs"].write_bytes(newd.encode("utf-8")); files["model"].write_bytes(newm.encode("utf-8"))
    files["p02"].write_bytes(new02.encode("utf-8")); files["p05"].write_bytes(new05.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, then Self-test.")
