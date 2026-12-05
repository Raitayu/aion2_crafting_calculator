

/*questlog-v4*/
(function () {
  if (window.__questlogV4) return;
  const sel = document.getElementById('server');
  if (!sel || typeof fetchSnapshot !== 'function' || typeof applySnapshot !== 'function' || typeof catalog === 'undefined' || typeof state === 'undefined' || typeof cache !== 'function') {
    console.error('Questlog patch NOT applied: base calculator not found'); window.__questlogV4 = 'missing'; return;
  }
  window.__questlogV4 = 1;
  const WM = { W63: 'EU Elyos', W73: 'EU Asmodian' }, TAX = 20;
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  const grp = document.createElement('optgroup');
  grp.label = 'World Market (same faction, 20% sale tax)';
  grp.innerHTML = Object.entries(WM).map(([k, v]) => `<option value="${k}">${v} World Market</option>`).join('');
  sel.insertBefore(grp, sel.firstChild);
  sel.value = String(server);


  // ---------- cheapest of server and Global Market for every buying calculation ----------
  if (state.ui.useWorld === undefined) state.ui.useWorld = true;
  const css = document.createElement('style');
  css.textContent = '.qsrc{display:block;font-size:11px;color:#aab6c9}.qsrc.gm{color:#e8c577}#pQlCmp td,#pQlCmp th{padding:7px 6px}#pQlCmp td.l,#pQlCmp th.l{text-align:left}#pQlCmp small,#ctable small{display:block;color:#aab6c9;font-size:11px}#pQlCmp .win{color:#8fd694}#pQlCmp .tie{color:#aab6c9}#ctable small.gm{color:#e8c577}';
  document.head.appendChild(css);
  const lab = document.createElement('label'); lab.style.marginLeft = '10px';
  lab.innerHTML = '<input type="checkbox" id="qlUseW"> Use Global Market prices when cheaper';
  const sl = document.getElementById('serverlabel'); (sl && sl.parentElement ? sl.parentElement : document.body).insertBefore(lab, sl ? sl.nextSibling : null);
  const cb = lab.querySelector('input'); cb.checked = state.ui.useWorld !== false;
  cb.onchange = () => { state.ui.useWorld = cb.checked; redraw(); };

  let lastReg = isW(server) ? '12317' : String(server);
  function redraw() {
    if (typeof syncFees === 'function') syncFees();
    save(); render();
    if (typeof window.renderCrafts === 'function') window.renderCrafts();
    if (!$('pOwned').hidden && typeof window.renderOwned === 'function') window.renderOwned();
    if (!$('pMat').hidden && typeof renderMat === 'function') renderMat();
    if (!$('pCook').hidden && typeof renderCook === 'function') renderCook();
    if (!panel.hidden) renderCmp();
  }
  function apply() {
    const ui = state.ui;
    if (!isW(server)) lastReg = String(server);
    if (isW(server)) {
      if (!ui.feeBackup) ui.feeBackup = { fee: ui.fee, reg: ui.reg };
      ui.fee = TAX; ui.reg = ui.feeBackup.reg;
      $('serverlabel').textContent = `${WM[server] || 'EU'} · World Market · ${TAX}% sale tax + ${ui.reg}% registration fee, buyers pay the listed price · click a Fetch button to load prices`;
    } else if (ui.feeBackup) { ui.fee = ui.feeBackup.fee; ui.reg = ui.feeBackup.reg; delete ui.feeBackup; }
    redraw();
  }
  sel.addEventListener('change', apply);

  // ---------- Server vs World Market comparison tab ----------
  const panel = document.createElement('div'); panel.id = 'pQlCmp'; panel.hidden = true;
  panel.innerHTML = '<section><h2>Server vs World Market</h2><p class="muted" id="qcInfo"></p>' +
    '<label>Category <select id="qcCat"></select></label><label>Search <input id="qcSearch" type="search" placeholder="item name" style="width:170px"></label>' +
    '<label>Min listings on each side <input id="qcMin" type="number" min="0" step="1" value="1" style="width:60px"></label>' +
    '<label><input id="qcBoth" type="checkbox" checked> Only items listed on both</label>' +
    '<label>Sort <select id="qcSort"><option value="buyW">Buy: biggest saving on the World Market</option><option value="buyS">Buy: biggest saving on the server</option><option value="sellW">Sell: biggest gain on the World Market</option><option value="sellS">Sell: biggest gain on the server</option><option value="name">Name</option></select></label>' +
    '<p id="qcNote" class="muted"></p><div id="qcTable" class="scroll"></div></section>';
  const host = document.getElementById('pPlanner') ? document.getElementById('pPlanner').parentElement : document.body;
  host.appendChild(panel);
  const $q = id => document.getElementById(id);
  const cmpUi = Object.assign({ cat: 'All', q: '', min: 1, both: true, sort: 'buyW' }, store.get('aion_qlcmp_ui', {}));
  const saveCmp = () => store.set('aion_qlcmp_ui', cmpUi);
  const pct = n => (n >= 0 ? '+' : '−') + fmt(Math.round(Math.abs(n) * 10) / 10) + '%';
  function meta() { try { const c = JSON.parse(localStorage.getItem(QL_ITEMS_KEY)); const m = new Map(); for (const [, n, a, b] of (c && c.items) || []) if (!m.has(n)) m.set(n, { main: a, sub: b }); return m; } catch { return new Map(); } }
  function renderCmp() {
    const reg = lastReg, wkey = /^113/.test(reg) ? 'W63' : 'W73', cs = state.caches[reg] || {}, cw = state.caches[wkey] || {}, ui = state.ui;
    const sf = +(ui.feeBackup ? ui.feeBackup.fee : ui.fee) || 0, sr = +(ui.feeBackup ? ui.feeBackup.reg : ui.reg) || 0, keepS = 1 - (sf + sr) / 100, keepW = 1 - (TAX + sr) / 100;
    const srv = (DATA.servers.find(s => String(s.id) === reg) || {}).name || reg, mt = meta();
    $q('qcInfo').textContent = `Comparing ${srv} with the ${WM[wkey]} World Market. Buying: the listed price, no extra fee. Selling: you keep ${fmt(Math.round(keepS * 1000) / 10)}% on the server (${sf}% sale + ${sr}% registration) and ${fmt(Math.round(keepW * 1000) / 10)}% on the World Market (${TAX}% sale + ${sr}% registration). Both sides come from Questlog and are fetched together when you click any Fetch button.`;
    const cats = ['All', ...new Set([...mt.values()].map(v => v.main).filter(Boolean))].sort((a, b) => a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b));
    $q('qcCat').innerHTML = cats.map(c => `<option>${esc(c)}</option>`).join(''); if (!cats.includes(cmpUi.cat)) cmpUi.cat = 'All';
    $q('qcCat').value = cmpUi.cat; $q('qcSearch').value = cmpUi.q; $q('qcMin').value = cmpUi.min; $q('qcBoth').checked = cmpUi.both; $q('qcSort').value = cmpUi.sort;
    const names = new Set([...Object.keys(cs), ...Object.keys(cw)]), rows = [], s = cmpUi.q.trim().toLowerCase();
    for (const n of names) {
      const a = cs[n] || {}, b = cw[n] || {}, sp = valid(a.price) ? +a.price : null, wp = valid(b.price) ? +b.price : null;
      if (cmpUi.both && (sp == null || wp == null)) continue; if (sp == null && wp == null) continue;
      const m = mt.get(n) || { main: '', sub: '' };
      if (cmpUi.cat !== 'All' && m.main !== cmpUi.cat) continue; if (s && !n.toLowerCase().includes(s)) continue;
      if ((a.listings || 0) < cmpUi.min && sp != null || (b.listings || 0) < cmpUi.min && wp != null) continue;
      const r = { n, sp, wp, sl: a.listings, wl: b.listings, m };
      if (sp != null && wp != null) { r.buy = (wp - sp) / sp * 100; const ns = sp * keepS, nw = wp * keepW; r.ns = ns; r.nw = nw; r.sell = (nw - ns) / ns * 100; }
      rows.push(r);
    }
    const key = { buyW: r => r.buy ?? 1e9, buyS: r => -(r.buy ?? -1e9), sellW: r => -(r.sell ?? -1e9), sellS: r => r.sell ?? 1e9 }[cmpUi.sort];
    rows.sort(cmpUi.sort === 'name' ? (x, y) => x.n.localeCompare(y.n) : (x, y) => key(x) - key(y) || x.n.localeCompare(y.n));
    const wc = Object.keys(cw).length;
    $q('qcNote').innerHTML = (wc ? '' : '<span class="warn">No World Market prices cached yet. Pick a regular server and click any Fetch button.</span> ') + (window.__qlWorldErr ? `<span class="warn">World Market fetch failed: ${esc(window.__qlWorldErr)}</span> ` : '') + `${fmt(rows.length)} items` + (rows.length > 300 ? ' (showing the first 300)' : '') + '.';
    let h = `<table><tr><th class="l">Item</th><th>${esc(srv)} price</th><th>World price</th><th>Buy: World vs server</th><th>Sell: net on server</th><th>Sell: net on World</th><th>Better to sell on</th></tr>`;
    for (const r of rows.slice(0, 300)) {
      const both = r.buy != null, buyTxt = !both ? '—' : Math.abs(r.buy) < 0.05 ? '<span class="tie">same</span>' : `<span class="win">${r.buy < 0 ? 'World' : 'Server'} ${pct(-Math.abs(r.buy))}</span><small>${r.buy < 0 ? 'cheaper on the World Market' : 'cheaper on the server'}</small>`;
      const sellTxt = !both ? '—' : Math.abs(r.sell) < 0.05 ? '<span class="tie">same</span>' : `<span class="win">${r.sell > 0 ? 'World' : 'Server'} ${pct(Math.abs(r.sell))}</span>`;
      h += `<tr><td class="l">${esc(r.n)}${r.m.sub ? `<small>${esc(r.m.main)} · ${esc(r.m.sub)}</small>` : ''}</td><td>${r.sp == null ? '—' : fmt(r.sp)}<small>${r.sl ?? 0} listings</small></td><td>${r.wp == null ? '—' : fmt(r.wp)}<small>${r.wl ?? 0} listings</small></td><td>${buyTxt}</td><td>${both ? fmt(Math.round(r.ns)) : '—'}</td><td>${both ? fmt(Math.round(r.nw)) : '—'}</td><td>${sellTxt}</td></tr>`;
    }
    $q('qcTable').innerHTML = h + '</table>';
  }
  const bind = (id, key, conv, ev) => $q(id).addEventListener(ev || 'input', e => { cmpUi[key] = conv(e.target); saveCmp(); const el = $q(id), st = el.selectionStart; renderCmp(); const e2 = $q(id); if (key === 'q') { e2.focus(); try { e2.setSelectionRange(st, st); } catch { } } });
  bind('qcCat', 'cat', t => t.value, 'change'); bind('qcSearch', 'q', t => t.value); bind('qcMin', 'min', t => Math.max(0, +t.value || 0));
  bind('qcBoth', 'both', t => t.checked, 'change'); bind('qcSort', 'sort', t => t.value, 'change');

  const bar = (document.getElementById('tabH') || document.getElementById('tabP') || {}).parentElement;
  const btn = document.createElement('button'); btn.id = 'tabQ'; btn.className = 'tab'; btn.textContent = 'Server vs World Market';
  if (bar) { const dv = document.createElement('span'); dv.className = 'tab-divider'; dv.setAttribute('aria-hidden', 'true'); bar.appendChild(dv); bar.appendChild(btn); }
  btn.onclick = () => showTab('Q');
  registerTab({ key: 'Q', panel: 'pQlCmp', button: 'tabQ', onShow: renderCmp });

  if (state.ui.feeBackup && !isW(server)) apply();
})();

