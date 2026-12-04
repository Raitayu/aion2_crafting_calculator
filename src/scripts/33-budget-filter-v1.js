
/*budget-filter-v1*/
(function () {
  if (window.budgetFilterV1) return;
  if (typeof document === 'undefined' || !document.body) { window.budgetFilterV1 = 'missing'; return; }
  window.budgetFilterV1 = 1;

  const KEY = 'aion2v1budget';
  let cfg = { max: 0, total: 0 };
  const bad = { max: false, total: false };
  try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') cfg = { max: +j.max || 0, total: +j.total || 0 }; } catch (e) { }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { } };

  function parseKina(s) {
    const m = String(s == null ? '' : s).match(/\d[\d,\s\u00a0\u202f]*(?:\.\d+)?/);
    if (!m) return null;
    const v = parseFloat(m[0].replace(/[,\s\u00a0\u202f]/g, ''));
    return Number.isFinite(v) ? v : null;
  }
  // "150K", "1.7M", "1,7M", "2B", "1 500 000", "1,500,000" -> number. Empty -> 0. Not understood -> NaN.
  function parseAmount(s) {
    const t = String(s == null ? '' : s).trim().toLowerCase().replace(/[\s\u00a0\u202f_']/g, '').replace(/kina$/, '');
    if (!t) return 0;
    const m = t.match(/^([\d.,]+)([kmb]?)$/);
    if (!m) return NaN;
    let n = m[1];
    if (m[2] && /^\d+,\d{1,2}$/.test(n)) n = n.replace(',', '.');
    else n = n.replace(/,/g, '');
    if ((n.match(/\./g) || []).length > 1) n = n.replace(/\./g, '');
    const v = parseFloat(n) * ({ k: 1e3, m: 1e6, b: 1e9 }[m[2]] || 1);
    return Number.isFinite(v) && v >= 0 ? Math.round(v) : NaN;
  }
  function fmtAmount(v) {
    v = +v || 0;
    if (!v) return '';
    for (const [u, c] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
      if (v >= u) { const x = v / u; if (Math.abs(x * 100 - Math.round(x * 100)) < 1e-6) return String(Math.round(x * 100) / 100) + c; }
    }
    return Math.round(v).toLocaleString('en-GB');
  }
  function plan(c, cost, run, hasRun) {
    if (c.max > 0 && (cost == null || cost > c.max)) return false;
    if (c.total > 0 && hasRun && (run == null || run > c.total)) return false;
    return true;
  }
  window.__bf = { parseKina, parseAmount, fmtAmount, plan };

  const kina = td => {
    if (!td) return null;
    const t = td.querySelector('[title]');
    return parseKina(t ? t.getAttribute('title') : td.textContent);
  };

  function hint() {
    const el = document.getElementById('bfhint');
    if (!el) return;
    const p = [];
    if (bad.max || bad.total) p.push('Not understood: use a number or K / M / B, for example 150K or 1.7M.');
    if (!bad.max && cfg.max > 0) p.push('per option ≤ ' + Math.round(cfg.max).toLocaleString('en-GB'));
    if (!bad.total && cfg.total > 0) p.push('route ≤ ' + Math.round(cfg.total).toLocaleString('en-GB'));
    el.textContent = p.join(' · ');
  }

  function apply() {
    const out = document.getElementById('upout');
    if (!out) return;
    let all = 0, shown = 0, route = 0;
    for (const table of out.querySelectorAll('table.u')) {
      const heads = [...table.querySelectorAll('thead th')].map(t => t.textContent.trim().toLowerCase());
      const ci = heads.indexOf('cost'), ri = heads.indexOf('running total');
      if (ci < 0) continue;
      for (const tr of table.querySelectorAll('tbody tr')) {
        const tds = tr.querySelectorAll('td');
        if (tds.length < heads.length) continue;
        const cost = kina(tds[ci]), run = ri >= 0 ? kina(tds[ri]) : null;
        const show = plan(cfg, cost, run, ri >= 0);
        tr.style.display = show ? '' : 'none';
        all++;
        if (show) { shown++; if (run != null && run > route) route = run; }
      }
    }
    hint();
    const info = document.getElementById('bfinfo');
    if (info) {
      const active = cfg.max > 0 || cfg.total > 0;
      info.textContent = active ? 'Showing ' + shown + ' of ' + all + ' options' + (cfg.total > 0 && route ? ' · this route costs ' + Math.round(route).toLocaleString('en-GB') + ' Kina in total' : '') + (cfg.max > 0 ? '. Options with an unknown price are hidden.' : '.') : '';
    }
  }

  function ensureBar() {
    const out = document.getElementById('upout');
    if (!out || out.querySelector('#upbudget')) return;
    const d = document.createElement('div');
    d.id = 'upbudget'; d.className = 'u-s';
    d.style.cssText = 'margin:8px 0;padding:8px 10px;border:1px solid #344155;border-radius:8px;background:#101925';
    d.innerHTML = '<b>Budget</b> <label>Hide options costing more than <input id="bfmax" type="text" inputmode="text" autocomplete="off" placeholder="e.g. 500K" style="width:110px"> Kina</label> ' +
      '<label>Only the best-value route up to <input id="bftot" type="text" inputmode="text" autocomplete="off" placeholder="e.g. 1.7M" style="width:110px"> Kina in total</label> ' +
      '<button type="button" class="u-btn" id="bfclr">Clear</button> <span id="bfhint" class="muted"></span> <span id="bfinfo" class="muted"></span>';
    out.prepend(d);
    d.querySelector('#bfmax').value = fmtAmount(cfg.max);
    d.querySelector('#bftot').value = fmtAmount(cfg.total);
  }

  const keyOf = id => id === 'bfmax' ? 'max' : 'total';
  document.addEventListener('input', e => {
    const t = e.target;
    if (!t || (t.id !== 'bfmax' && t.id !== 'bftot')) return;
    const v = parseAmount(t.value), k = keyOf(t.id);
    bad[k] = Number.isNaN(v);
    cfg[k] = bad[k] ? 0 : v;
    persist(); apply();
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (!t || (t.id !== 'bfmax' && t.id !== 'bftot')) return;
    const k = keyOf(t.id);
    if (!bad[k]) t.value = fmtAmount(cfg[k]);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('#bfclr')) return;
    cfg = { max: 0, total: 0 }; bad.max = bad.total = false; persist();
    const a = document.getElementById('bfmax'), b = document.getElementById('bftot');
    if (a) a.value = ''; if (b) b.value = '';
    apply();
  });

  let queued = false;
  const run = () => { queued = false; try { ensureBar(); apply(); } catch (err) { console.error(err); } };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } }).observe(document.body, { childList: true, subtree: true });
  run();
})();
