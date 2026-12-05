"""Replaces one Self-test check that made the status indicator turn red (it fed broken JSON on purpose, which the loader logs as an error).
  python tools/fix_char_test.py           -> checks, writes nothing
  python tools/fix_char_test.py --apply   -> does it"""
import sys, pathlib
p = pathlib.Path.cwd() / "src" / "scripts" / "34-selftest.js"; apply = "--apply" in sys.argv
if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
raw = p.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in raw else "\n"; t = raw.replace("\r\n", "\n")
OLD = """    ['characters.json: a file that is not JSON is refused with a plain message', () => jsn(() => {
      const r = window.dmgApplyJson('{ not json');
      return r === 'That file is not valid JSON.' ? true : 'Got: ' + r;
    })],
"""
NEW = """    ['characters.json: a file with no characters in it gives the "not found" message', () => jsn(() => {
      const r = String(window.dmgApplyJson(JSON.stringify({ characters: {} })));
      return /was not found in the file/.test(r) ? true : 'Got: ' + r.slice(-200);
    })],
"""
if t.count(NEW) == 1: sys.exit("Already done.")
if t.count(OLD) != 1: sys.exit("The check was not found exactly once (found %d). Nothing changed. Send me this message." % t.count(OLD))
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": one check in 34-selftest.js replaced")
if apply:
    p.write_bytes(t.replace(OLD, NEW, 1).replace("\n", nl).encode("utf-8")); print("Done. Run bump_version.bat and reload the page. The status should stay green after Self-test.")
