"""Moves the fast reroll simulation (dmgRollout) from script 05 into 01f-damage-model.js, replacing the old unused copy.
Run from the repo root:  python tools/fold_rollout.py            (checks only)
                         python tools/fold_rollout.py --apply    (does it)
Behavior stays the same."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv; S = root / "src" / "scripts"
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
fm, f5 = S / "01f-damage-model.js", S / "05-speed-v8.js"
for p in (fm, f5):
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
m, p5 = rd(fm), rd(f5)
if "window.dmgRollout=function" not in p5: sys.exit("Already done (script 05 no longer defines dmgRollout).")
def once(s, needle, what):
    if s.count(needle) != 1: sys.exit("Expected exactly one %s (found %d). Nothing changed. Send me this message." % (what, s.count(needle)))
    return s.index(needle)
if "SOUL_V9.eff" not in p5: sys.exit("Script 05 does not have the redistribution fix yet (tools/fix_rollout.py). Nothing changed.")
bad = []
for p in sorted(S.glob("*.js")):
    n = p.name
    if n.startswith(("01", "05-", "12-")): continue
    t = rd(p)
    if re.search(r"window\.dmgRollout\s*=(?!=)|=\s*(?:window\.)?dmgRollout\s*[;,)]", t): bad.append(n)
if bad: sys.exit("These scripts replace or copy dmgRollout, so this step is not safe. Nothing changed. Send me this list: " + ", ".join(bad))
nl = "\r\n" if "\r\n" in m else "\n"
a = once(p5, "window.dmgRollout=function(pool,lines,first,K,runs,s0){", "dmgRollout in 05"); b = once(p5, "const oH=window.dmgHtml;", "dmgHtml wrapper in 05")
if not a < b: sys.exit("Unexpected order in 05. Nothing changed. Send me this message.")
body = p5[a:b].rstrip()
if not body.endswith("};"): sys.exit("Unexpected end of dmgRollout in 05. Nothing changed. Send me this message.")
fn = "function dmgRollout(pool,lines,first,K,runs,s0){" + body[len("window.dmgRollout=function(pool,lines,first,K,runs,s0){"):-2] + "}"
r0 = once(m, "function dmgRollout(pool,lines,first,K,runs,s0){", "dmgRollout in 01f"); r1 = once(m, "function dmgMax(range){", "dmgMax in 01f")
if not r0 < r1: sys.exit("Unexpected order in 01f. Nothing changed. Send me this message.")
newm = m[:r0] + fn + nl + m[r1:]
new5 = p5[:a] + p5[b:]
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01f-damage-model: dmgRollout is now the fast version with redistribution (the old copy is gone)")
print("  - 05: dmgRollout removed; only the 'Calculating...' text wrapper stays")
if apply:
    fm.write_bytes(newm.encode("utf-8")); f5.write_bytes(new5.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test.")
