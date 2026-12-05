"""Adds Self-test checks for the World Market price merge (cache(), readable(), Owned Materials). Run from the repo root.
  python tools/add_merge_tests.py           -> checks, writes nothing
  python tools/add_merge_tests.py --apply   -> does it
Changes 34-selftest.js only. The checks put temporary prices into your caches and restore them in all cases."""
import sys, pathlib
S = pathlib.Path.cwd() / "src" / "scripts"; apply = "--apply" in sys.argv; p = S / "34-selftest.js"
if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
raw = p.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in raw else "\n"; t = raw.replace("\r\n", "\n")
if "function mrg(" in t: sys.exit("Already done.")
if "function pipe(" not in t: sys.exit("Run add_pipeline_tests.py first. Nothing changed.")
A0 = "  const tests = [\n"; A1 = "\n  ];\n\n  function run() {"
if t.count(A0) != 1 or t.count(A1) != 1: sys.exit("The test list in 34-selftest.js is not what I expected. Nothing changed. Send me this message.")
HELP = r"""
  // ---- World Market merge checks: they use temporary entries and put everything back
  function mrg(fn) {
    if (typeof cache !== 'function') SKIP('cache() not found');
    const srv = String(server), wk = /^113/.test(srv) ? 'W63' : /^123/.test(srv) ? 'W73' : null;
    if (!wk) SKIP('select a regular server first');
    const x = { A: 'Zz Merge Item A', saved: [], made: [], useWorld: state.ui.useWorld };
    x.put = (n, s, w) => {
      for (const [id, e] of [[srv, s], [wk, w]]) {
        if (!state.caches[id]) { state.caches[id] = {}; x.made.push(id); }
        const c = state.caches[id];
        if (!x.saved.some(q => q.id === id && q.n === n)) x.saved.push({ id, n, had: n in c, old: c[n] });
        if (e) c[n] = e; else delete c[n];
      }
    };
    state.ui.useWorld = true;
    try { return fn(x); }
    finally {
      for (const q of x.saved.reverse()) { const c = state.caches[q.id]; if (q.had) c[q.n] = q.old; else delete c[q.n]; }
      for (const id of x.made) if (state.caches[id] && !Object.keys(state.caches[id]).length) delete state.caches[id];
      state.ui.useWorld = x.useWorld;
    }
  }
"""
TESTS = r"""
    ['World Market merge: the cheaper side wins and says where it comes from', () => mrg(x => {
      x.put(x.A, { price: 1000, label: 'a' }, { price: 900, label: 'b' });
      const a = cache()[x.A]; if (!(a.price === 900 && a.src === 'Global Market' && /^@GM\|1000\|b$/.test(a.label))) return 'World Market cheaper: ' + JSON.stringify(a);
      x.put(x.A, { price: 800, label: 'a' }, { price: 900, label: 'b' });
      const b = cache()[x.A]; return b.price === 800 && b.src === 'Server' && /^@SV\|900\|a$/.test(b.label) ? true : 'Server cheaper: ' + JSON.stringify(b);
    })],
    ['World Market merge: an item that is only listed on one side is shown with its source', () => mrg(x => {
      x.put(x.A, null, { price: 300, label: 'b' });
      const a = cache()[x.A]; return a && a.price === 300 && a.src === 'Global Market' ? true : 'Got ' + JSON.stringify(a);
    })],
    ['World Market merge: a manual price is never replaced', () => mrg(x => {
      x.put(x.A, { price: 5, label: 'Manual override' }, { price: 1, label: 'b' });
      const a = cache()[x.A]; return a.price === 5 ? true : 'Got ' + a.price;
    })],
    ['World Market merge: finished dishes you sell keep your server price', () => mrg(x => {
      if (typeof COOK === 'undefined' || !COOK.length) SKIP('no cooking recipes');
      x.put(COOK[0].name, { price: 1000, label: 'a' }, { price: 900, label: 'b' });
      const a = cache()[COOK[0].name]; return a.price === 1000 ? true : 'Got ' + a.price;
    })],
    ['World Market merge: switching it off uses your server price only', () => mrg(x => {
      x.put(x.A, { price: 1000, label: 'a' }, { price: 900, label: 'b' }); state.ui.useWorld = false;
      const a = cache()[x.A]; return a.price === 1000 && !a.src ? true : 'Got ' + JSON.stringify(a);
    })],
    ['World Market merge: the price label explains where the price comes from', () => {
      need('readable'); const t = window.readable('@GM|1000|2026-01-01T00:00:00.000Z \u00b7 3 listings'), u = window.readable('@SV||');
      return /^Global Market \(server: 1,000\)\n/.test(t) && /^Server \(only listed here\)\n/.test(u) ? true : 'Got ' + JSON.stringify([t, u]);
    }],
    ['World Market merge: Owned Materials shows your server price, not the cheaper World Market price', () => mrg(x => {
      if (typeof window.renderOwned !== 'function' || !document.getElementById('otable')) SKIP('Owned Materials not found');
      x.put(x.A, { price: 1000, label: 'a' }, { price: 900, label: 'b' });
      const had = catalog.has(x.A), inv = state.inv[x.A]; catalog.set(x.A, { name: x.A, item_key: 9000001 }); state.inv[x.A] = 3;
      try {
        window.renderOwned();
        const tr = [...document.querySelectorAll('#otable tr')].find(r => r.children[0] && r.children[0].textContent.trim() === x.A);
        if (!tr) return 'The test item has no row in Owned Materials';
        const cell = tr.children[3].textContent.trim();
        return cell === '1,000' ? true : 'The unit price shows ' + cell + ' instead of 1,000';
      } finally {
        if (inv === undefined) delete state.inv[x.A]; else state.inv[x.A] = inv; if (!had) catalog.delete(x.A); window.renderOwned();
      }
    })]
"""
new = t.replace(A0, HELP.lstrip("\n") + "\n" + A0, 1).replace(A1, ",\n" + TESTS.strip("\n") + A1, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": 34-selftest.js gets 7 World Market merge checks")
if apply:
    p.write_bytes(new.replace("\n", nl).encode("utf-8")); print("Done. Run bump_version.bat, start the program, click Self-test: all checks must pass BEFORE the merge fold.")
