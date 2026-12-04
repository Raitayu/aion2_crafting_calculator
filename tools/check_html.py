"""Checks the sources. Run from anywhere:  python tools/check_html.py
Fails on: duplicate patch guards, script files not used by page.html, missing files."""
import re, sys, pathlib, collections

def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")

root = pathlib.Path(__file__).resolve().parent.parent
sdir = root / "src" / "scripts"
page = rd(root / "src" / "page.html")
BLOCK = re.compile(r"<script>((?:\s*@@[A-Za-z0-9_\-.]+@@)+\s*)</script>")
TOKEN = re.compile(r"@@([A-Za-z0-9_\-.]+)@@")
used = [t for m in BLOCK.finditer(page) for t in TOKEN.findall(m.group(1))]
blocks = len(BLOCK.findall(page))
errors = []

for n in used:
    if not (sdir / n).exists():
        errors.append(f"page.html references missing file {n}")
for f in sorted(sdir.glob("*.js")):
    if f.name not in used:
        errors.append(f"{f.name} is not used by page.html")
if len(used) != len(set(used)):
    errors.append("a script file is placed twice in page.html")

guards = collections.defaultdict(list)
for n in used:
    f = sdir / n
    if f.exists():
        body = rd(f)
        for g in re.findall(r"if\s*\(\s*window\.([A-Za-z0-9_$]+)\s*\)\s*return", body):
            guards[g].append(n)
for g, v in guards.items():
    if len(v) > 1:
        errors.append(f"duplicate patch guard {g} in: {', '.join(v)}")

if errors:
    print("CHECK FAILED"); [print(" -", e) for e in errors]; sys.exit(1)
print(f"Check OK: {len(used)} script files in {blocks} blocks, {len(guards)} patch guards, no duplicates")
