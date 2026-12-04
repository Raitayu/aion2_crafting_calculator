

/*questlog-v4*/
(function () {
  if (window.__questlogV4) return;
  const sel = document.getElementById('server');
  if (!sel || typeof fetchSnapshot !== 'function' || typeof applySnapshot !== 'function' || typeof catalog === 'undefined' || typeof state === 'undefined' || typeof cache !== 'function') {
    console.error('Questlog patch NOT applied: base calculator not found'); window.__questlogV4 = 'missing'; return;
  }
  window.__questlogV4 = 1;
  const WM = { W63: 'EU Elyos', W73: 'EU Asmodian' }, TAX = 20, ITEMS_KEY = 'ql_items_v2', ITEMS_TTL = 24 * 3600e3;
  const isW = s => /^W\d+$/.test(String(s));
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

  const grp = document.createElement('optgroup');
  grp.label = 'World Market (same faction, 20% sale tax)';
  grp.innerHTML = Object.entries(WM).map(([k, v]) => `<option value="${k}">${v} World Market</option>`).join('');
  sel.insertBefore(grp, sel.firstChild);
  sel.value = String(server);

  const qlId = sid => { const s = String(sid); if (isW(s)) return +s.slice(1); if (/^1[12]3\d\d$/.test(s)) return +s - 10000; return null; };
  const worldFor = sid => /^113\d\d$/.test(String(sid)) ? { key: 'W63', q: 63 } : /^123\d\d$/.test(String(sid)) ? { key: 'W73', q: 73 } : null;

  // ---------- fetching ----------
  async function loadItems(request) {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(ITEMS_KEY)); } catch { }
    if (cached && Array.isArray(cached.items) && Date.now() - cached.at < ITEMS_TTL) return cached.items;
    try {
      const o = await request(new URL('/api/questlog/items', location.href)), rows = o && o.result && o.result.data;
      if (!Array.isArray(rows) || !rows.length) throw Error('Invalid Questlog item list');
      const items = rows.filter(r => r && r.id != null && r.name).map(r => [r.id, r.name, r.mainCategory || '', r.subCategory || '']);
      try { localStorage.setItem(ITEMS_KEY, JSON.stringify({ at: Date.now(), items })); } catch { }
      return items;
    } catch (e) { if (cached && Array.isArray(cached.items)) return cached.items; throw e; }
  }
  async function getListings(request, q) {
    const u = new URL('/api/questlog', location.href); u.search = new URLSearchParams({ serverId: String(q) });
    const o = await request(u), rows = o && o.result && o.result.data;
    if (!Array.isArray(rows)) throw Error('Invalid Questlog response');
    return rows;
  }
  function buildRows(names, rows) {
    const listed = new Map(rows.map(r => [+r.itemId, r])), byName = new Map(), out = [], now = new Date().toISOString();
    for (const [id, name] of names) { if (!byName.has(name)) byName.set(name, []); byName.get(name).push(+id); }
    for (const [name, ids] of byName) {
      const have = catalog.get(name), wantKey = have && have.item_key != null ? +have.item_key : null;
      const id = wantKey != null && ids.includes(wantKey) ? wantKey : (ids.find(i => listed.has(i)) ?? ids[0]);
      if (!have) catalog.set(name, { name, item_key: id });
      const r = listed.get(id);
      out.push(r ? { item_key: id, name, price: r.minPrice, listed: r.listings > 0 && valid(r.minPrice), captured_at: r.updatedAt, listings: r.listings }
                 : { item_key: id, name, price: null, listed: false, captured_at: now, listings: 0 });
    }
    return out;
  }
  const origFS = window.fetchSnapshot;
  window.fetchSnapshot = async function (sid, request, progress) {
    const q = qlId(sid);
    if (q == null) return origFS.apply(this, arguments);
    progress(0);
    const names = await loadItems(request);
    const out = buildRows(names, await getListings(request, q));
    out.__ql = true;
    const w = worldFor(sid);
    if (w) {
      try { out.__world = { sid: w.key, items: buildRows(names, await getListings(request, w.q)) }; }
      catch (e) { out.__worldErr = e.message; }
    }
    return out;
  };
  const origAS = window.applySnapshot;
  window.applySnapshot = function (items, wanted, sid) {
    if (items && items.__ql) wanted = items.map(i => i.name);
    const r = origAS.call(this, items, wanted, sid);
    if (items && items.__world) {
      try { origAS.call(this, items.__world.items, items.__world.items.map(i => i.name), items.__world.sid); window.__qlWorldErr = null; }
      catch (e) { window.__qlWorldErr = e.message; }
    } else if (items && items.__worldErr) window.__qlWorldErr = items.__worldErr;
    return r;
  };

  // ---------- cheapest of server and Global Market for every buying calculation ----------
  if (state.ui.useWorld === undefined) state.ui.useWorld = true;
  let rawMode = false;
  function merge(s, w) {
    const sp = s && valid(s.price) ? +s.price : null, wp = w && valid(w.price) ? +w.price : null;
    if (s && /manual/i.test(String(s.label || ''))) return s;
    if (sp == null && wp == null) return s || w;
    const useS = sp != null && (wp == null || sp <= wp), pick = useS ? s : w, other = useS ? wp : sp;
    return { ...pick, label: `@${useS ? 'SV' : 'GM'}|${other == null ? '' : other}|${pick.label || ''}`, src: useS ? 'Server' : 'Global Market' };
  }
  let sellNames = null;
  const isSellName = k => { if (!sellNames) { sellNames = new Set(); try { if (typeof COOK !== 'undefined') for (const r of COOK) sellNames.add(r.name); } catch { } } return sellNames.has(k); };
  const origCache = window.cache;
  const worldCache = () => { if (rawMode || isW(server) || state.ui.useWorld === false) return null; const w = worldFor(server), wc = w && state.caches[w.key]; return wc && Object.keys(wc).length ? wc : null; };
  window.cache = function () {
    const raw = origCache(), wc = worldCache();
    if (!wc) return raw;
    return new Proxy(raw, { get(t, k, r) {
      if (typeof k !== 'string' || !(own(t, k) || own(wc, k)) || isSellName(k)) return Reflect.get(t, k, r);
      return merge(t[k], wc[k]);
    } });
  };
  // all items, cheapest side, for code that cannot use cache() (e.g. the Upgrades tab's Amplify Stone price)
  window.__qlMerged = function () {
    const raw = origCache(), wc = worldCache();
    if (!wc) return raw;
    const out = {};
    for (const k of new Set([...Object.keys(raw), ...Object.keys(wc)])) out[k] = isSellName(k) ? raw[k] : merge(raw[k], wc[k]);
    return out;
  };
  window.__qlSrc = name => { const e = cache()[name]; return e && e.src || null; };
  const origReadable = window.readable;
  window.readable = function (label) {
    const m = /^@(SV|GM)\|(\d*)\|([\s\S]*)$/.exec(String(label || ''));
    if (!m) return origReadable(label);
    const gm = m[1] === 'GM', note = m[2] === '' ? ' (only listed here)' : ` (${gm ? 'server' : 'Global Market'}: ${fmt(+m[2])})`;
    return (gm ? 'Global Market' : 'Server') + note + '\n' + origReadable(m[3]);
  };
  if (typeof window.renderOwned === 'function') { const o = window.renderOwned; window.renderOwned = function () { rawMode = true; try { return o.apply(this, arguments); } finally { rawMode = false; } }; }
  const css = document.createElement('style');
  css.textContent = '.qsrc{display:block;font-size:11px;color:#aab6c9}.qsrc.gm{color:#e8c577}#pQlCmp td,#pQlCmp th{padding:7px 6px}#pQlCmp td.l,#pQlCmp th.l{text-align:left}#pQlCmp small,#ctable small{display:block;color:#aab6c9;font-size:11px}#pQlCmp .win{color:#8fd694}#pQlCmp .tie{color:#aab6c9}#ctable small.gm{color:#e8c577}';
  document.head.appendChild(css);
  function decorate() {
    const tb = document.querySelector('#shopping table'); if (!tb) return;
    tb.querySelectorAll('tr').forEach(tr => {
      const td = tr.children; if (td.length < 6 || tr.querySelector('th')) return;
      const e = cache()[td[0].textContent.trim()];
      if (e && e.src && td[4].textContent.trim() !== 'Missing' && !td[4].querySelector('.qsrc')) td[4].insertAdjacentHTML('beforeend', `<span class="qsrc ${e.src === 'Global Market' ? 'gm' : 'sv'}">${e.src}</span>`);
    });
  }
  if (typeof window.doRender === 'function') { const od = window.doRender; window.doRender = function () { const r = od.apply(this, arguments); try { decorate(); } catch (e) { console.error(e); } return r; }; }

  // ---------- Splendent Prices: cheapest place to buy the finished item, best place to sell it ----------
  if (typeof window.renderCrafts === 'function' && document.getElementById('ctable')) {
    const origRC = window.renderCrafts;
    window.renderCrafts = function () {
      const wc = worldCache(), rec = state.crafts && state.crafts[server];
      if (!wc || !rec) return origRC.apply(this, arguments);
      const ui = state.ui, sf = Math.max(0, +ui.fee || 0), sr = Math.max(0, +ui.reg || 0), keepS = 1 - (sf + sr) / 100, keepW = 1 - (TAX + sr) / 100;
      const m = rec.data.model || {}, sc = state.caches[server] || {}, el = $('ctable'), cat = $('ccat').value;
      $('cmodel').innerHTML = `Server ${esc(String(rec.data.server_id ?? server))} · model: mastery ${esc(String(m.mastery ?? '?'))}, carry ${esc(String(m.carry_hours ?? '?'))} h, algorithm v${esc(String(m.algorithm_version ?? '?'))} · prices captured ${esc(dt(rec.data.captured_at))} · fetched ${esc(dt(rec.fetchedAt))}<br>The finished item's price below is the cheaper of your server and the Global Market; profit uses whichever side nets more after fees (server ${fmt(Math.round(keepS * 1000) / 10)}%, Global Market ${fmt(Math.round(keepW * 1000) / 10)}%).`;
      const all = rec.data.targets.map(t => {
        const cost = valid(t.cost) ? +t.cost : null, a = sc[t.name], b = wc[t.name];
        const sp = a && valid(a.price) ? +a.price : (valid(t.market_price) ? +t.market_price : null), wp = b && valid(b.price) ? +b.price : null;
        let mp = null, src = null;
        if (sp != null && (wp == null || sp <= wp)) { mp = sp; src = 'Server'; } else if (wp != null) { mp = wp; src = 'Global Market'; }
        const ns = sp != null ? sp * keepS : null, nw = wp != null ? wp * keepW : null;
        let net = null, sell = null; if (ns != null && (nw == null || ns >= nw)) { net = ns; sell = 'Server'; } else if (nw != null) { net = nw; sell = 'Global Market'; }
        const diff = cost != null && mp != null ? mp - cost : null;
        return { t, cost, mp, src, sell, diff, margin: diff != null && cost > 0 ? diff / cost * 100 : null, profit: cost != null && net != null ? net - cost : null };
      });
      const known = new Set(GROUPS.map(g => g[0])), groups = [...GROUPS, ...(all.some(r => !known.has(r.t.category)) ? [['__other', 'Other']] : [])];
      const mode = $('csort').value, by = key => (a, b) => (b[key] ?? -Infinity) - (a[key] ?? -Infinity), sorter = mode === 'saving' ? by('diff') : mode === 'margin' ? by('margin') : mode === 'profit' ? by('profit') : (a, b) => String(a.t.name).localeCompare(String(b.t.name));
      const tag = s => s ? `<small class="${s === 'Global Market' ? 'gm' : ''}">${s}</small>` : '';
      const shown = []; let html = '<table><tr><th>Item</th><th>Craft cost (expected)</th><th>If inputs bought at market</th><th>Cheapest to buy</th><th>Cheaper</th><th>Margin</th><th>Difference</th><th>Profit after fees</th><th>Expected crafts per tier</th><th>Listings</th></tr>';
      for (const [key, label] of groups) {
        if (cat !== 'All' && cat !== key) continue;
        const rows = all.filter(r => key === '__other' ? !known.has(r.t.category) : r.t.category === key).sort(sorter); if (!rows.length) continue;
        shown.push(...rows); html += `<tr><td class="grp" colspan="10">${esc(label)} (${rows.length})</td></tr>` + rows.map(({ t, cost, mp, src, sell, diff, margin, profit }) => {
          const v = diff == null ? (mp == null ? 'No listings' : '–') : diff > 0.5 ? '<span class="ok">Craft</span>' : diff < -0.5 ? '<span class="warn">Buy</span>' : 'Even',
            mg = margin == null ? '–' : `<span class="${diff > 0.5 ? 'ok' : diff < -0.5 ? 'warn' : ''}">${fmt(Math.round(margin * 10) / 10)}%</span>`,
            d = diff == null ? '–' : (diff > 0.5 ? 'Craft saves ' : diff < -0.5 ? 'Buy saves ' : '') + fmt(Math.abs(diff)),
            pf = profit == null ? '–' : `<span class="${profit > 0.5 ? 'ok' : profit < -0.5 ? 'bad' : ''}">${profit > 0.5 ? '+' : ''}${fmt(Math.round(profit))}</span>${tag(sell && 'Sell on ' + sell)}`,
            att = Array.isArray(t.attempts) ? t.attempts.map(x => fmt(+x)).join(' / ') : '–',
            warn = +t.missing > 0 ? ` <span class="warn">⚠ ${+t.missing} input(s) without a price</span>` : '', own_ = state.inv[t.name] ? ` <span class="muted">· you own ${fmt(state.inv[t.name])}</span>` : '';
          return `<tr><td>${esc(t.name ?? '?')}${own_}${warn}</td><td>${cost == null ? '–' : fmt(cost)}</td><td>${valid(t.cost_market) ? fmt(+t.cost_market) : '–'}</td><td>${mp == null ? '–' : fmt(mp)}${tag(src)}</td><td>${v}</td><td>${mg}</td><td>${d}</td><td>${pf}</td><td>${att}</td><td>${t.listings ?? '–'}</td></tr>`;
        }).join('');
      }
      const nc = shown.filter(r => r.diff != null && r.diff > 0.5).length, nb = shown.filter(r => r.diff != null && r.diff < -0.5).length, nn = shown.filter(r => r.diff == null).length, np = shown.filter(r => r.profit != null && r.profit > 0.5).length;
      $('csummary').innerHTML = `<p><b>${shown.length}</b> items · crafting is cheaper for <span class="ok"><b>${nc}</b></span> · buying is cheaper for <span class="warn"><b>${nb}</b></span> · profitable to craft and sell after fees for <span class="ok"><b>${np}</b></span> · no market listing for <b>${nn}</b></p>`;
      el.innerHTML = html + '</table>';
    };
  }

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
  function meta() { try { const c = JSON.parse(localStorage.getItem(ITEMS_KEY)); const m = new Map(); for (const [, n, a, b] of (c && c.items) || []) if (!m.has(n)) m.set(n, { main: a, sub: b }); return m; } catch { return new Map(); } }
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
  function showMine() {
    [...host.children].filter(e => e !== panel && /^p[A-Z]/.test(e.id || '')).forEach(p => p.hidden = true);
    (bar ? bar.querySelectorAll('.tab') : []).forEach(b => b.classList.toggle('on', b === btn));
    panel.hidden = false; renderCmp();
  }
  btn.onclick = showMine;
  if (bar) bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b !== btn) { panel.hidden = true; btn.classList.remove('on'); } });
  const orig = window.showTab;
  if (typeof orig === 'function') window.showTab = function () { panel.hidden = true; btn.classList.remove('on'); return orig.apply(this, arguments); };

  if (state.ui.feeBackup && !isW(server)) apply();
})();

