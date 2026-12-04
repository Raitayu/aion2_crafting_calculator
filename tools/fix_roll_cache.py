"""Makes the saved reroll-simulation cache (script 12) forget old results when the app version changes.
Run from the repo root:   python tools/fix_roll_cache.py            (shows what it would do)
                          python tools/fix_roll_cache.py --apply    (does it)
Safe to run twice."""
import sys, pathlib
apply = "--apply" in sys.argv
f = pathlib.Path.cwd() / "src" / "scripts" / "12-roll-cache.js"
if not f.exists(): sys.exit("src/scripts/12-roll-cache.js not found. Run this from the repo root.")
t = f.read_bytes().decode("utf-8")
old = "return codeSig + '|' + c + '|' + poolStr;"
new = "return codeSig + '|' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : '') + '|' + c + '|' + poolStr;"
if new in t: sys.exit("Already done.")
if t.count(old) != 1: sys.exit("Expected line not found exactly once. Nothing changed. Send me this message.")
print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
print("  - 12: the saved reroll results are now tied to the app version")
if apply: f.write_bytes(t.replace(old, new).encode("utf-8"))
