"""Adds a Self-test check that pins the damage model's numbers (a baseline). Run from the repo root.
  python tools/add_dmg_baseline_test.py           -> checks, writes nothing
  python tools/add_dmg_baseline_test.py --apply   -> does it
Changes 34-selftest.js only. The first time Self-test runs it saves the numbers (shown as a warning); later runs compare against them.
The baseline is stored per class in this browser (aion2_dmg_baseline). It does not touch your saved stats."""
import sys, pathlib
S = pathlib.Path.cwd() / "src" / "scripts"; apply = "--apply" in sys.argv; p = S / "34-selftest.js"
if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
raw = p.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in raw else "\n"; t = raw.replace("\r\n", "\n")
if "aion2_dmg_baseline" in t: sys.exit("Already done.")
if "function jsn(" not in t: sys.exit("Run add_char_tests.py first. Nothing changed.")
A1 = "\n  ];\n\n  function run() {"
if t.count(A1) != 1: sys.exit("The test list in 34-selftest.js is not what I expected. Nothing changed. Send me this message.")
TESTS = r"""
    ['Damage model: the numbers are the same as in the saved baseline (run twice to save it first)', () => {
      need('dmgModelBase', 'dmgApplyBase', 'dmgSkillFactor', 'dmgModel', 'dmgApply', 'dmgSkillSteps');
      if (typeof DMG_SKILL_LIST === 'undefined' || typeof DMG_STEPS === 'undefined') SKIP('damage data not found');
      const cls = (state.char && state.char.profile && state.char.profile.className) || 'none', KEY = 'aion2_dmg_baseline';
      const R = x => Number.isFinite(x) ? +x.toPrecision(9) : String(x);
      const mk = o => { const s = { ...DMG_DEFAULT }; for (const k of ['ai', 'ab', 'chi', 'tol', 'critTol', 'gcG']) if (s[k] == null) s[k] = 0; for (const sk of DMG_SKILL_LIST) s[sk.k + '_l0'] = s[sk.k + '_lv']; return Object.assign(s, o); };
      const sheets = [mk({}), mk({ side: 'back' }), mk({ chi: 20, acci: 15, bAtk: 40, bCritRaw: 120, bAccRaw: 100 }), mk({ gcG: 0.3, gcR0: 1.2, crit: 1500 }), mk({ accReq: 2000, parry: 20, parryDmg: 60 }), mk({ atk: 3000, wdb: 40, critAtk: 300, cs: 80, csEff: 60 })];
      const s6 = mk({}); for (const sk of DMG_SKILL_LIST.filter(x => x.cls === cls).slice(0, 2)) { s6[sk.k + '_lv'] += 3; s6[sk.k + '_sh'] = 40; } sheets.push(s6);
      const names = ['Attack', 'Attack Bonus', 'Attack increase', 'Might', 'Weapon Damage Boost', 'Damage Boost', 'Critical Damage Boost', 'Critical Hit', 'Critical Attack', 'Front Attack', 'Back Attack', 'Double Chance', 'Perfect Chance', 'Multi-hit Chance', 'PvE Damage Boost', 'Front Attack Damage Boost', 'Back Attack Damage Boost', 'Combat Speed', 'Accuracy', 'Precision'].concat(window.dmgSkillSteps().map(x => x[0]));
      const out = [];
      for (const s of sheets) { out.push(R(window.dmgModelBase(s)), R(window.dmgSkillFactor(s)), R(window.dmgModel(s))); for (const n of names) out.push(R(window.dmgModel(window.dmgApply(s, n, 10)))); }
      let all = {}; try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { all = {}; }
      if (!all[cls]) { all[cls] = out; localStorage.setItem(KEY, JSON.stringify(all)); throw { warn: 'Baseline saved for class ' + cls + ' (' + out.length + ' numbers). Run Self-test again after the next change to compare. To accept an intended change: run localStorage.removeItem("aion2_dmg_baseline") in the console, then Self-test twice.' }; }
      const was = all[cls], bad = [];
      if (was.length !== out.length) return 'The baseline has ' + was.length + ' numbers, now ' + out.length + ' (class ' + cls + '). Clear the baseline if the change is intended.';
      for (let i = 0; i < out.length && bad.length < 4; i++) if (!Object.is(was[i], out[i])) bad.push('#' + i + ' was ' + was[i] + ', now ' + out[i]);
      return bad.length ? 'Damage numbers changed (class ' + cls + '): ' + bad.join('; ') : true;
    }]
"""
new = t.replace(A1, ",\n" + TESTS.strip("\n") + A1, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": 34-selftest.js gets 1 damage model baseline check")
if apply:
    p.write_bytes(new.replace("\n", nl).encode("utf-8")); print("Done. Run bump_version.bat, start the program, load a character, click Self-test TWICE: the first run shows a warning (baseline saved), the second must show PASS.")
