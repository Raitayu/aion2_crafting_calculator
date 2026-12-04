"""Adds the Soulbind reroll tracker to the page. Run from the repo root.
  python tools/add_soul_tracker.py           -> shows what it would do
  python tools/add_soul_tracker.py --apply   -> does it
Safe to run twice."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
page = root / "src" / "page.html"; js = root / "src" / "scripts" / "30-soulbind-tracker-v1.js"
if not page.exists(): sys.exit("src/page.html not found. Run this from the repo root.")
if not js.exists(): sys.exit("src/scripts/30-soulbind-tracker-v1.js not found. Unzip the kit into the repo folder first.")
t = page.read_bytes().decode("utf-8")
tag = "<script>@@30-soulbind-tracker-v1.js@@</script>"
if tag in t: sys.exit("Already added.")
m = re.search(r"<script>@@29-status-v1\.js@@</script>", t)
if not m: sys.exit("Could not find the line for script 29 in page.html. Nothing changed.")
print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
print("  - page.html: add script 30 (soulbind tracker) after script 29")
if apply: page.write_bytes((t[:m.end()] + "\r\n" + tag + t[m.end():]).encode("utf-8"))
