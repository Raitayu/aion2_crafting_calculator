"""Adds the budget filter (33) to the page. Run from the repo root.
  python tools/add_budget_filter.py           -> shows what it would do
  python tools/add_budget_filter.py --apply   -> does it
Safe to run twice."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
page = root / "src" / "page.html"; js = root / "src" / "scripts" / "33-budget-filter-v1.js"
if not page.exists(): sys.exit("src/page.html not found. Run this from the repo root.")
if not js.exists(): sys.exit("33-budget-filter-v1.js not found in src/scripts. Unzip the kit into the repo folder first.")
t = page.read_bytes().decode("utf-8")
tag = "<script>@@33-budget-filter-v1.js@@</script>"
if tag in t: sys.exit("Already added.")
prev = None
for n in ["29-status-v1.js", "30-soulbind-tracker-v1.js", "31-price-robust-v1.js", "32-price-history-v1.js"]:
    if "@@" + n + "@@" in t: prev = n
if prev is None: sys.exit("Could not find the script 29 line in page.html. Nothing changed.")
m = re.search(r"<script>@@" + re.escape(prev) + r"@@</script>", t)
print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
print("  - page.html: add script 33 (budget filter) after", prev)
if apply: page.write_bytes((t[:m.end()] + "\r\n" + tag + t[m.end():]).encode("utf-8"))
