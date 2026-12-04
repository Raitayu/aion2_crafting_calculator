"""Critical Attack flat term: also apply it to guaranteed-crit skills. Run from the repo root.
  python tools/fix_crit_attack_gc.py           -> shows what it would do
  python tools/fix_crit_attack_gc.py --apply   -> does it
Safe to run twice."""
import sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
f = root / "src" / "scripts" / "27-crit-attack-flat-v1.js"
if not f.exists(): sys.exit("27-crit-attack-flat-v1.js not found. Run this from the repo root.")
t = pathlib.Path(f).read_bytes().decode("utf-8")
old = "return r + c * ca;"
new = "const g = Math.min(1, Math.max(0, Number(s.gcG) || 0));\r\n    return r + (g + (1 - g) * c) * ca;"
if "Number(s.gcG)" in t: print("Already done.")
elif t.count(old) == 1:
    print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
    print("  - 27: flat Critical Attack now uses crit share = guaranteed + (1 - guaranteed) x chance")
    if apply: f.write_bytes(t.replace(old, new).encode("utf-8"))
else: print("Expected line not found exactly once; nothing changed.")
