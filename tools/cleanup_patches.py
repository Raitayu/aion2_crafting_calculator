"""One-time patch clean-up. Run from the repo root.
  python tools/cleanup_patches.py            -> shows what it would do (changes nothing)
  python tools/cleanup_patches.py --apply    -> does it
Safe to run twice: steps that are already done are skipped."""
import re, sys, pathlib

root = pathlib.Path.cwd()
apply = "--apply" in sys.argv
S = root / "src" / "scripts"
def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")
def wr(p, s): pathlib.Path(p).write_bytes(s.encode("utf-8"))
if not S.exists():
    sys.exit("Run this from the repo root (the folder that contains src/).")
did = []

# 1. Upgrades tab: the sort-click handler was pasted three times in a row; the 2nd and 3rd can never run.
f = S / "09-upgrades-tab-v3.js"
if f.exists():
    t = rd(f)
    pat = re.compile(r"(?P<l>[ \t]*\{ const th = t\.closest && t\.closest\('th\[data-upsort\]'\); if \(th && window\.__upSortClick\) \{ window\.__upSortClick\(th, ui\(\)\); save\(\); render\(\); return; \} \}\r?\n)(?P=l){2}")
    n = len(pat.findall(t))
    if n == 1:
        did.append("09: remove 2 unreachable duplicate sort-click blocks")
        if apply: wr(f, pat.sub(lambda m: m.group("l"), t))
    elif n == 0:
        did.append("09: already clean or text differs, skipped")

# 2. Split the oddly named 25-----.js into its two unrelated halves.
old = S / "25-----.js"
page = root / "src" / "page.html"
if old.exists():
    t = rd(old)
    mark = "/* ---- v12 build editor + manual apply ---- */"
    if t.count(mark) == 1:
        a, b = t.split(mark)
        ph_old = "<script>@@25-----.js@@</script>"
        p = rd(page)
        if p.count(ph_old) == 1:
            did.append("25-----.js -> 25-combat-buffs-v11.js + 25b-build-apply-v12.js (page.html updated)")
            if apply:
                wr(S / "25-combat-buffs-v11.js", a.rstrip() + "\r\n")
                wr(S / "25b-build-apply-v12.js", "\r\n" + mark + b)
                old.unlink()
                wr(page, p.replace(ph_old, "<script>@@25-combat-buffs-v11.js@@</script>\r\n<script>@@25b-build-apply-v12.js@@</script>"))
        else:
            did.append("25: placeholder not found exactly once in page.html, skipped")
    else:
        did.append("25: split marker not found exactly once, skipped")

# 3. Critical Attack patch: record a failure as text so the status panel can show it.
f = S / "27-crit-attack-flat-v1.js"
if f.exists():
    t = rd(f)
    if "window.critAttackFlatV1 = 0;" in t:
        did.append("27: failure flag 0 -> 'missing' (shows up in the status panel)")
        if apply: wr(f, t.replace("window.critAttackFlatV1 = 0;", "window.critAttackFlatV1 = 'missing';"))

print(("APPLIED:" if apply else "WOULD DO (add --apply to do it):"))
for d in did: print("  -", d)
if apply: print("Next: run build_html.bat, then check that git shows only the expected changes.")
