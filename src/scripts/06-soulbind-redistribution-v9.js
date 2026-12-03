

/* soulbind-redistribution-v9
   A line already on the item gives its chance evenly to the other options of the same kind:
   stats -> other stats, skills/passives -> other skills/passives. */
(function () {
  if (window.soulRedistV9) return;
  if (typeof soulRuns !== 'function' || typeof soulOutcome !== 'function' || typeof soulSim !== 'function') {
    console.error('Soulbind v9 patch: expected soul functions not found, runtime part not applied');
    return;
  }
  window.soulRedistV9 = 1;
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
  const CACHE = new Map();
  window.soulRuns = function (pool, lines, locked, targets) {
    const key = 'v9' + JSON.stringify([pool.map(p => [p[0], p[1], p[2]]), lines, locked, targets]);
    if (CACHE.has(key)) return CACHE.get(key);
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
    if (CACHE.size > 12) CACHE.delete(CACHE.keys().next().value);
    CACHE.set(key, res);
    return res;
  };
  function poolsNow() {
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
  const origSim = soulSim;
  window.soulSim = function (w, start, t, policy, fixedPos, runs, allowed) {
    const pool = poolsNow().find(p => p.length === w.length && p.every((r, i) => Math.abs(Number(r[1]) - w[i]) < 1e-9));
    if (!pool) return origSim.apply(this, arguments);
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
  };
  const origOutcome = soulOutcome;
  window.soulOutcome = function (pool, lines, locked, targets) {
    const o = origOutcome.apply(this, arguments);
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
  };
  window.__soulV9 = { eff, catsOf, availEff, single };
})();

