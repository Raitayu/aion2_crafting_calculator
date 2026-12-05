"""Adds Self-test checks for the clean-up step (refresh status notes, owned items, the Splendent and Cooking tables). Run from the repo root.
  python tools/add_cleanup_tests.py           -> checks, writes nothing
  python tools/add_cleanup_tests.py --apply   -> does it
Changes 34-selftest.js only. The checks restore everything they touch."""
import sys, pathlib
S = pathlib.Path.cwd() / "src" / "scripts"; apply = "--apply" in sys.argv; p = S / "34-selftest.js"
if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
raw = p.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in raw else "\n"; t = raw.replace("\r\n", "\n")
if "function rr(" in t: sys.exit("Already done.")
if "function mrg(" not in t: sys.exit("Run add_merge_tests.py first. Nothing changed.")
A0 = "  const tests = [\n"; A1 = "\n  ];\n\n  function run() {"
if t.count(A0) != 1 or t.count(A1) != 1: sys.exit("The test list in 34-selftest.js is not what I expected. Nothing changed. Send me this message.")
HELP = r"""
  // ---- cleanup checks (refresh status notes, owned items in the material list, replaced renderers)
  function rr(fn) {
    if (typeof window.renderRefresh !== 'function' || !document.getElementById('refresh')) SKIP('refresh status not found');
    const sid = server, had = Object.prototype.hasOwnProperty.call(state.refresh, sid), old = state.refresh[sid], oc = state.caches[sid];
    const H = 36e5, iso = h => new Date(Date.now() - h * H).toISOString();
    try { state.caches[sid] = {}; return fn({ sid, iso, set: v => { state.refresh[sid] = v; window.renderRefresh(); return document.getElementById('refresh'); } }); }
    finally { if (had) state.refresh[sid] = old; else delete state.refresh[sid]; state.caches[sid] = oc; window.renderRefresh(); }
  }
"""
TESTS = r"""
    ['Refresh status: says how old the prices are once they are over 24 hours old', () => rr(x => {
      const fresh = x.set({ ok: true, lastAttempt: x.iso(2), lastSuccess: x.iso(2), counts: {} }).textContent;
      if (/Prices are/.test(fresh)) return 'A fresh refresh was reported as old';
      const a = x.set({ ok: true, lastAttempt: x.iso(30), lastSuccess: x.iso(30), counts: {} }).innerHTML;
      if (!/class="warn">Prices are 30 hours old/.test(a)) return '30 hours old: ' + a.slice(-200);
      const b = x.set({ ok: true, lastAttempt: x.iso(80), lastSuccess: x.iso(80), counts: {} }).innerHTML;
      return /class="bad">Prices are 3 days old/.test(b) ? true : '80 hours old: ' + b.slice(-200);
    })],
    ['Refresh status: lists items that lost their listing with their last known price', () => rr(x => {
      state.caches[x.sid]['Zz Refresh Item'] = { price: null, lastPrice: 1234, lastSeen: x.iso(2), label: 'Unlisted / unavailable' };
      const t = x.set({ ok: true, lastAttempt: x.iso(1), lastSuccess: x.iso(1), counts: {} }).textContent;
      return /1 item has no current listing/.test(t) && /Zz Refresh Item 1,234 \(2 hours ago\)/.test(t) ? true : 'Got: ' + t.slice(-250);
    })],
    ['Refresh status: shows nothing extra while a refresh is running', () => rr(x => {
      state.caches[x.sid]['Zz Refresh Item'] = { price: null, lastPrice: 1234, lastSeen: x.iso(2) };
      const t = x.set({ pending: true, lastSuccess: x.iso(40) }).textContent;
      return /Refreshing/.test(t) && !/Prices are|no current listing/.test(t) ? true : 'Got: ' + t.slice(-250);
    })],
    ['Owned items that are not in any recipe still appear in the material list', () => {
      need('allMaterials'); state.inv['Zz Inv Item'] = 1;
      try { const m = window.allMaterials(); return m.get('Zz Inv Item') === 'Other' ? true : 'Got ' + m.get('Zz Inv Item'); }
      finally { delete state.inv['Zz Inv Item']; }
    }],
    ['Splendent Prices: the recipe-based table is the one that is shown', () => {
      if (!window.__recipes || !document.getElementById('ctable')) SKIP('recipes not loaded');
      window.renderCrafts(); const t = document.getElementById('ctable').textContent;
      return /Craft cost \(expected\)/.test(t) && /If materials bought at market/.test(t) ? true : 'A different table is shown: ' + t.slice(0, 120);
    }],
    ['Cooking: the game-data table is the one that is shown', () => {
      if (window.__gamedataV1 !== 1 || !document.getElementById('ktable')) SKIP('game data not loaded');
      window.renderCook(); const t = document.getElementById('ktable').textContent;
      return /Dishes per attempt/.test(t) ? true : 'A different table is shown: ' + t.slice(0, 120);
    }]
"""
new = t.replace(A0, HELP.lstrip("\n") + "\n" + A0, 1).replace(A1, ",\n" + TESTS.strip("\n") + A1, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": 34-selftest.js gets 6 clean-up checks")
if apply:
    p.write_bytes(new.replace("\n", nl).encode("utf-8")); print("Done. Run bump_version.bat, start the program, click Self-test: all checks must pass BEFORE the clean-up.")
