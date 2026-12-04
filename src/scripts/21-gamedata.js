

/*gamedata-v1*/
(function () {
  if (window.__gamedataV1) return;
  if (typeof state === 'undefined' || typeof cache !== 'function' || typeof COOK === 'undefined') { console.error('Game data patch NOT applied: base calculator not found'); window.__gamedataV1 = 'missing'; return; }
  window.__gamedataV1 = 1;
  const PROFS = ['blacksmithing', 'tailoring', 'jewelcrafting', 'alchemy', 'cooking'], PNAME = { blacksmithing: 'Blacksmithing', tailoring: 'Tailoring', jewelcrafting: 'Jewelcrafting', alchemy: 'Alchemy', cooking: 'Cooking' };
  const isW = s => /^W\d+$/.test(String(s)), TAX = 20;
  const lvs = () => { const q = state.ui.qr || (state.ui.qr = {}); q.lv = q.lv || {}; for (const p of PROFS) if (!(q.lv[p] >= 0)) q.lv[p] = 100; return q.lv; };
  const rate = (a, d) => a[Math.max(0, Math.min(d, a.length - 1))];
  const failOn = () => state.ui.pfail !== false;

  // 1. Upgrades: exact per-item enhance, amplify, stats and item level
  const UPG = GD.UPG;
  window.__upgData = function (eq) {
    if (!eq) return null;
    const r = UPG.D[String(eq.id)]; if (!r) return null;
    return { il: r[0], enh: UPG.E[r[1]], amp: UPG.A[r[2]], atk: UPG.K[r[3]] };
  };
  // 2. Fodder: every tradable Unique weapon, armor piece and accessory
  if (typeof FODDER_KEYS !== 'undefined') for (const [id, c] of GD.FOD) if (!FODDER_KEYS.has(id)) FODDER_KEYS.set(id, c);

  // 3. Planner: stage data from the recipes, failed crafts
  const STG = GD.STG, RT = GD.RT, low = new Set();
  const mastInfo = name => { const m = STG[name]; if (!m) return null; const lv = lvs()[m[0]] ?? 100, d = lv - m[1]; if (d < 0) low.add(`${PNAME[m[0]] || m[0]} ${m[1]} (${name})`); return { m, d: Math.max(0, d) }; };
  window.__stageMult = r => { if (!failOn()) return 1; const i = mastInfo(r.name); if (!i || i.m[2] < 0) return 1; return 1 / rate(RT[i.m[2]], i.d); };
  window.__stageSc = r => { if (!failOn() || !r.combo) return 1; const i = mastInfo(r.name); if (!i || i.m[3] < 0) return 1; return rate(RT[i.m[3]], i.d); };
  if (!state.pack && typeof pack !== 'undefined') {
    let fixed = 0;
    for (const fam of Object.values(pack.families)) for (const s of fam.stages) {
      const m = STG[s.name]; if (!m) continue;
      const a = JSON.stringify([...s.inputs].map(x => [x[0], +x[1]]).sort()), b = JSON.stringify([...m[5]].map(x => [x[0], +x[1]]).sort());
      if (a !== b) { s.inputs = m[5].map(x => [x[0], x[1]]); fixed++; }
    }
    window.__stagesFixed = fixed;
  }
    if (typeof window.doRender === 'function') {
    const od = window.doRender;
    window.doRender = function () { low.clear(); const r = od.apply(this, arguments); const w = document.getElementById('warning'); if (w && low.size) w.textContent += (w.textContent ? ' \u00b7 ' : '') + 'Your mastery is below the requirement for: ' + [...low].slice(0, 3).join(', ') + (low.size > 3 ? ' and ' + (low.size - 3) + ' more' : ''); return r; };
  }
  const model = document.getElementById('model');
  if (model && model.parentElement) {
    const lab = document.createElement('label'); lab.style.marginLeft = '10px';
    lab.innerHTML = '<input type="checkbox" id="pfail"> Include failed crafts <span class="muted">(your mastery: ' + ['blacksmithing', 'tailoring', 'jewelcrafting'].map(p => PNAME[p] + ' <input type="number" min="0" max="200" data-plv="' + p + '" style="width:55px">').join(' ') + ')</span>';
    model.parentElement.insertBefore(lab, model.nextSibling);
    const cb = lab.querySelector('#pfail'); cb.checked = failOn(); cb.onchange = () => { state.ui.pfail = cb.checked; save(); render(); };
    lab.querySelectorAll('[data-plv]').forEach(e => { e.value = lvs()[e.dataset.plv]; e.onchange = () => { lvs()[e.dataset.plv] = Math.max(0, +e.value || 0); save(); render(); }; });
  }

  // 4. Cooking: recipe data, faction dishes, failed crafts, NPC prices
  const NPC = GD.NPC; if (typeof KG !== 'undefined') KG.Dragon = "Dragon's food";
  COOK.length = 0;
  for (const d of GD.DISH) COOK.push({ name: d[0], g: d[1], races: d[2], mast: d[3], rt: d[4], cp: d[5], cq: d[6], inputs: d[7] });
  for (const [k, v] of Object.entries(NPC)) { VENDOR_DEFAULT[k] = v; if (state.vendor && k in state.vendor) delete state.vendor[k]; }
  const cpanel = document.getElementById('pCook');
  if (cpanel) {
    for (const h of cpanel.querySelectorAll('h3')) if (/^Vendor ingredients/.test(h.textContent)) { h.hidden = true; if (h.nextElementSibling) h.nextElementSibling.hidden = true; }
    const kv = document.getElementById('kvendor'); if (kv) kv.hidden = true;
    const kr = document.getElementById('kvreset'); if (kr && kr.parentElement) kr.parentElement.hidden = true;
    const intro = cpanel.querySelector('p.muted'); if (intro) intro.innerHTML = 'For every cooking recipe of your faction: the cost of buying all ingredients (market ingredients at their cheapest current listing on your server or the Global Market, vendor ingredients at the NPC price), against what the finished food sells for after fees on whichever side nets more. A failed craft loses its ingredients and a combo gives extra dishes, so profit is per attempt.';
    const kchance = document.getElementById('kchance');
    if (kchance && kchance.parentElement && kchance.parentElement.parentElement) {
      const l2 = document.createElement('label'); l2.innerHTML = '<input type="checkbox" id="kfail"> Include failed crafts, Cooking mastery <input type="number" id="klv" min="0" max="200" style="width:60px">';
      kchance.parentElement.parentElement.insertBefore(l2, kchance.parentElement.nextSibling);
      const c2 = l2.querySelector('#kfail'), n2 = l2.querySelector('#klv'); c2.checked = failOn(); n2.value = lvs().cooking;
      c2.onchange = () => { state.ui.pfail = c2.checked; save(); render(); window.renderCook(); }; n2.onchange = () => { lvs().cooking = Math.max(0, +n2.value || 0); save(); window.renderCook(); };
    }
  }
  const css = document.createElement('style'); css.textContent = '#ktable small{display:block;color:#aab6c9;font-size:11px}#ktable small.gm{color:#e8c577}'; document.head.appendChild(css);
  const faction = () => { const s = String(server); return /^113|^W63$/.test(s) ? 'light' : /^123|^W73$/.test(s) ? 'dark' : null; };
  function sides(name) {
    const sc = state.caches[server] || {}, w = /^113/.test(String(server)) ? 'W63' : /^123/.test(String(server)) ? 'W73' : null, wc = !isW(server) && w && state.ui.useWorld !== false ? state.caches[w] : null;
    const a = sc[name], b = wc && wc[name];
    return { sp: a && valid(a.price) ? +a.price : null, wp: b && valid(b.price) ? +b.price : null, sl: a ? a.listings : null, wl: b ? b.listings : null };
  }
  const tag = (s, gm) => s ? `<small class="${gm ? 'gm' : ''}">${esc(s)}</small>` : '';
  window.renderCook = function () {
    const ui = state.ui, fS = Math.max(0, +ui.fee || 0), rg = Math.max(0, +ui.reg || 0), keepS = 1 - (fS + rg) / 100, keepW = 1 - (TAX + rg) / 100, c = Math.min(100, Math.max(0, +ui.kchance || 0)) / 100, fac = faction(), cl = lvs().cooking;
    let rows = COOK.filter(r => !fac || r.races.includes(fac)).map(r => {
      let cost = 0; const miss = [], lines = r.inputs.map(([k, n]) => { const u = unitCost(k); if (u == null) miss.push(k); else cost += u * n; const vendor = k in VENDOR_DEFAULT, e = cache()[k]; return { k, n, u, vendor, src: vendor ? 'Vendor' : (e && e.src) || '' }; });
      const d = cl - r.mast, locked = failOn() && d < 0, s = failOn() && r.rt >= 0 ? rate(GD.RT[r.rt], Math.max(0, d)) : 1, yieldN = s * ((1 - c) + c * s * r.cq);
      const sd = sides(r.name), ns = sd.sp != null ? sd.sp * keepS : null, nw = sd.wp != null ? sd.wp * keepW : null;
      let price = null, net = null, sell = null, listings = null;
      if (ns != null && (nw == null || ns >= nw)) { price = sd.sp; net = ns; sell = 'Server'; listings = sd.sl; } else if (nw != null) { price = sd.wp; net = nw; sell = 'Global Market'; listings = sd.wl; }
      const other = sell === 'Server' ? sd.wp : sell === 'Global Market' ? sd.sp : null, ok = !miss.length && net != null && !locked, profit = ok ? yieldN * net - cost : null;
      return { ...r, lines, cost, miss, price, net, sell, other, profit, yieldN, s, locked, roi: ok && cost > 0 ? profit / cost * 100 : null, listings };
    });
    rows = rows.filter(r => (ui.kgroup === 'All' || r.g === ui.kgroup) && (!ui.konly || (r.profit != null && r.profit > 0.5)));
    const by = key => (a, b) => (b[key] ?? -Infinity) - (a[key] ?? -Infinity); rows.sort(ui.ksort === 'roi' ? by('roi') : ui.ksort === 'name' ? (a, b) => a.name.localeCompare(b.name) : by('profit'));
    const good = rows.filter(r => r.profit != null && r.profit > 0.5), cmp = rows.filter(r => r.profit != null), best = rows.filter(r => r.profit != null).sort(by('profit'))[0];
    $('ksummary').innerHTML = `<p><b>${good.length}</b> of <b>${cmp.length}</b> priced recipes make a profit after fees${best ? ` \u00b7 best: <b>${esc(best.name)}</b> (${best.profit > 0 ? '+' : ''}${fmt(Math.round(best.profit))} Kina per attempt, sold on ${best.sell})` : ''}${rows.length > cmp.length ? ` \u00b7 <span class="warn">${rows.length - cmp.length} recipe(s) cannot be priced or crafted yet</span>` : ''}${fac ? '' : ' \u00b7 <span class="muted">all factions shown</span>'}</p>`;
    let html = '<table><tr><th>Recipe</th><th>Ingredient cost per attempt</th><th>Dishes per attempt</th><th>Sells for (best side)</th><th>Net per item</th><th>Profit per attempt</th><th>Return</th><th>Listings</th><th>Verdict</th></tr>';
    html += rows.map(r => {
      const v = r.locked ? `<span class="warn">Needs Cooking ${r.mast}</span>` : r.profit == null ? (r.miss.length ? `<span class="warn">No price: ${esc(r.miss.join(', '))}</span>` : '<span class="warn">Not listed</span>') : r.profit > 0.5 ? '<span class="ok">Profit</span>' : r.profit < -0.5 ? '<span class="bad">Loss</span>' : 'Break-even';
      return `<tr><td><details><summary>${esc(r.name)} <span class="muted">\u00b7 ${KG[r.g]}${failOn() && r.rt >= 0 ? ' \u00b7 ' + Math.round(r.s * 1000) / 10 + '% success' : ''}</span></summary>${r.lines.map(l => `<p class="muted">${esc(l.k)} \u00d7 ${l.n} @ ${l.u == null ? 'no price' : fmt(l.u)}${l.src ? ' (' + esc(l.src) + ')' : ''}${l.u == null ? '' : ' = ' + fmt(l.u * l.n)}</p>`).join('')}</details></td><td>${r.miss.length ? fmt(r.cost) + ' + ?' : fmt(r.cost)}</td><td>${fmt(Math.round(r.yieldN * 100) / 100)}</td><td>${r.price == null ? '\u2013' : fmt(r.price)}${r.sell ? tag((r.sell === 'Global Market' ? 'Sell on Global Market' : 'Sell on Server') + (r.other != null ? ` (${r.sell === 'Server' ? 'Global' : 'server'}: ${fmt(r.other)})` : ''), r.sell === 'Global Market') : ''}</td><td>${r.net == null ? '\u2013' : fmt(Math.round(r.net))}</td><td>${r.profit == null ? '\u2013' : `<span class="${r.profit > 0.5 ? 'ok' : r.profit < -0.5 ? 'bad' : ''}">${r.profit > 0.5 ? '+' : ''}${fmt(Math.round(r.profit))}</span>`}</td><td>${r.roi == null ? '\u2013' : fmt(Math.round(r.roi * 10) / 10) + '%'}</td><td>${r.listings ?? '\u2013'}</td><td>${v}</td></tr>`;
    }).join('');
    $('ktable').innerHTML = html + (rows.length ? '' : '<tr><td colspan="9" class="muted">No recipes match the filters.</td></tr>') + '</table>';
  };
  const sel = document.getElementById('server'); if (sel) sel.addEventListener('change', () => { if (cpanel && !cpanel.hidden) window.renderCook(); });
  if (window.__stagesFixed) try { render(); } catch (e) { }
  if (cpanel && !cpanel.hidden) window.renderCook();
})();

