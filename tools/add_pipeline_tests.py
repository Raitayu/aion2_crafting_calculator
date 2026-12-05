"""Adds Self-test checks for the price pipeline, the price history and the good-deal marker. Run from the repo root.
  python tools/add_pipeline_tests.py           -> checks everything, writes nothing
  python tools/add_pipeline_tests.py --apply   -> does it
Changes 34-selftest.js (new checks) and 32-price-history.js (two small helpers the checks use). The checks use throwaway
server ids and remove everything they stored, so your prices and history are not touched."""
import sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
P34, P32 = S / "34-selftest.js", S / "32-price-history.js"
for p in (P34, P32):
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
r34, r32 = rd(P34), rd(P32)
nl34 = "\r\n" if "\r\n" in r34 else "\n"; nl32 = "\r\n" if "\r\n" in r32 else "\n"
t34, t32 = r34.replace("\r\n", "\n"), r32.replace("\r\n", "\n")
if "function pipe(" in t34: sys.exit("Already done.")
A1 = "    }]\n  ];\n\n  function run() {"
if t34.count(A1) != 1: sys.exit("Self-test: the end of the test list is not what I expected (found %d). Nothing changed. Send me this message." % t34.count(A1))
A0 = "  const tests = [\n"
if t34.count(A0) != 1: sys.exit("Self-test: the start of the test list is not what I expected. Nothing changed. Send me this message.")
A2 = "  window.__dealCalc = dealCalc;\n"
if t32.count(A2) != 1: sys.exit("Price history: window.__dealCalc line not found (the good-deal marker is not installed?). Nothing changed. Send me this message.")
if "__histGet" in t32: sys.exit("Price history already has the helpers. Nothing changed.")
HELPERS = r"""
  // ---- price pipeline checks: they use throwaway server ids and remove everything they stored
  const row = (n, p, k) => ({ item_key: k, name: n, price: p, listed: p != null, listings: p != null ? 3 : 0, captured_at: '2026-01-01T00:00:00.000Z' });
  function pipe(fn) {
    if (typeof window.applySnapshot !== 'function' || typeof catalog === 'undefined') SKIP('applySnapshot not found');
    const x = { sid: 'ZT1', wid: 'ZW1', A: 'Zz Test Item A', B: 'Zz Test Item B', AMP: 'Amplify Stone Zz Test' };
    const had = [x.A, x.B, x.AMP].some(n => catalog.has(n));
    try { return fn(x); }
    finally {
      delete state.caches[x.sid]; delete state.caches[x.wid];
      if (state.fodder) { delete state.fodder[x.sid]; delete state.fodder[x.wid]; }
      if (!had) for (const n of [x.A, x.B, x.AMP]) catalog.delete(n);
      if (typeof window.__histDrop === 'function') { window.__histDrop(x.sid); window.__histDrop(x.wid); }
    }
  }
"""
TESTS = r"""
    ['Price snapshot: a listed item gets its price, an unlisted one gets none', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001), row(x.B, null, 9000002)], [x.A, x.B], x.sid);
      const c = state.caches[x.sid];
      return c && c[x.A] && c[x.A].price === 1000 && c[x.B] && c[x.B].price == null ? true : 'Got ' + JSON.stringify([c && c[x.A] && c[x.A].price, c && c[x.B] && c[x.B].price]);
    })],
    ['Price snapshot: the previous price is kept when the price changes', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001)], [x.A], x.sid);
      window.applySnapshot([row(x.A, 800, 9000001)], [x.A], x.sid);
      const p1 = state.caches[x.sid][x.A].prev;
      window.applySnapshot([row(x.A, 800, 9000001)], [x.A], x.sid);
      const c = state.caches[x.sid][x.A];
      return c.price === 800 && p1 === 1000 && c.prev === 1000 ? true : 'price ' + c.price + ', previous after change ' + p1 + ', previous after a repeat ' + c.prev;
    })],
    ['Price snapshot: an item that becomes unlisted keeps its last known price', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001)], [x.A], x.sid);
      window.applySnapshot([row(x.A, null, 9000001)], [x.A], x.sid);
      const c = state.caches[x.sid][x.A];
      return c.price == null && c.lastPrice === 1000 ? true : 'price ' + c.price + ', last known ' + c.lastPrice;
    })],
    ['Price snapshot: a Questlog snapshot stores every item, not only the ones asked for', () => pipe(x => {
      const items = [row(x.A, 1000, 9000001), row(x.B, 500, 9000002)]; items.__ql = true;
      window.applySnapshot(items, [x.A], x.sid);
      const c = state.caches[x.sid];
      return c[x.B] && c[x.B].price === 500 ? true : 'The second item was not stored';
    })],
    ['Price snapshot: Amplify Stone prices are always stored', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001), row(x.AMP, 70000, 9000003)], [x.A], x.sid);
      const c = state.caches[x.sid];
      return c[x.AMP] && c[x.AMP].price === 70000 ? true : 'The Amplify Stone was not stored';
    })],
    ['Price snapshot: World Market prices go to the World Market cache', () => pipe(x => {
      const items = [row(x.A, 1000, 9000001)]; items.__world = { sid: x.wid, items: [row(x.A, 900, 9000001)] };
      window.applySnapshot(items, [x.A], x.sid);
      const s = state.caches[x.sid] && state.caches[x.sid][x.A], w = state.caches[x.wid] && state.caches[x.wid][x.A];
      return s && s.price === 1000 && w && w.price === 900 ? true : 'server ' + (s && s.price) + ', World Market ' + (w && w.price);
    })],
    ['Price snapshot: a failed World Market part keeps the server prices and reports the error', () => pipe(x => {
      const items = [row(x.A, 1000, 9000001)]; items.__worldErr = 'test error';
      window.applySnapshot(items, [x.A], x.sid);
      const ok = state.caches[x.sid][x.A].price === 1000 && window.__qlWorldErr === 'test error';
      window.__qlWorldErr = null;
      return ok ? true : 'The server price or the error message is missing';
    })],
    ['Price history: saves the server price and the World Market price', () => {
      if (typeof window.__histGet !== 'function') SKIP('price history not loaded');
      return pipe(x => {
        const items = [row(x.A, 1000, 9000001)]; items.__world = { sid: x.wid, items: [row(x.A, 900, 9000001)] };
        window.applySnapshot(items, [x.A], x.sid);
        const s = window.__histGet(x.sid, x.A), w = window.__histGet(x.wid, x.A);
        return s.length === 1 && s[0][1] === 1000 && w.length === 1 && w[0][1] === 900 ? true : 'server points ' + s.length + ', World Market points ' + w.length;
      });
    }],
    ['Price history: adds a point only when the price changes', () => {
      if (typeof window.__histGet !== 'function') SKIP('price history not loaded');
      return pipe(x => {
        for (const p of [1000, 1000, 800]) window.applySnapshot([row(x.A, p, 9000001)], [x.A], x.sid);
        const h = window.__histGet(x.sid, x.A);
        return h.length === 2 && h[0][1] === 1000 && h[1][1] === 800 ? true : 'points: ' + JSON.stringify(h.map(p => p[1]));
      });
    }],
    ['Good-deal marker: a 30% drop after days at the old price is flagged', () => {
      if (typeof window.__dealCalc !== 'function') SKIP('good-deal marker not loaded');
      const D = 864e5, N = Date.now(), r = window.__dealCalc([[N - 6 * D, 1000, N - 2 * D], [N - D, 700, N - 36e5]], 700, N, 20);
      return r && Math.round(r.drop) === 30 ? true : 'Got ' + JSON.stringify(r);
    }],
    ['Good-deal marker: a 15% drop is not flagged at a 20% threshold', () => {
      if (typeof window.__dealCalc !== 'function') SKIP('good-deal marker not loaded');
      const D = 864e5, N = Date.now();
      return window.__dealCalc([[N - 6 * D, 1000, N - 2 * D], [N - D, 850, N - 36e5]], 850, N, 20) === null ? true : 'A 15% drop was flagged';
    }],
    ['Good-deal marker: needs a day of earlier history and a fetch in the last 24 hours', () => {
      if (typeof window.__dealCalc !== 'function') SKIP('good-deal marker not loaded');
      const D = 864e5, H = 36e5, N = Date.now(), bad = [];
      if (window.__dealCalc([[N - 20 * H, 1000, N], [N - H, 600, N - H]], 600, N, 20) !== null) bad.push('less than a day of history was accepted');
      if (window.__dealCalc([[N - 6 * D, 1000, N], [N - 2 * D, 600, N - 30 * H]], 600, N, 20) !== null) bad.push('a stale price was accepted');
      if (window.__dealCalc([[N - 6 * D, 600, N]], 600, N, 20) !== null) bad.push('a single point was accepted');
      if (window.__dealCalc([[N - 6 * D, 1000, N - 2 * D], [N - D, 700, N - H]], 650, N, 20) !== null) bad.push('a price that differs from the last saved point was accepted');
      return bad.length ? bad.join('; ') : true;
    }]
"""
n34 = t34.replace(A0, HELPERS.lstrip("\n") + "\n" + A0, 1).replace(A1, "    }],\n" + TESTS.strip("\n") + "\n  ];\n\n  function run() {", 1)
n32 = t32.replace(A2, A2 + "  window.__histGet = (id, name) => ((db.s[id] || {})[name] || []).map(p => p.slice());\n  window.__histDrop = id => { delete db.s[id]; persist(); };\n", 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 34-selftest.js: 12 new checks (7 price snapshot, 2 price history, 3 good-deal marker)")
print("  - 32-price-history.js: two helpers for the checks")
if apply:
    P34.write_bytes(n34.replace("\n", nl34).encode("utf-8")); P32.write_bytes(n32.replace("\n", nl32).encode("utf-8"))
    print("Done. Run bump_version.bat, start the program and click Self-test: all 12 checks should pass BEFORE the pipeline fold.")
