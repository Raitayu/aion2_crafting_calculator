"""Adds Self-test checks for the character page and the characters.json loader. Run from the repo root.
  python tools/add_char_tests.py           -> checks, writes nothing
  python tools/add_char_tests.py --apply   -> does it
Changes 34-selftest.js only. Two checks need a loaded character (Character tab); without one they are skipped, which proves
nothing. The checks restore your saved damage stats and your loaded character."""
import sys, pathlib
S = pathlib.Path.cwd() / "src" / "scripts"; apply = "--apply" in sys.argv; p = S / "34-selftest.js"
if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
raw = p.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in raw else "\n"; t = raw.replace("\r\n", "\n")
if "function jsn(" in t: sys.exit("Already done.")
if "function dp(" not in t: sys.exit("Run add_dmg_ui_tests.py first. Nothing changed.")
A0 = "  const tests = [\n"; A1 = "\n  ];\n\n  function run() {"
if t.count(A0) != 1 or t.count(A1) != 1: sys.exit("The test list in 34-selftest.js is not what I expected. Nothing changed. Send me this message.")
HELP = r"""
  // ---- character page checks: they restore your saved damage stats and your loaded character
  function jsn(fn) {
    need('dmgApplyJson');
    const had = state.ui.dmg !== undefined, keep = had ? JSON.parse(JSON.stringify(state.ui.dmg)) : undefined, msg = window.__pasteMsg;
    try { return fn(); }
    finally { if (had) state.ui.dmg = keep; else delete state.ui.dmg; window.__pasteMsg = msg; save(); }
  }
"""
TESTS = r"""
    ['characters.json: a file without your character gives the "not found" message and a hint where to load another one', () => jsn(() => {
      const r = String(window.dmgApplyJson(JSON.stringify({ characters: { '1:1': { name: 'Zz Nobody' }, '2:1': { name: 'Zz Nobody Two' } } })));
      return /was not found in the file/.test(r) && /use "Load characters\.json" at the top of this page\.$/.test(r) ? true : 'Got: ' + r.slice(-200);
    })],
    ['characters.json: a file that is not JSON is refused with a plain message', () => jsn(() => {
      const r = window.dmgApplyJson('{ not json');
      return r === 'That file is not valid JSON.' ? true : 'Got: ' + r;
    })],
    ['characters.json: Accuracy parts and Accuracy increase are filled in from the stats', () => jsn(() => {
      const c = { name: 'Zz Solo', class: 'gladiator', stats: [{ stat: 317, value: 1000 }, { stat: 31, value: 100 }, { stat: 33, value: 120 }, { stat: 318, value: 1000 }, { stat: 104, value: 250 }, { stat: 110, value: 30 }, { stat: 427, value: 1250 }] };
      const r = String(window.dmgApplyJson(JSON.stringify({ characters: { '1:1': c } }))), u = state.ui.dmg || {};
      const ok = u.acc === '1250' && u.accPve === '30' && u.acci === '12.5' && u.accParts && u.accParts.base === 1000 && u.accParts.bonus === 250;
      return ok ? true : 'acc ' + u.acc + ', pve ' + u.accPve + ', increase ' + u.acci + ', parts ' + JSON.stringify(u.accParts) + ' (message: ' + r.slice(0, 80) + ')';
    })],
    ['Character page: with no character the empty-state box is shown, once', () => {
      need('renderChar'); const box = document.getElementById('cresult'); if (!box || !state.char) SKIP('load a character first (Character tab)');
      const keep = state.char;
      try {
        state.char = null; window.renderChar(); const h = box.innerHTML;
        return /No character loaded yet/.test(h) && !/id="cjsonbox"/.test(h) && (h.match(/cc-empty/g) || []).length === 1 ? true : 'Got: ' + h.slice(0, 160);
      } finally { state.char = keep; window.renderChar(); }
    }],
    ['Character page: a loaded character is shown as the hero card with the stats box', () => {
      need('renderChar'); const box = document.getElementById('cresult'); if (!box || !state.char) SKIP('load a character first (Character tab)');
      window.renderChar(); const h = box.innerHTML;
      return /cc-hero/.test(h) && /id="dmgbox"/.test(h) && /cc-last/.test(h) ? true : 'Missing: ' + ['cc-hero', 'id="dmgbox"', 'cc-last'].filter(s => h.indexOf(s) < 0).join(', ');
    }]
"""
new = t.replace(A0, HELP.lstrip("\n") + "\n" + A0, 1).replace(A1, ",\n" + TESTS.strip("\n") + A1, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": 34-selftest.js gets 5 character page checks")
if apply:
    p.write_bytes(new.replace("\n", nl).encode("utf-8")); print("Done. Run bump_version.bat, start the program, LOAD A CHARACTER, click Self-test: all 5 checks must show PASS (not SKIP) before the fold.")
