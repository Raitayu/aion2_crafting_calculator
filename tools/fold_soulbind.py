"""Folds the Soulbind patches 06 and 07 into 01d-soulbind-engine.js. Run from the repo root.
  python tools/fold_soulbind.py           -> checks everything, writes nothing
  python tools/fold_soulbind.py --apply   -> does it
Behavior stays the same. After it: build, run Self-test, and compare the Reroll cost table (see message)."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
S = root / "src" / "scripts"; page_f = root / "src" / "page.html"; f1 = S / "01d-soulbind-engine.js"
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
for p in (f1, page_f, S / "06-soulbind-redistribution-v9.js", S / "07-soulbind-redistribution-v10-best.js"):
    if not p.exists(): sys.exit("%s not found. Nothing changed (already folded, or run this from the repo root)." % p.name)
t = rd(f1); page = rd(page_f); nl = "\r\n" if "\r\n" in t else "\n"
NEW = r'''
// ---- Soulbind redistribution (folded in from the former scripts 06 and 07)
// A line already on the item gives its chance evenly to the other options of the same kind:
// stats -> other stats, skills/passives -> other skills/passives.
const SOUL_V9 = (() => {
  const isSkillRange = r => /^\s*Lv\.?/i.test(String(r == null ? '' : r));
  const catsOf = pool => pool.map(p => (isSkillRange(p[2]) ? 1 : 0));
  function eff(w, cat, used, out) {
    const uw = [0, 0], un = [0, 0], tn = [0, 0];
    for (let i = 0; i < w.length; i++) {
      tn[cat[i]]++;
      if (used[i]) { uw[cat[i]] += w[i]; un[cat[i]]++; }
    }
    const add = [0, 1].map(c => (tn[c] - un[c] > 0 ? uw[c] / (tn[c] - un[c]) : 0));
    let tot = 0;
    for (let i = 0; i < w.length; i++) { out[i] = used[i] ? 0 : w[i] + add[cat[i]]; tot += out[i]; }
    return tot;
  }
  function draw(e, tot, rnd) {
    let rr = rnd() * tot, last = -1;
    for (let i = 0; i < e.length; i++) {
      if (e[i] <= 0) continue;
      last = i; rr -= e[i];
      if (rr < 0) return i;
    }
    return last;
  }
  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function availEff(pool, names) {
    const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
    const used = pool.map(p => (names.has(p[0]) ? 1 : 0));
    eff(w, cat, used, e);
    const out = [];
    pool.forEach((p, i) => { if (!used[i]) out.push([p[0], e[i], p[2]]); });
    return out;
  }
  function single(pool, idxs, ti) {
    const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
    const used = new Uint8Array(w.length);
    idxs.forEach(i => { used[i] = 1; });
    const tot = eff(w, cat, used, e);
    return tot > 0 ? e[ti] / tot : 0;
  }
  // best-case table: the k highest-chance options of the same kind sit on the item
  function best(pool, ti, k) {
    const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
    const same = [];
    w.forEach((x, i) => { if (i !== ti && cat[i] === cat[ti]) same.push(i); });
    same.sort((a, b) => w[b] - w[a]);
    const top = same.slice(0, Math.max(0, Math.min(k, same.length)));
    const used = new Uint8Array(w.length);
    top.forEach(i => { used[i] = 1; });
    const tot = eff(w, cat, used, e);
    return { p: tot > 0 ? e[ti] / tot : 0, top };
  }
  return { eff, catsOf, availEff, single, best, draw, mulberry };
})();
window.__soulV9 = SOUL_V9;

function soulRuns(pool, lines, locked, targets) {
  const { eff, catsOf, draw, mulberry } = SOUL_V9;
  const key = 'v9' + JSON.stringify([pool.map(p => [p[0], p[1], p[2]]), lines, locked, targets]);
  if (SOUL_RUNS_CACHE.has(key)) return SOUL_RUNS_CACHE.get(key);
  const names = pool.map(p => p[0]), w = pool.map(p => Number(p[1])), cat = catsOf(pool), m = w.length;
  const at = new Map(names.map((n, i) => [n, i]));
  const cur = lines.map(n => (at.has(n) ? at.get(n) : -1));
  const tgt = new Set(targets.filter(n => at.has(n)).map(n => at.get(n)));
  const cand = [];
  lines.forEach((n, i) => { if (cur[i] >= 0 && !locked.includes(i) && !tgt.has(cur[i])) cand.push(i); });
  let res = null;
  if (cand.length && tgt.size) {
    const runs = 6000, rnd = mulberry(20261119);
    res = new Uint32Array(runs);
    const e = new Float64Array(m);
    for (let r = 0; r < runs; r++) {
      const c = cur.slice(), used = new Uint8Array(m);
      for (const i of c) if (i >= 0) used[i] = 1;
      let att = 0;
      while (att < 50000) {
        att++;
        let li = cand[0];
        for (const k of cand) if (w[c[k]] < w[c[li]] - 1e-12) li = k;
        const tot = eff(w, cat, used, e);
        const x = draw(e, tot, rnd);
        if (x < 0 || tgt.has(x)) break;
        used[c[li]] = 0; used[x] = 1; c[li] = x;
      }
      res[r] = att;
    }
    res.sort();
  }
  if (SOUL_RUNS_CACHE.size > 12) SOUL_RUNS_CACHE.delete(SOUL_RUNS_CACHE.keys().next().value);
  SOUL_RUNS_CACHE.set(key, res);
  return res;
}

function soulPoolsNow() {
  const out = [];
  const add = (slot, cls) => {
    try {
      const all = typeof soulPools === 'function' ? soulPools() : soulPools;
      if (all && all[slot]) out.push(soulPoolFor(all[slot], slot, cls));
    } catch (e) {}
  };
  try { add(state.soul.slot, state.soul.className); } catch (e) {}
  try { add(state.soulUpgrades.slot, state.soul.className); } catch (e) {}
  return out;
}

function soulSim(w, start, t, policy, fixedPos, runs, allowed) {
  const { eff, catsOf, draw } = SOUL_V9;
  const pool = soulPoolsNow().find(p => p.length === w.length && p.every((r, i) => Math.abs(Number(r[1]) - w[i]) < 1e-9));
  if (!pool) return soulSimPlain.apply(this, arguments);
  const cat = catsOf(pool), m = w.length, e = new Float64Array(m), res = new Array(runs);
  for (let r = 0; r < runs; r++) {
    const cur = start.slice(), used = new Uint8Array(m);
    cur.forEach(i => { used[i] = 1; });
    let att = 0;
    while (att < 50000) {
      att++;
      let li = fixedPos;
      if (policy === 'low') {
        li = allowed[0];
        for (const k of allowed) if (w[cur[k]] < w[cur[li]] - 1e-12) li = k;
      }
      const tot = eff(w, cat, used, e);
      const x = draw(e, tot, Math.random);
      if (x < 0 || x === t) break;
      used[cur[li]] = 0; used[x] = 1; cur[li] = x;
    }
    res[r] = att;
  }
  res.sort((a, b) => a - b);
  const q = f => res[Math.min(runs - 1, Math.floor(f * runs))];
  return { mean: res.reduce((a, b) => a + b, 0) / runs, median: q(0.5), p90: q(0.9), p99: q(0.99) };
}

function soulOutcome(pool, lines, locked, targets) {
  const { eff, catsOf } = SOUL_V9;
  const o = soulOutcomeBase.apply(this, arguments);
  if (!o || o.message || !o.hits) return o;
  const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
  const have = new Set(lines.filter(Boolean));
  const used = pool.map(p => (have.has(p[0]) ? 1 : 0));
  const tot = eff(w, cat, used, e);
  const hitNames = new Set(o.hits.map(h => h[0]));
  let s = 0;
  pool.forEach((p, i) => { if (hitNames.has(p[0])) s += e[i]; });
  o.p = tot > 0 ? s / tot : 0;
  return o;
}
'''
if "const SOUL_V9" in t: sys.exit("Already folded.")

def once(s, needle):
    if s.count(needle) != 1: sys.exit("Expected exactly one of: %s  (found %d). Nothing changed. Send me this message." % (needle[:70], s.count(needle)))
    return s.index(needle)

h_sim = "function soulSim(w,start,t,policy,fixedPos,runs,allowed){"
h_out = "function soulOutcome(pool,lines,locked,targets){"
h_runs = "function soulRuns(pool,lines,locked,targets){"
h_next = "function soulCostInfo(){"
once(t, h_sim); once(t, h_out); once(t, h_runs); once(t, h_next); once(t, "const SOUL_RUNS_CACHE=new Map();")
a = t.index(h_runs); b = t.index(h_next)
if not a < b: sys.exit("Unexpected order of soulRuns and soulCostInfo. Nothing changed. Send me this message.")
new = t[:a] + "/*SOULRUNS*/" + t[b:]
new = new.replace(h_sim, "function soulSimPlain(w,start,t,policy,fixedPos,runs,allowed){", 1).replace(h_out, "function soulOutcomeBase(pool,lines,locked,targets){", 1)
block = NEW.strip("\n").replace("\n", nl) + nl
sr = block.index("function soulRuns("); se = block.index("function soulPoolsNow(")
runs_code, rest = block[sr:se], block[:sr] + block[se:]
new = new.replace("/*SOULRUNS*/", runs_code, 1)
if not new.endswith(nl): new += nl
new += nl + rest

tags = ["<script>@@06-soulbind-redistribution-v9.js@@</script>", "<script>@@07-soulbind-redistribution-v10-best.js@@</script>"]
newpage = page
for tg in tags:
    if newpage.count(tg) != 1: sys.exit("Expected exactly one %s in page.html. Nothing changed." % tg)
    newpage = newpage.replace(tg + "\r\n", "", 1) if (tg + "\r\n") in newpage else newpage.replace(tg, "", 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01d: soulRuns replaced by the redistribution version; soulSim and soulOutcome keep their old code as soulSimPlain / soulOutcomeBase")
print("  - 01d: helpers and best-case table added as SOUL_V9 (also available as window.__soulV9, as before)")
print("  - page.html: scripts 06 and 07 removed; the two files are deleted")
if apply:
    f1.write_bytes(new.encode("utf-8")); page_f.write_bytes(newpage.encode("utf-8"))
    (S / "06-soulbind-redistribution-v9.js").unlink(); (S / "07-soulbind-redistribution-v10-best.js").unlink()
    print("Done. Run build_html.bat, python tools/check_html.py, then Self-test.")
