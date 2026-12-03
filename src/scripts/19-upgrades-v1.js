

/*upgrades-v1*/
(function () {
  if (window.__upgradesV1) return;
  if (typeof state === 'undefined' || typeof fodderGroups !== 'function' || typeof fodderChoice !== 'function') { console.error('Upgrades patch NOT applied: base calculator not found'); window.__upgradesV1 = 'missing'; return; }
  window.__upgradesV1 = 1;
  const isW = s => /^W\d+$/.test(String(s));
  const worldKey = () => /^113/.test(String(server)) ? 'W63' : /^123/.test(String(server)) ? 'W73' : null;
  const origFG = window.fodderGroups;
  function worldStats() {
    if (isW(server) || state.ui.useWorld === false) return null;
    const w = worldKey(), f = w && state.fodder && state.fodder[w];
    return f && f.groups && Object.keys(f.groups).length ? f.groups : null;
  }
  window.fodderGroups = function () {
    const base = origFG.apply(this, arguments), wg = worldStats();
    if (!wg) return base;
    const out = {};
    for (const k of new Set([...Object.keys(base), ...Object.keys(wg)])) {
      const s = base[k], g = wg[k], all = [];
      if (s) for (const [n, p] of s.low) all.push([n + ' (Server)', p, 'Server']);
      if (g) for (const [n, p] of g.low) all.push([n + ' (Global Market)', p, 'Global Market']);
      all.sort((a, b) => a[1] - b[1]);
      const low = all.slice(0, 10); if (!low.length) continue;
      const mix = { Server: 0, 'Global Market': 0 }; for (const x of low) mix[x[2]]++;
      out[k] = { n: (s ? s.n : 0) + (g ? g.n : 0), used: low.length, avg: low.reduce((a, x) => a + x[1], 0) / low.length, low, mix };
    }
    return out;
  };
  window.__qlFodderNote = function () {
    let ch = ''; try { ch = fodderChoice(); } catch (e) { }
    if (!ch) return '';
    const g = window.fodderGroups()[ch];
    if (!g) return '';
    if (!g.mix) return '<br><span class="muted">Fodder bought from: ' + (isW(server) ? 'this World Market' : 'your server') + (isW(server) || state.ui.useWorld === false ? '' : ' (no Global Market prices fetched yet)') + '</span>';
    const parts = ['Server', 'Global Market'].filter(k => g.mix[k]).map(k => g.mix[k] + ' on ' + k).join(', '), c = g.low[0];
    return '<br><span class="muted">Fodder bought from: ' + esc(parts) + ' (of the ' + g.used + ' cheapest). Cheapest: ' + esc(c[0]) + ' ' + fmt(c[1]) + '</span>';
  };
  window.__qlAmpNote = function (r, u) {
    if (+u.amp > 0) return 'Amplify Stone: <b>your price</b><br>';
    return r && r.ampName ? 'Amplify Stone bought from: <b>' + esc(r.ampName) + '</b><br>' : '';
  };
})();

