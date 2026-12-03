

/* soulbind-redistribution-v10-best: best-case table under the same-kind rule */
(function () {
  if (!window.__soulV9 || window.__soulV9.best) return;
  const { eff, catsOf } = window.__soulV9;
  window.__soulV9.best = function (pool, ti, k) {
    const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
    const same = [];
    w.forEach((x, i) => { if (i !== ti && cat[i] === cat[ti]) same.push(i); });
    same.sort((a, b) => w[b] - w[a]);
    const top = same.slice(0, Math.max(0, Math.min(k, same.length)));
    const used = new Uint8Array(w.length);
    top.forEach(i => { used[i] = 1; });
    const tot = eff(w, cat, used, e);
    return { p: tot > 0 ? e[ti] / tot : 0, top };
  };
})();

