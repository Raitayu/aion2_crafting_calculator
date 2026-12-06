"""Adds Self-test checks for the fodder prices (server and World Market combined). Run from the repo root.
  python tools/add_fodder_tests.py           -> checks, writes nothing
  python tools/add_fodder_tests.py --apply   -> does it
Changes 34-selftest.js only. The checks need a regular server selected (not a World Market) and put everything back."""
import sys, pathlib
S = pathlib.Path.cwd() / "src" / "scripts"; apply = "--apply" in sys.argv; p = S / "34-selftest.js"
if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
raw = p.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in raw else "\n"; t = raw.replace("\r\n", "\n")
if "function fod(" in t: sys.exit("Already done.")
if "aion2_dmg_baseline" not in t: sys.exit("Run add_dmg_baseline_test.py first. Nothing changed.")
A0 = "  const tests = [\n"; A1 = "\n  ];\n\n  function run() {"
if t.count(A0) != 1 or t.count(A1) != 1: sys.exit("The test list in 34-selftest.js is not what I expected. Nothing changed. Send me this message.")
HELP = r"""
  // ---- fodder price checks: they use temporary entries and put everything back
  function fod(fn) {
    need('fodderGroups');
    const srv = String(server), wk = /^113/.test(srv) ? 'W63' : /^123/.test(srv) ? 'W73' : null;
    if (!wk) SKIP('select a regular server first');
    const had = state.fodder !== undefined, f0 = state.fodder || (state.fodder = {}), saved = [srv, wk].map(id => [id, Object.prototype.hasOwnProperty.call(f0, id), f0[id]]);
    const ui = { src: state.ui.fodderSrc, w: state.ui.useWorld };
    const grp = low => ({ All: { n: low.length, used: low.length, avg: low.reduce((a, x) => a + x[1], 0) / low.length, low } });
    try { state.ui.useWorld = true; return fn({ srv, wk, set: (s, w) => { f0[srv] = { at: '', groups: s ? grp(s) : {} }; f0[wk] = { at: '', groups: w ? grp(w) : {} }; } }); }
    finally {
      for (const [id, h, v] of saved) { if (h) f0[id] = v; else delete f0[id]; }
      if (!had) delete state.fodder;
      state.ui.fodderSrc = ui.src; state.ui.useWorld = ui.w;
    }
  }
"""
TESTS = r"""
    ['Fodder prices: with the World Market switched off only your server counts', () => fod(x => {
      x.set([['S1', 500], ['S2', 900]], [['W1', 300]]); state.ui.useWorld = false;
      const g = window.fodderGroups().All;
      return g && g.low.length === 2 && g.low[0][0] === 'S1' && !g.mix ? true : 'Got ' + JSON.stringify(g);
    })],
    ['Fodder prices: server and World Market are combined, cheapest first, with the source in each name', () => fod(x => {
      x.set([['S1', 500], ['S2', 900]], [['W1', 300], ['W2', 700]]);
      const g = window.fodderGroups().All;
      const ok = g && g.low.map(l => l[0] + ':' + l[1]).join('|') === 'W1 (Global Market):300|S1 (Server):500|W2 (Global Market):700|S2 (Server):900' && g.n === 4 && g.used === 4 && g.avg === 600 && g.mix.Server === 2 && g.mix['Global Market'] === 2;
      return ok ? true : 'Got ' + JSON.stringify(g);
    })],
    ['Fodder prices: only the 10 cheapest of both sides are kept', () => fod(x => {
      const mk = (p, base) => Array.from({ length: 8 }, (_, i) => [p + i, base + i * 10]);
      x.set(mk('S', 100), mk('W', 105));
      const g = window.fodderGroups().All;
      return g && g.low.length === 10 && g.used === 10 && g.n === 16 && g.low.every((l, i, a) => !i || a[i - 1][1] <= l[1]) ? true : 'Got ' + JSON.stringify(g && { n: g.n, used: g.used, len: g.low.length });
    })],
    ['Fodder prices: a category only the World Market has is still offered', () => fod(x => {
      const f = state.fodder; f[x.srv] = { at: '', groups: {} }; f[x.wk] = { at: '', groups: { All: { n: 1, used: 1, avg: 300, low: [['W1', 300]] } } };
      const g = window.fodderGroups().All;
      return g && g.low.length === 1 && g.low[0][0] === 'W1 (Global Market)' && g.mix['Global Market'] === 1 && g.mix.Server === 0 ? true : 'Got ' + JSON.stringify(g);
    })],
    ['Fodder note: says where the fodder is bought from', () => fod(x => {
      need('fodderChoice'); if (typeof window.__qlFodderNote !== 'function') SKIP('fodder note not found');
      x.set([['S1', 500]], [['W1', 300]]); state.ui.fodderSrc = 'All';
      const t = window.__qlFodderNote();
      return /Fodder bought from: 1 on Server, 1 on Global Market \(of the 2 cheapest\)\. Cheapest: W1 \(Global Market\) 300/.test(t) ? true : 'Got ' + t;
    })],
    ['Amplify note: names the market the Amplify Stone comes from, or says it is your price', () => {
      if (typeof window.__qlAmpNote !== 'function') SKIP('amplify note not found');
      const a = window.__qlAmpNote({ ampName: 'Zz Stone' }, { amp: 0 }), b = window.__qlAmpNote({ ampName: 'Zz Stone' }, { amp: 5 }), c = window.__qlAmpNote({}, { amp: 0 });
      return a === 'Amplify Stone bought from: <b>Zz Stone</b><br>' && b === 'Amplify Stone: <b>your price</b><br>' && c === '' ? true : 'Got ' + JSON.stringify([a, b, c]);
    }]
"""
new = t.replace(A0, HELP.lstrip("\n") + "\n" + A0, 1).replace(A1, ",\n" + TESTS.strip("\n") + A1, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": 34-selftest.js gets 6 fodder price checks")
if apply:
    p.write_bytes(new.replace("\n", nl).encode("utf-8")); print("Done. Run bump_version.bat, start the program (pick a regular server, not a World Market), click Self-test: all 6 fodder checks must PASS before the fold.")
