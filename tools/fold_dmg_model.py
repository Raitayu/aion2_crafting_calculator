"""Folds the damage model overrides of 25-combat-buffs.js into 01f-damage-model.js. Run from the repo root.
  python tools/fold_dmg_model.py           -> checks everything, writes nothing
  python tools/fold_dmg_model.py --apply   -> does it
Before: 25 replaced or wrapped dmgSheet, dmgModelBase, dmgSkillFactor, dmgApplyBase and dmgSkillSteps and changed the damage data
tables (Accuracy, buffs, skill shares). The originals in 01f were partly dead code.
After: 01f holds the one version of each (the old model is dmgModelCore / dmgApplyCore / dmgSheetCore, the combat-buff layer is
dmgModelBase / dmgApplyBase / dmgSheet). 25 keeps only its screens: the buffs and food panel, the characters.json step and the
sortable Upgrades headers. The formulas are moved, not changed.
Run add_dmg_baseline_test.py first, click Self-test twice (baseline saved, then PASS), then run this."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
FILES = ["01f-damage-model.js", "25-combat-buffs.js"]
raw, T, NL = {}, {}, {}
for f in FILES:
    p = S / f
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
    raw[f] = p.read_bytes().decode("utf-8"); NL[f] = "\r\n" if "\r\n" in raw[f] else "\n"; T[f] = raw[f].replace("\r\n", "\n")
allx = {p.name: p.read_bytes().decode("utf-8").replace("\r\n", "\n") for p in S.glob("*.js")}
def die(msg): sys.exit(msg + " Nothing changed. Send me this message.")
if "function dmgModelCore(" in T["01f-damage-model.js"]: sys.exit("Already done.")
if "aion2_dmg_baseline" not in allx.get("34-selftest.js", ""): die("Run add_dmg_baseline_test.py first (the baseline check is the safety net for this change).")
RENAME = [("mulCrit", "dmgMulCrit"), ("mulAcc", "dmgMulAcc"), ("accTotal", "dmgAccTotal"), ("FOODS", "DMG_FOODS"), ("B", "dmgBuffs"), ("fv", "dmgFoodVals"), ("totals", "dmgBuffTotals"),
          ("allSkills", "dmgAllSkills"), ("activeSkills", "dmgActiveSkills"), ("buffed", "dmgBuffed"), ("gcShare", "dmgGcShare"), ("critRatio", "dmgCritRatio")]
NEWN = [n for _, n in RENAME] + ["dmgModelCore", "dmgApplyCore", "dmgSheetCore"]
for nm in NEWN:
    for other, tx in allx.items():
        if re.search(r"(?<![\w$.])%s(?![\w$])" % nm, tx): die("The name %s is already used in %s." % (nm, other))
def swap(t, old, new, what):
    if t.count(old) != 1: die("%s: expected exactly one match, found %d." % (what, t.count(old)))
    return t.replace(old, new, 1)
def once(t, pat, what, flags=0):
    m = list(re.finditer(pat, t, flags))
    if len(m) != 1: die("%s: expected exactly one match, found %d." % (what, len(m)))
    return m[0]
def rename(t):
    for a, b in RENAME: t = re.sub(r"(?<![\w$.'\"])%s(?![\w$'\"])" % re.escape(a), b, t)
    return t

# ---- cut the model section and the dmgSkillSteps replacement out of 25
t25 = T["25-combat-buffs.js"]
a = once(t25, r"^  // ---- stats: Accuracy \(flat\), PvE Accuracy, Accuracy increase, and the boss's Accuracy requirement ----\n", "25: start of the model section", re.M)
z = once(t25, r"^  // ---- characters\.json: Accuracy parts and increase ----\n", "25: end of the model section", re.M)
if not a.start() < z.start(): die("25: sections out of order.")
M = t25[a.start():z.start()]
for need in ("window.dmgSheet = function", "window.dmgModelBase = function", "window.dmgSkillFactor = function", "window.dmgApplyBase = function", "window.dmgCritChance = s =>", "window.SHARE_SKILLS=", "DMG_STEPS.push"):
    if M.count(need) != 1: die("25: '%s' not found once in the model section." % need)
t25 = t25[:a.start()] + t25[z.start():]
ms = once(t25, r"^  const oSteps = window\.dmgSkillSteps;\n  if \(typeof oSteps === 'function'\) window\.dmgSkillSteps = function \(\) \{\n(.*?)\n  \};\n", "25: dmgSkillSteps replacement", re.M | re.S)
STEPS_BODY = ms.group(1); t25 = t25[:ms.start()] + t25[ms.end():]

M = swap(M, "  const oSheet = window.dmgSheet;\n  window.dmgSheet = function () {\n    const s = oSheet.apply(this, arguments), t = totals();", "  function dmgSheet() {\n    const s = dmgSheetCore(), t = totals();", "25: dmgSheet")
M = swap(M, "    return s;\n  };\n\n  const oBase = window.dmgModelBase;\n", "    return s;\n  }\n\n", "25: end of dmgSheet")
M = swap(M, "  window.dmgModelBase = function (s) {", "  function dmgModelBase(s) {", "25: dmgModelBase")
M = swap(M, "    return oBase(b) * f * gf + (g + (1 - g) * window.dmgCritChance(s)) * ca;\n  };", "    return dmgModelCore(b) * f * gf + (g + (1 - g) * window.dmgCritChance(s)) * ca;\n  }", "25: end of dmgModelBase")
M = swap(M, "  window.dmgSkillFactor = function (s) {", "  function dmgSkillFactor(s) {", "25: dmgSkillFactor")
M = swap(M, "    return f;\n  };\n  const oApply = window.dmgApplyBase;\n  window.dmgApplyBase = function (s, name, v) {", "    return f;\n  }\n  function dmgApplyBase(s, name, v) {", "25: dmgApplyBase")
M = swap(M, "return oApply.call(this, s, name, v / mulCrit(s));", "return dmgApplyCore(s, name, v / mulCrit(s));", "25: Critical Hit line")
M = swap(M, "    return oApply.apply(this, arguments);\n  };\n", "    return dmgApplyCore(s, name, v);\n  }\n", "25: end of dmgApplyBase")
for left in ("oSheet", "oBase", "oApply", "oSteps"):
    if re.search(r"\b%s\b" % left, M + t25): die("25: %s is still used." % left)
M = "\n".join(l[2:] if l.startswith("  ") else l for l in M.split("\n"))
M = rename(M)
STEPS = "function dmgSkillSteps() {\n" + "\n".join(l[2:] if l.startswith("  ") else l for l in STEPS_BODY.split("\n")) + "\n}\n"
STEPS = rename(STEPS)
t25 = rename(t25)
for old, new in RENAME:
    pass
T["25-combat-buffs.js"] = t25

# ---- 01f: rename the originals, drop the dead ones, append the moved section
t = T["01f-damage-model.js"]
t = swap(t, "function dmgModelBase(s){", "function dmgModelCore(s){", "01f: dmgModelBase")
t = swap(t, "function dmgApplyBase(s,name,v){", "function dmgApplyCore(s,name,v){", "01f: dmgApplyBase")
t = swap(t, "function dmgSheet(){dmgSyncChar();", "function dmgSheetCore(){dmgSyncChar();", "01f: dmgSheet")
m = once(t, r"^function dmgSkillFactor\(s\)\{[^\n]*\n", "01f: old dmgSkillFactor", re.M); t = t[:m.start()] + t[m.end():]
m = once(t, r"^function dmgSkillSteps\(\)\{[^\n]*\n", "01f: old dmgSkillSteps", re.M); t = t[:m.start()] + t[m.end():]
HEAD = "/* ---- Combat buff layer (Accuracy, Chanter and food buffs, Guaranteed Crit, parries, skill selection). dmgSheet, dmgModelBase and dmgApplyBase\n   add this layer on top of the plain model (dmgSheetCore, dmgModelCore, dmgApplyCore). The buffs and food panel is in 25-combat-buffs.js. ---- */\n"
t = t.rstrip("\n") + "\n" + HEAD + M.rstrip("\n") + "\n" + STEPS
T["01f-damage-model.js"] = t

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for f in FILES: print("  - %s: %+d characters" % (f, len(T[f]) - len(raw[f].replace("\r\n", "\n"))))
if apply:
    for f in FILES: (S / f).write_bytes(T[f].replace("\n", NL[f]).encode("utf-8"))
    print("Done. Run bump_version.bat, start the program, load a character, click Self-test (the baseline check must PASS), then open the Character and Upgrades tabs.")
