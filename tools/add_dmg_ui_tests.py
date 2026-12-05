"""Adds Self-test checks for the damage panel (Character tab). Run from the repo root.
  python tools/add_dmg_ui_tests.py           -> checks, writes nothing
  python tools/add_dmg_ui_tests.py --apply   -> does it
Changes 34-selftest.js only. The checks need a loaded character: load one on the Character tab before you click Self-test,
otherwise they are skipped (and a skipped check proves nothing)."""
import sys, pathlib
S = pathlib.Path.cwd() / "src" / "scripts"; apply = "--apply" in sys.argv; p = S / "34-selftest.js"
if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
raw = p.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in raw else "\n"; t = raw.replace("\r\n", "\n")
if "function dp(" in t: sys.exit("Already done.")
if "function rr(" not in t: sys.exit("Run add_cleanup_tests.py first. Nothing changed.")
A0 = "  const tests = [\n"; A1 = "\n  ];\n\n  function run() {"
if t.count(A0) != 1 or t.count(A1) != 1: sys.exit("The test list in 34-selftest.js is not what I expected. Nothing changed. Send me this message.")
HELP = r"""
  // ---- damage panel checks: they need a loaded character (Character tab)
  function dp(fn) {
    need('dmgHtml'); if (!state.char) SKIP('load a character first (Character tab)');
    let h; try { h = window.dmgHtml(); } catch (e) { return 'dmgHtml threw: ' + e.message; }
    return h ? fn(h) : 'The damage panel is empty';
  }
"""
TESTS = r"""
    ['Damage panel: the stats loader and the attack check are part of the panel', () => dp(h => /id="dmgpastebox"/.test(h) && /id="dmgattackcheck"/.test(h) ? true : 'Missing: ' + ['dmgpastebox', 'dmgattackcheck'].filter(i => h.indexOf('id="' + i + '"') < 0).join(', '))],
    ['Damage panel: the rank list and the worth table are collapsible', () => dp(h => /id="dmgrankwrap"/.test(h) && /id="dmgworth"/.test(h) ? true : 'Missing: ' + ['dmgrankwrap', 'dmgworth'].filter(i => h.indexOf('id="' + i + '"') < 0).join(', '))],
    ['Damage panel: "Set my current lines" is collapsible', () => dp(h => /id="dmgovwrap"/.test(h) ? true : 'dmgovwrap is missing')],
    ['Damage panel: the buffs and food panel is inside the damage box', () => dp(h => { const i = h.indexOf('id="buffbox"'), j = h.lastIndexOf('</details>'); return i > h.indexOf('id="dmgbox"') && i < j ? true : 'buffbox position ' + i + ', box end ' + j; })],
    ['Damage panel: the passive rows can be edited', () => dp(h => {
      if (typeof dmgPassiveNames !== 'function' || !dmgPassiveNames().size) SKIP('this class has no passives');
      return /data-pv="/.test(h) ? true : 'No editable passive row found';
    })],
    ['Damage panel: every part is wired up (buttons and toggles respond)', () => {
      need('dmgWire'); if (!state.char || !document.getElementById('cresult')) SKIP('load a character first (Character tab)');
      const box = document.getElementById('cresult'), bad = [];
      for (const [sel, what] of [['#dmgpastego', 'Apply pasted stats'], ['#dmgloadjson', 'Load characters.json'], ['#dmgranktoggle', 'rank toggle']]) { const el = box.querySelector(sel); if (el && !el.onclick) bad.push(what); }
      const w = box.querySelector('#dmgworth'); if (w && !w.ontoggle) bad.push('worth table toggle');
      return bad.length ? 'Not wired: ' + bad.join(', ') : true;
    }]
"""
new = t.replace(A0, HELP.lstrip("\n") + "\n" + A0, 1).replace(A1, ",\n" + TESTS.strip("\n") + A1, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": 34-selftest.js gets 6 damage panel checks")
if apply:
    p.write_bytes(new.replace("\n", nl).encode("utf-8")); print("Done. Run bump_version.bat, start the program, LOAD A CHARACTER, click Self-test: the 6 damage panel checks must show PASS (not SKIP) before the fold.")
