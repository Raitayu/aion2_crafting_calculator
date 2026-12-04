"""Fixes the Critical Attack patch. Run from the repo root.
  python tools/fix_crit_attack.py           -> shows what it would do
  python tools/fix_crit_attack.py --apply   -> does it
Safe to run twice."""
import re, sys, pathlib

root = pathlib.Path.cwd(); apply = "--apply" in sys.argv; S = root / "src" / "scripts"
def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")
def wr(p, s): pathlib.Path(p).write_bytes(s.encode("utf-8"))
if not S.exists(): sys.exit("Run this from the repo root (the folder that contains src/).")
did = []

f25 = S / "25-combat-buffs-v11.js"
f27 = S / "27-crit-attack-flat-v1.js"
if not f25.exists() or not f27.exists():
    sys.exit("25-combat-buffs-v11.js or 27-crit-attack-flat-v1.js not found. Run cleanup_patches.py --apply first.")

# 1. 25: publish the buffed crit chance so other patches use the same number as the main model
t25 = rd(f25)
if "window.dmgCritChance" not in t25:
    anchor = "  const oSheet = window.dmgSheet;"
    if t25.count(anchor) == 1:
        add = ("  window.dmgCritChance = s => { const b = buffed(s), back = b.side === 'back'; "
               "return Math.min(0.5, Math.max(0, (b.crit + (back ? b.backCrit : b.frontCrit) - b.critResist) / 1000)); };\r\n")
        did.append("25: add window.dmgCritChance (buffed crit chance, same as the main model)")
        if apply: wr(f25, t25.replace(anchor, add + anchor))
    else:
        did.append("25: anchor not found exactly once, skipped")
else:
    did.append("25: already has dmgCritChance")

# 2. 27: use that crit chance, and drop the second 'Critical Attack' addition (the base model already adds it)
t27 = rd(f27); new27 = t27
pc = re.compile(r"const c = Math\.min\(0\.5, Math\.max\(0, \(s\.crit \+ \(back \? \(s\.backCrit \|\| 0\) : \(s\.frontCrit \|\| 0\)\) - \(s\.critResist \|\| 0\)\) / 1000\)\);")
if pc.search(new27):
    new27 = pc.sub("const c = typeof window.dmgCritChance === 'function' ? window.dmgCritChance(s) : Math.min(0.5, Math.max(0, (s.crit + (back ? (s.backCrit || 0) : (s.frontCrit || 0)) - (s.critResist || 0)) / 1000));", new27, count=1)
    did.append("27: crit chance now comes from dmgCritChance (includes buffs and the Critical Hit increase)")
pa = re.compile(r"[ \t]*const oApply = typeof dmgApplyBase === 'function' \? dmgApplyBase : null;\r?\n[ \t]*if \(oApply\) \{.*?\r?\n  \}\r?\n", re.S)
if pa.search(new27):
    new27 = pa.sub("  // Critical Attack lines are already added by the base model's dmgApplyBase; no second addition here.\r\n", new27, count=1)
    did.append("27: remove the extra dmgApplyBase wrapper that added every Critical Attack line twice")
if apply and new27 != t27: wr(f27, new27)
if new27 == t27 and not did[-1].startswith("25: add"): did.append("27: already fixed or text differs, skipped")

print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
for d in did: print("  -", d)
