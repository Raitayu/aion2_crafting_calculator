

/*recipes-v2*/
(function () {
  if (window.__recipesV2) return;
  if (typeof state === 'undefined' || typeof cache !== 'function' || !document.getElementById('ctable') || typeof refreshPrices !== 'function') { console.error('Recipe patch NOT applied: base calculator not found'); window.__recipesV2 = 'missing'; return; }
  window.__recipesV2 = 1;
  const PROFS = { blacksmithing: 'Blacksmithing', tailoring: 'Tailoring', jewelcrafting: 'Jewelcrafting', alchemy: 'Alchemy', cooking: 'Cooking' };
  const TAX = 20, own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), NPC = RD.NPC || {};
  const REC = RD.R.map(a => ({ name: a[0], prof: a[1], mast: a[2], gold: a[3], rates: RD.T[a[4]], ins: a[5], prod: a[6], pq: a[7], main: a[8], sub: a[9], cp: a[10], cn: a[11], cq: a[12], crates: a[13] >= 0 ? RD.T[a[13]] : null }));
  const byProd = new Map(), byCombo = new Map(), push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  REC.forEach((x, i) => { push(byProd, x.prod, i); if (x.cn && x.cn !== x.prod) push(byCombo, x.cn, i); });
  const allNames = (() => { const s = new Set(); for (const x of REC) { s.add(x.prod); if (x.cn) s.add(x.cn); for (const [n] of x.ins) s.add(n); } for (const k in RD.CV) { s.add(k); for (const c of RD.CV[k]) for (const [n] of c[0]) s.add(n); } return [...s]; })();
  const U = () => { const u = state.ui.qr || (state.ui.qr = {}); u.tier = u.tier || 'Artisan'; u.lv = u.lv || {}; for (const p in PROFS) if (!(u.lv[p] >= 0)) u.lv[p] = 100; return u; };
  const rate = (a, d) => a[Math.max(0, Math.min(d, a.length - 1))];
  const isW = s => /^W\d+$/.test(String(s));
  const baseName = n => n.replace(/ \(Bound\)$/, '');

  function unitPrice(name) {
    if (own(state.vendor, name) && valid(state.vendor[name])) return { p: +state.vendor[name], src: 'Vendor (your price)' };
    let best = null;
    const e = cache()[name]; if (e && valid(e.price)) best = { p: +e.price, src: e.src || 'Market' };
    if (own(NPC, name) && (!best || NPC[name] < best.p)) best = { p: NPC[name], src: 'Vendor' };
    if (best) return best;
    const b = baseName(name);
    if (typeof VENDOR_DEFAULT !== 'undefined' && own(VENDOR_DEFAULT, b)) return { p: typeof vendorPrice === 'function' ? vendorPrice(b) : VENDOR_DEFAULT[b], src: 'Vendor' };
    if (b !== name) { const e2 = cache()[b]; if (e2 && valid(e2.price)) return { p: +e2.price, src: (e2.src || 'Market') + ' (unbound version)' }; }
    return null;
  }
  const scaleInto = (dst, src, f) => { for (const [k, v] of src.mats) { const d = dst.mats.get(k) || { q: 0, cost: 0, src: v.src, miss: v.miss }; d.q += v.q * f; d.cost += v.cost * f; if (!d.src) d.src = v.src; d.miss = d.miss && v.miss; dst.mats.set(k, d); }
    for (const [k, v] of src.crafts) { const d = dst.crafts.get(k) || { ...v, n: 0 }; d.n += v.n * f; dst.crafts.set(k, d); } for (const m of src.unk) dst.unk.add(m); for (const m of src.locks) dst.locks.add(m); };
  const blank = () => ({ cost: 0, mats: new Map(), crafts: new Map(), unk: new Set(), locks: new Set(), via: '' });

  function engine(mode) {
    const memo = new Map(), memoC = new Map(), stack = new Set(), lv = U().lv;
    function buyNode(name, pr) { const n = blank(); n.cost = pr.p; n.via = 'buy'; n.src = pr.src; n.mats.set(name, { q: 1, cost: pr.p, src: pr.src, miss: false }); return n; }
    function routeNode(i, kind) {
      const x = REC[i], d = (lv[x.prof] ?? 0) - x.mast, n = blank();
      if (d < 0) { n.locks.add(`${PROFS[x.prof] || x.prof} ${x.mast}`); n.cost = null; return n; }
      const s = rate(x.rates, d), sc = rate(x.crates || x.rates, d);
      let y;
      if (kind === 'combo') y = s * x.cp * sc * (x.cq || 1);
      else y = s * ((1 - x.cp) * x.pq + (x.cn === x.prod ? x.cp * sc * x.cq : 0));
      if (!(y > 0)) { n.cost = null; return n; }
      const att = blank(); att.cost = x.gold || 0;
      if (x.gold) att.mats.set('Crafting fee (Kina)', { q: x.gold, cost: x.gold, src: '', miss: false });
      for (const [nm, q] of x.ins) { const c = node(nm); scaleInto(att, c, q); if (c.cost == null) att.unk.add(nm); else att.cost += q * c.cost; }
      const out = blank(); scaleInto(out, att, 1 / y); out.cost = att.cost / y; out.via = 'craft';
      out.crafts.set(x.name + '|' + kind, { name: x.name, kind, prof: x.prof, mast: x.mast, n: 1 / y, s, sc, cp: x.cp });
      return out;
    }
    function better(a, b) { if (!b) return a; if (!a) return b; const ua = a.unk.size, ub = b.unk.size; if (ua !== ub) return ua < ub ? a : b; if (a.cost == null) return b; if (b.cost == null) return a; return a.cost <= b.cost ? a : b; }
    function craftNode(name) {
      if (memoC.has(name)) return memoC.get(name);
      if (stack.has('c|' + name)) return null; stack.add('c|' + name);
      let best = null;
      for (const i of byCombo.get(name) || []) best = better(best, routeNode(i, 'combo'));
      for (const i of byProd.get(name) || []) best = better(best, routeNode(i, 'normal'));
      if (!(byCombo.has(name) && mode === 'market') || !best) for (const c of RD.CV[name] || []) {
        const [ins, prof, mast, rt, pq] = c; if ((lv[prof] ?? 0) < mast) { const lk = blank(); lk.locks.add(`${PROFS[prof] || prof} ${mast}`); lk.cost = null; best = better(best, lk); continue; }
        const att = blank(); for (const [nm, q] of ins) { const cc = node(nm); scaleInto(att, cc, q); if (cc.cost == null) att.unk.add(nm); else att.cost += q * cc.cost; }
        const f = 1 / (rt * pq), out = blank(); scaleInto(out, att, f); out.cost = att.cost * f; out.via = 'convert';
        out.crafts.set(name + '|convert', { name: 'Convert ' + ins.map(a => a[0]).join(' + ') + ' \u2192 ' + name, kind: 'convert', prof, mast, n: f, s: rt, sc: 0, cp: 0 });
        best = better(best, out);
      }
      stack.delete('c|' + name);
      memoC.set(name, best); return best;
    }
    function node(name) {
      if (memo.has(name)) return memo.get(name);
      const pr = unitPrice(name), chain = byCombo.has(name); let best = null;
      if (pr && !(mode === 'market' && chain)) best = buyNode(name, pr);
      if (!pr || mode === 'best' || chain) { const c = craftNode(name); if (c && c.cost != null && (!best || c.cost < best.cost - 1e-9)) best = c; else if (!best && c) best = c; }
      if (!best) { best = blank(); best.cost = null; best.unk.add(name); best.mats.set(name, { q: 1, cost: 0, src: '', miss: true }); }
      memo.set(name, best); return best;
    }
    return { node, craftNode };
  }

  const TIERS = { Basic: 'Splendent (basic)', Expert: "Expert's Splendent", Artisan: "Artisan's Splendent", Dragon: 'Dragon Lord Splendent' };
  const tierOf = n => /^Expert's Splendent/.test(n) ? 'Expert' : /^Artisan's Splendent/.test(n) ? 'Artisan' : /Dragon/.test(n) ? 'Dragon' : 'Basic';
  const catOf = main => main === 'weapon' ? 'Weapon' : main === 'armor' ? 'Armor' : main === 'accessory' ? 'Accessory' : 'Other';
  const fx = n => fmt(Math.round(n)), f1 = n => fmt(Math.round(n * 10) / 10);
  const tag = (s, gm) => s ? `<small class="${gm ? 'gm' : ''}">${esc(s)}</small>` : '';

  function sides(name) {
    const reg = !isW(server), sc = state.caches[server] || {}, w = /^113/.test(String(server)) ? 'W63' : /^123/.test(String(server)) ? 'W73' : null, wc = reg && w && state.ui.useWorld !== false ? state.caches[w] : null;
    const a = sc[name], b = wc && wc[name];
    return { sp: a && valid(a.price) ? +a.price : null, wp: b && valid(b.price) ? +b.price : null, listings: a ? a.listings : null };
  }
  function matsTable(n) {
    const rows = [...n.mats].sort((a, b) => b[1].cost - a[1].cost), crafts = [...n.crafts.values()].sort((a, b) => a.mast - b.mast || a.name.localeCompare(b.name));
    return `<details><summary>What you need</summary><table><tr><th>Material</th><th>Expected qty</th><th>Unit price</th><th>Cost</th></tr>` +
      rows.map(([k, v]) => `<tr><td>${esc(k)}${v.miss ? ' <span class="warn">\u26a0 no price</span>' : ''}</td><td>${f1(v.q)}</td><td>${v.q && !v.miss ? fx(v.cost / v.q) : '\u2013'}${tag(v.src, /Global/.test(v.src || ''))}</td><td>${v.miss ? '\u2013' : fx(v.cost)}</td></tr>`).join('') +
      `</table><p class="muted">Crafts (expected attempts, including failures): ` + crafts.map(c => `${esc(c.name)} ${f1(c.n)}\u00d7${c.kind === 'combo' ? ' (Splendent, ' + Math.round(c.cp * 100) + '% combo)' : c.kind === 'convert' ? '' : ' (' + (PROFS[c.prof] || c.prof) + ' ' + c.mast + ', ' + Math.round(c.s * 1000) / 10 + '% success)'}`).join(' \u00b7 ') + `</p></details>`;
  }
  function renderLocal() {
    const u = U(), cat = $('ccat').value, mode = $('csort').value, eb = engine('best'), em = engine('market');
    const ui = state.ui, sf = Math.max(0, +ui.fee || 0), sr = Math.max(0, +ui.reg || 0), keepS = 1 - (sf + sr) / 100, keepW = 1 - (TAX + sr) / 100;
    const names = [...byCombo.keys()].filter(n => u.tier === 'All' || tierOf(n) === u.tier);
    const all = names.map(name => {
      const nb = eb.craftNode(name), nm = em.craftNode(name), cost = nb && nb.cost != null ? nb.cost : null, cm = nm && nm.cost != null ? nm.cost : null, sd = sides(name);
      const x = REC[byCombo.get(name)[0]], category = catOf(x.main);
      let mp = null, src = null; if (sd.sp != null && (sd.wp == null || sd.sp <= sd.wp)) { mp = sd.sp; src = 'Server'; } else if (sd.wp != null) { mp = sd.wp; src = 'Global Market'; }
      const ns = sd.sp != null ? sd.sp * keepS : null, nw = sd.wp != null ? sd.wp * keepW : null; let net = null, sell = null;
      if (ns != null && (nw == null || ns >= nw)) { net = ns; sell = 'Server'; } else if (nw != null) { net = nw; sell = 'Global Market'; }
      const diff = cost != null && mp != null ? mp - cost : null;
      return { name, nb, cost, cm, mp, src, sell, category, diff, margin: diff != null && cost > 0 ? diff / cost * 100 : null, profit: cost != null && net != null ? net - cost : null, listings: sd.listings };
    });
    const groups = [['Weapon', 'Weapons'], ['Armor', 'Armors'], ['Accessory', 'Jewelry'], ['Other', 'Other']];
    const by = key => (a, b) => (b[key] ?? -Infinity) - (a[key] ?? -Infinity), sorter = mode === 'saving' ? by('diff') : mode === 'margin' ? by('margin') : mode === 'profit' ? by('profit') : (a, b) => a.name.localeCompare(b.name);
    const shown = [], missing = new Map(); let html = '<table><tr><th>Item</th><th>Craft cost (expected)</th><th>If materials bought at market</th><th>Cheapest to buy</th><th>Cheaper</th><th>Margin</th><th>Difference</th><th>Profit after fees</th><th>Expected crafts per tier</th><th>Listings</th></tr>';
    for (const [key, label] of groups) {
      if (cat !== 'All' && cat !== key) continue;
      const rows = all.filter(r => r.category === key).sort(sorter); if (!rows.length) continue; shown.push(...rows);
      html += `<tr><td class="grp" colspan="10">${esc(label)} (${rows.length})</td></tr>` + rows.map(r => {
        const n = r.nb, v = r.diff == null ? (r.mp == null ? 'No listings' : '\u2013') : r.diff > 0.5 ? '<span class="ok">Craft</span>' : r.diff < -0.5 ? '<span class="warn">Buy</span>' : 'Even';
        const mg = r.margin == null ? '\u2013' : `<span class="${r.diff > 0.5 ? 'ok' : r.diff < -0.5 ? 'warn' : ''}">${f1(r.margin)}%</span>`, d = r.diff == null ? '\u2013' : (r.diff > 0.5 ? 'Craft saves ' : r.diff < -0.5 ? 'Buy saves ' : '') + fx(Math.abs(r.diff));
        const pf = r.profit == null ? '\u2013' : `<span class="${r.profit > 0.5 ? 'ok' : r.profit < -0.5 ? 'bad' : ''}">${r.profit > 0.5 ? '+' : ''}${fx(r.profit)}</span>${tag(r.sell && 'Sell on ' + r.sell)}`;
        let att = '\u2013', warn = '';
        if (n) { att = [...n.crafts.values()].filter(c => c.kind === 'combo').sort((a, b) => a.mast - b.mast).map(c => f1(c.n)).join(' / ') || '\u2013'; for (const m of n.unk) missing.set(m, (missing.get(m) || 0) + 1); if (n.unk.size) warn = ` <span class="warn">\u26a0 ${n.unk.size} input(s) without a price</span>`; if (n.locks.size) warn += ` <span class="warn">\u26a0 needs ${[...n.locks].join(', ')}</span>`; }
        return `<tr><td>${esc(r.name)}${warn}${n ? matsTable(n) : ''}</td><td>${r.cost == null ? '\u2013' : fx(r.cost)}</td><td>${r.cm == null ? '\u2013' : fx(r.cm)}</td><td>${r.mp == null ? '\u2013' : fx(r.mp)}${tag(r.src, r.src === 'Global Market')}</td><td>${v}</td><td>${mg}</td><td>${d}</td><td>${pf}</td><td>${att}</td><td>${r.listings ?? '\u2013'}</td></tr>`;
      }).join('');
    }
    const nc = shown.filter(r => r.diff != null && r.diff > 0.5).length, nb = shown.filter(r => r.diff != null && r.diff < -0.5).length, nn = shown.filter(r => r.diff == null).length, np = shown.filter(r => r.profit != null && r.profit > 0.5).length;
    $('csummary').innerHTML = `<p><b>${shown.length}</b> items \u00b7 crafting is cheaper for <span class="ok"><b>${nc}</b></span> \u00b7 buying is cheaper for <span class="warn"><b>${nb}</b></span> \u00b7 profitable to craft and sell after fees for <span class="ok"><b>${np}</b></span> \u00b7 no cost or no market listing for <b>${nn}</b></p>`;
    $('cmodel').innerHTML = `Computed from the game's recipe data. Prices: ${isW(server) ? 'this World Market' : state.ui.useWorld === false ? 'your server' : 'the cheaper of your server and the Global Market'}; vendor items use the NPC price. Each craft can fail and lose its materials; a Splendent result needs the ${'25'}% combo roll plus its own success roll, and every tier consumes the previous Splendent item. Failed attempts and normal (non-Splendent) results are not credited back.`;
    $('ctable').innerHTML = html + '</table>';
    const vb = $('qrVend'), list = [...missing.keys()].sort();
    vb.innerHTML = list.length ? `<summary>${list.length} material(s) without a price: enter one</summary><table>` + list.map((k, i) => `<tr><td>${esc(k)}</td><td><input class="price" type="number" min="0" data-qv="${i}" value="${valid(state.vendor[k]) ? state.vendor[k] : ''}"></td></tr>`).join('') + '</table>' : '<summary>All materials have a price</summary>';
    vb.querySelectorAll('[data-qv]').forEach(e => e.onchange = () => { const k = list[+e.dataset.qv]; if (e.value === '' || !valid(e.value)) delete state.vendor[k]; else state.vendor[k] = Math.max(0, +e.value); save(); renderLocal(); });
    renderLookup();
  }
  function renderLookup() {
    const name = ($('qrLook').value || '').trim(), out = $('qrLookOut'); if (!name) { out.innerHTML = ''; return; }
    if (!byProd.has(name) && !byCombo.has(name) && !RD.CV[name]) { out.innerHTML = '<p class="muted">No recipe for that name.</p>'; return; }
    const c = engine('best').craftNode(name), pr = unitPrice(name);
    out.innerHTML = c ? `<p>Craft cost (expected, per item): <b>${c.cost == null ? '\u2013' : fx(c.cost)}</b> \u00b7 buy: <b>${pr ? fx(pr.p) : '\u2013'}</b>${pr ? ' (' + esc(pr.src) + ')' : ''}${c.unk.size ? ' <span class="warn">\u26a0 some inputs have no price</span>' : ''}${c.locks.size ? ' <span class="warn">\u26a0 needs ' + esc([...c.locks].join(', ')) + '</span>' : ''}</p>${matsTable(c)}` : '<p class="muted">Cannot be crafted with your mastery levels.</p>';
  }

  function install() {
    const panel = document.getElementById('pCraft'), intro = panel.querySelector('p.muted'), cst = panel.querySelector('#cstatus');
    if (intro) intro.innerHTML = 'Expected cost of crafting each Splendent item from scratch, worked out from the game\u2019s recipe data (materials, mastery success rates, the 25% combo roll) and priced from the market and vendors. Open \u201cWhat you need\u201d under an item to see the materials and crafts. \u201cFetch crafting costs\u201d refreshes the market prices.';
    const foot = [...panel.querySelectorAll('p.muted')].pop(); if (foot && foot !== intro) foot.innerHTML = '\u201cMargin\u201d is the cheapest buy price minus the craft cost, as a percentage of the craft cost: positive means crafting is cheaper. \u201cProfit after fees\u201d assumes you craft the item and sell it on whichever side nets more after fees.';
    const box = document.createElement('div'); box.id = 'qrBox';
    box.innerHTML = '<label>Items <select id="qrTier">' + Object.entries(TIERS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('') + '<option value="All">All Splendent items</option></select></label>' +
      '<div>Your crafting mastery: ' + Object.entries(PROFS).map(([k, v]) => `<label>${v} <input type="number" min="0" max="200" step="1" data-qlv="${k}" style="width:60px"></label>`).join('') + '</div>' +
      '<details id="qrVend"></details>' +
      '<div><label>Recipe lookup <input id="qrLook" list="qrNames" placeholder="any craftable item" style="width:260px"></label><datalist id="qrNames">' + [...new Set([...byProd.keys(), ...byCombo.keys()])].sort().map(n => `<option value="${esc(n)}">`).join('') + '</datalist><div id="qrLookOut"></div></div>';
    cst.parentNode.insertBefore(box, cst);
    const cs = document.createElement('style'); cs.textContent = '#qrBox label{margin-right:10px}#qrBox{margin:6px 0}#ctable details table{margin:6px 0;font-size:12px}#ctable details summary{cursor:pointer;color:#8fb7ff;font-size:12px}#qrLookOut table{font-size:12px}#ctable small{display:block;color:#aab6c9;font-size:11px}#ctable small.gm{color:#e8c577}'; document.head.appendChild(cs);
    const u = U(); $('qrTier').value = u.tier;
    box.querySelectorAll('[data-qlv]').forEach(e => { e.value = u.lv[e.dataset.qlv]; e.onchange = () => { u.lv[e.dataset.qlv] = Math.max(0, +e.value || 0); save(); window.renderCrafts(); }; });
    $('qrTier').onchange = () => { U().tier = $('qrTier').value; save(); window.renderCrafts(); };
    $('qrLook').oninput = renderLookup; $('qrLook').onchange = renderLookup;
    window.renderCrafts = function () { try { return renderLocal(); } catch (e) { console.error(e); $('ctable').innerHTML = '<p class="bad">Recipe calculation failed: ' + esc(e.message) + '</p>'; } };
    $('cfetch').onclick = async function () {
      $('cfetch').disabled = true; cst.textContent = 'Fetching prices\u2026';
      try { await refreshPrices(allNames, m => { cst.textContent = m; }); } finally { $('cfetch').disabled = false; window.renderCrafts(); }
    };
    window.renderCrafts();
  }
  setTimeout(install, 0);
  window.__recipes = { engine, REC, byProd, byCombo, allNames, unitPrice };
})();

