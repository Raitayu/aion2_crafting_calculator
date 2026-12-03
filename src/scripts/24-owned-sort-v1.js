

/*owned-sort-v1*/
(function () {
  if (window.__ownedSortV1) return;
  const panel = document.getElementById('pOwned');
  if (typeof state === 'undefined' || !panel) { console.error('Owned sort NOT applied: base calculator not found'); window.__ownedSortV1 = 'missing'; return; }
  window.__ownedSortV1 = 1;
  const S = () => (state.ui.osc || (state.ui.osc = {}));
  const num = s => { const m = /^[\u2212-]?\d[\d,]*\.?\d*|^[\u2212-]?\.\d+/.exec(String(s).trim()); return m ? parseFloat(m[0].replace(/,/g, '').replace('\u2212', '-')) : NaN; };
  let busy = false;
  function sortBox(box) {
    const tb = box.querySelector('table'); if (!tb || !tb.rows.length) return;
    const head = tb.rows[0], ths = [...head.cells], st = S()[box.id];
    ths.forEach((th, i) => {
      if (th.dataset.lab === undefined) th.dataset.lab = th.textContent;
      th.style.cursor = 'pointer'; th.title = 'Click to sort';
      th.textContent = th.dataset.lab + (st && st.col === i ? (st.dir > 0 ? ' \u25b2' : ' \u25bc') : '');
      th.onclick = () => {
        const cur = S()[box.id], textCol = i === 0 || /^(Group|Why)/.test(th.dataset.lab);
        S()[box.id] = { col: i, dir: cur && cur.col === i ? -cur.dir : (textCol ? 1 : -1) };
        save(); busy = true; sortBox(box); busy = false;
      };
    });
    if (!st) return;
    const rows = [...tb.rows].slice(1), val = r => { const c = r.cells[st.col]; if (!c) return ''; const inp = c.querySelector('input'); return inp ? inp.value : c.textContent.trim(); };
    const vals = rows.map(r => val(r)), blank = v => v === '' || v === '\u2013' || /^no price/i.test(v), nb = vals.filter(v => !blank(v)).length, nn = vals.filter(v => !isNaN(num(v))).length, numeric = nn > 0 && nn >= nb / 2;
    const keyed = rows.map((r, i) => ({ r, v: vals[i], n: num(vals[i]), i }));
    keyed.sort((a, b) => {
      if (numeric) { const an = isNaN(a.n), bn = isNaN(b.n); if (an || bn) return an === bn ? a.i - b.i : an ? 1 : -1; return (a.n - b.n) * st.dir || a.i - b.i; }
      return a.v.localeCompare(b.v) * st.dir || a.i - b.i;
    });
    const body = tb.tBodies[0] || tb; keyed.forEach(k => body.appendChild(k.r));
  }
  function attach(id) {
    const box = document.getElementById(id); if (!box) return false;
    new MutationObserver(() => { if (!busy) { busy = true; try { sortBox(box); } finally { busy = false; } } }).observe(box, { childList: true });
    sortBox(box); return true;
  }
  attach('otable'); if (!attach('obound')) setTimeout(() => attach('obound'), 600);
  const os = document.getElementById('osort'); if (os) os.addEventListener('change', () => { delete S().otable; save(); if (typeof renderOwned === 'function') renderOwned(); });
})();

