"""Adds the price robustness (31) and price history (32) patches to the page. Run from the repo root.
  python tools/add_price_patches.py           -> shows what it would do
  python tools/add_price_patches.py --apply   -> does it
Safe to run twice."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
page = root / "src" / "page.html"; S = root / "src" / "scripts"
need = ["31-price-robust-v1.js", "32-price-history-v1.js"]
if not page.exists(): sys.exit("src/page.html not found. Run this from the repo root.")
for n in need:
    if not (S / n).exists(): sys.exit(n + " not found in src/scripts. Unzip the kit into the repo folder first.")
t = page.read_bytes().decode("utf-8")
prev = None
for n in ["29-status-v1.js", "30-soulbind-tracker-v1.js"]:
    if "@@" + n + "@@" in t: prev = n
if prev is None: sys.exit("Could not find the script 29 line in page.html. Nothing changed.")
add = [n for n in need if "@@" + n + "@@" not in t]
if not add: sys.exit("Already added.")
m = re.search(r"<script>@@" + re.escape(prev) + r"@@</script>", t)
print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
for n in add: print("  - page.html: add script", n)
if apply: page.write_bytes((t[:m.end()] + "".join("\r\n<script>@@" + n + "@@</script>" for n in add) + t[m.end():]).encode("utf-8"))
