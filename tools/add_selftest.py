"""Adds the in-app self-test (34) to the page. Run from the repo root.
  python tools/add_selftest.py           -> shows what it would do
  python tools/add_selftest.py --apply   -> does it
Safe to run twice."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
page = root / "src" / "page.html"; js = root / "src" / "scripts" / "34-selftest-v1.js"
if not page.exists(): sys.exit("src/page.html not found. Run this from the repo root.")
if not js.exists(): sys.exit("34-selftest-v1.js not found in src/scripts. Unzip the kit into the repo folder first.")
t = page.read_bytes().decode("utf-8")
tag = "<script>@@34-selftest-v1.js@@</script>"
if tag in t: sys.exit("Already added.")
ms = list(re.finditer(r"<script>@@[^@\r\n]+@@</script>", t))
if not ms: sys.exit("No script lines found in page.html. Nothing changed.")
m = ms[-1]
print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
print("  - page.html: add script 34 (self-test) after", m.group(0))
if apply: page.write_bytes((t[:m.end()] + "\r\n" + tag + t[m.end():]).encode("utf-8"))
