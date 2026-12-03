

/* upgrades-tab-v3: cheapest upgrade route (enhance / amplify / soulbind rerolls) */
(function () {
  if (window.upgradesTabV3) return;
  const need = {};
  for (const n of ['showTab', 'save', 'dmgSheet', 'dmgModel', 'dmgApply', 'dmgRank', 'refreshPrices', 'soulCostInfo', 'applySnapshot', 'esc'])
    need[n] = typeof window[n] === 'function' ? 'ok' : (function () { try { return typeof eval(n); } catch (e) { return 'undefined'; } })();
  const miss = Object.keys(need).filter(k => need[k] !== 'ok' && need[k] !== 'function');
  if (typeof state === 'undefined' || typeof $ !== 'function' || miss.length) {
    console.error('Upgrades tab NOT applied, missing:', miss.join(', '));
    window.upgradesTabV3 = 'missing: ' + miss.join(', ');
    return;
  }
  window.upgradesTabV3 = 1;

  const ENH_KINA = [12800, 18300, 33300, 51000, 72000, 94000, 119000, 145000, 173000, 202000, 360000, 540000, 860000, 1340000, 1860000];
  const ENH_STONE = [510, 730, 1330, 2040, 2860, 3750, 4730, 5770, 6890, 8070, 9310, 10610, 11960, 13360, 14820];
  const ENH_P = [0.65, 0.5, 0.35, 0.25, 0.2], ENH_B = 0.05;
  const AMP_P = [0.66, 0.5, 0.33, 0.25, 0.2], AMP_B = [0.05, 0.04, 0.03, 0.02, 0.01];
  const AMP_KINA = [600000, 900000, 1400000, 2000000, 3000000], AMP_STONE = [6, 9, 12, 15, 20];
  const W_ATK = [9, 18, 27, 36, 46, 56, 66, 76, 86, 96, 106, 116, 126, 136, 146], W_AMP_ATK = [12, 24, 36, 48, 61], W_AMP_DB = [1, 2, 3, 4, 5];
  const A_ATK = [4, 8, 12, 17, 22, 27, 32, 37, 42, 47, 52, 57, 62, 67, 72], A_AMP_ATK = [6, 12, 18, 24, 30], A_AMP_DB = [0.5, 1, 1.5, 2, 2.5];
  const VALID = [36, 41, 43, 44, 45, 46, 51, 54, 56, 62, 65, 70, 78, 86, 94, 102];
  const FAMILIES = [[/Splendent (Wise|Ebony) Dragon Lord/i, 102], [/Ludra/i, 102], [/(Wise|Ebony) Dragon Lord/i, 94], [/Splendent (White|Dark) Dragon Lord/i, 86],
    [/(White|Dark) Dragon Lord/i, 78], [/Splendent (True|Star) Dragon Lord/i, 70], [/(True|Star) Dragon Lord/i, 62],
    [/Kromede|Nuakum/i, 86], [/Vakron|Urugugu/i, 70], [/Draupnir/i, 54], [/Ascension/i, 51],
    [/Earthly Authority/i, 51], [/Fallen Ancient God/i, 46], [/Spiritforged/i, 45], [/Artisan's Splendent/i, 44], [/Holy Spirit/i, 41], [/^Wisdom/i, 36], [/Rupture/i, 54], [/Kaira/i, 56]];
  const CAT = { MainHand: 'weapon', SubHand: 'weapon', Helmet: 'armor', Shoulder: 'armor', Torso: 'armor', Pants: 'armor', Gloves: 'armor', Boots: 'armor', Cape: 'armor', Necklace: 'acc', Earring1: 'acc', Earring2: 'acc', Ring1: 'acc', Ring2: 'acc', Bracelet1: 'acc', Bracelet2: 'acc' };
  const GRADECAP = { Common: 5, Special: 5, Legend: 10, Unique: 15 };
  const GCOL = { Common: '#f4f6fa', Special: '#5fd678', Legend: '#52a5ff', Unique: '#f8d03e', Heroic: '#ff5f5f', Mythic: '#bb78ff' };

  const ui = () => { const u = (state.ui = state.ui || {}); u.upg = u.upg || { stone: 0, amp: 0, ilvl: {}, cap: {} }; return u.upg; };
  const lvl = L => L <= 15 ? '+' + L : '+15 Amp ' + (L - 15);
  const NF = n => (n == null || !isFinite(n)) ? '-' : Math.round(n).toLocaleString('en-US');
  const SH = n => { if (n == null || !isFinite(n)) return '-'; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : a >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : Math.round(n).toLocaleString('en-US'); };
  const gainF = n => (n == null || !isFinite(n)) ? '-' : (Math.round(n * 1000) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 }) + '%';

  function expAttempts(p0, b) {
    let e = 0, surv = 1, p = p0;
    for (let n = 0; n < 300 && surv > 1e-12; n++) { e += surv; surv *= (1 - Math.min(1, p)); p += b; }
    return e;
  }
  function stepInfo(L, ilvl, gcap) {
    { const d = window.__upgData && window.__upgEq ? window.__upgData(window.__upgEq) : null; const e = d ? (L <= 15 ? d.enh[L - 1] : d.amp[L - 16]) : null;
      if (e) { const att = expAttempts(e[2] >= 10000 ? 1 : e[2] / 1e4, e[2] >= 10000 ? 0 : e[3] / 1e4); return L <= 15 ? { att, kina: att * e[0], enh: att * e[1], amp: 0, type: 'Enhance' } : { att, kina: att * e[0], enh: 0, amp: att * e[1], type: 'Amplify' }; } }
    if (L <= 15) {
      const i = L - 1, risky = gcap >= 15 && L > 10;
      const att = expAttempts(risky ? ENH_P[L - 11] : 1, risky ? ENH_B : 0);
      return { att, kina: att * ENH_KINA[i] * ilvl / 102, enh: att * ENH_STONE[i] * ilvl / 102, amp: 0, type: 'Enhance' };
    }
    const j = L - 16, att = expAttempts(AMP_P[j], AMP_B[j]);
    return { att, kina: att * AMP_KINA[j], enh: 0, amp: att * AMP_STONE[j], type: 'Amplify' };
  }
  function statsAt(cat, L, ilvl) {
    { const d = window.__upgData && window.__upgEq ? window.__upgData(window.__upgEq) : null;
      if (d) { let atk = 0, db = 0; if (L >= 1) atk += d.atk[Math.min(L, 15) - 1] || 0; if (L > 15) { const a = d.amp[L - 16]; if (a) { atk += a[4]; db += a[5] / 100; } } return { atk, db }; } }
    const s = ilvl / 86; let atk = 0, db = 0;
    if (L >= 1) atk += (cat === 'weapon' ? W_ATK : A_ATK)[Math.min(L, 15) - 1] * s;
    if (L > 15) { const a = L - 16; atk += (cat === 'weapon' ? W_AMP_ATK : A_AMP_ATK)[a] * s; db += (cat === 'weapon' ? W_AMP_DB : A_AMP_DB)[a]; }
    return { atk, db };
  }
  const snap = x => VALID.reduce((b, v) => Math.abs(v - x) < Math.abs(b - x) ? v : b, VALID[0]);
  const ampCapFor = (ilvl, grade) => { const d = window.__upgData && window.__upgEq ? window.__upgData(window.__upgEq) : null; return d && grade === 'Unique' ? d.amp.length : ampCapForOld(ilvl, grade); };
  const ampCapForOld = (ilvl, grade) => grade !== 'Unique' ? 0 : ilvl >= 78 ? 5 : ilvl >= 62 ? 3 : ilvl >= 54 ? 1 : 0;

  function detectIlvl(eq) {
    { const dbi = window.__upgData && window.__upgData(eq); if (dbi) return { v: dbi.il, src: 'exact' }; }
    const it = state.char && state.char.items && state.char.items[eq.slotPos];
    const raw = eq.itemLevel != null ? +eq.itemLevel : (it && it.itemLevel != null ? +it.itemLevel : null), enc = eq.enchantLevel || 0;
    if (enc === 0 && raw) return { v: raw, src: 'exact' };
    for (const [re, v] of FAMILIES) if (re.test(eq.name || '')) return { v, src: 'known set' };
    if (raw) return { v: eq.grade === 'Unique' ? snap(raw - 2 * enc) : Math.max(1, Math.round(raw - 1.4 * enc)), src: 'estimated' };
    return { v: 86, src: 'guess' };
  }
  function marketAmpPrice() {
    const c = (window.__qlMerged ? window.__qlMerged() : null) || (state.caches && state.caches[typeof server !== 'undefined' ? server : state.server]) || {};
    let best = null;
    for (const [name, e] of Object.entries(c)) {
      if (!/^Amplify Stone/i.test(name) || /Bound|Fragment/i.test(name)) continue;
      const p = e && e.price;
      if (typeof p === 'number' && p > 0 && (!best || p < best.price)) best = { name: e && e.src ? name + ' (' + e.src + ')' : name, price: p };
    }
    return best;
  }
  function charKey() { const i = state.char && state.char.ids; return i ? String(i.characterId) + ':' + String(i.serverId) : ''; }
  function fodderInfo() {
    let ci = null; try { ci = soulCostInfo(); } catch (e) {}
    const P = ci ? (Array.isArray(ci) ? ci[1] : ci.P) : null, S = ci ? (Array.isArray(ci) ? ci[0] : ci.S) : 0;
    return { P: P != null && isFinite(P) ? +P : null, S: Math.max(0, Math.floor(+S || 0)) };
  }

  // ---- enhancement and Amplify rows
  function compute() {
    const c = state.char, u = ui();
    if (!c || !c.equipment) return null;
    const stoneKina = (window.__qlStonePrice ? window.__qlStonePrice(u) : (+u.stone || 0)) / 10000;
    const mp = marketAmpPrice(), ampPrice = (+u.amp > 0) ? +u.amp : (mp ? mp.price : null);
    const s0 = dmgSheet(), base = dmgModel(s0);
    const fi = fodderInfo();
    const dmg = [], nodmg = [], items = [], skipped = [];
    for (const eq of c.equipment) {
      window.__upgEq = eq;
      const cat = CAT[eq.slotPosName], key = charKey() + '|' + eq.slotPos;
      if (!cat) { skipped.push(eq.name + ' (' + eq.slotPosName + '): needs an Enhance Scroll, not modelled'); continue; }
      const gcap = GRADECAP[eq.grade];
      if (!gcap) { skipped.push(eq.name + ' (' + eq.grade + ' grade): not modelled'); continue; }
      const det = detectIlvl(eq), ilvl = +u.ilvl[key] > 0 ? +u.ilvl[key] : det.v;
      const ampCap = u.cap[key] != null && u.cap[key] !== '' ? +u.cap[key] : ampCapFor(ilvl, eq.grade);
      const cur = eq.enchantLevel || 0, maxL = gcap >= 15 ? 15 + ampCap : gcap;
      items.push({ key, eq, cat, ilvl, src: +u.ilvl[key] > 0 ? 'edited' : det.src, ampCap, cur, maxL, gcap });
      if (cur >= maxL) continue;
      const st0 = statsAt(cat, cur, ilvl);
      let cum = { att: 0, kina: 0, enh: 0, amp: 0 };
      const steps = [];
      for (let L = cur + 1; L <= maxL; L++) {
        const si = stepInfo(L, ilvl, gcap);
        cum = { att: cum.att + si.att, kina: cum.kina + si.kina, enh: cum.enh + si.enh, amp: cum.amp + si.amp };
        let gain = 0;
        if (cat !== 'armor') {
          const st = statsAt(cat, L, ilvl);
          let t = dmgApply(s0, 'Attack', st.atk - st0.atk);
          if (st.db - st0.db) t = dmgApply(t, 'Damage Boost', st.db - st0.db);
          gain = (dmgModel(t) / base - 1) * 100;
        }
        const total = cum.kina + cum.enh * stoneKina + (cum.amp ? (ampPrice == null ? Infinity : cum.amp * ampPrice) : 0);
        steps.push({ L, cum: { ...cum }, gain, total });
      }
      const est = (det.src === 'estimated' || det.src === 'guess') || eq.grade !== 'Unique';
      const mk = (a, b) => {
        const A = a ? a.cum : { att: 0, kina: 0, enh: 0, amp: 0 }, B = b.cum, fromL = a ? a.L : cur;
        const total = b.total - (a ? a.total : 0), gain = b.gain - (a ? a.gain : 0);
        return { kind: 'enh', tag: fromL >= 15 ? 'Amplify' : (b.L > 15 ? 'Enhance + Amplify' : 'Enhance'), name: eq.name, slot: eq.slotPosName, action: lvl(fromL) + ' → ' + lvl(b.L), att: B.att - A.att, kina: B.kina - A.kina, enh: B.enh - A.enh, amp: B.amp - A.amp, total, gain, ratio: gain > 1e-9 && isFinite(total) ? total / gain : null, est, grade: eq.grade, ilvl };
      };
      if (cat !== 'armor') {
        const blocks = [];
        let prev = null;
        for (const s of steps) {
          blocks.push({ from: prev, to: s });
          prev = s;
          while (blocks.length >= 2) {
            const b2 = blocks[blocks.length - 1], b1 = blocks[blocks.length - 2];
            const r1 = (b1.to.total - (b1.from ? b1.from.total : 0)) / Math.max(1e-12, b1.to.gain - (b1.from ? b1.from.gain : 0));
            const r2 = (b2.to.total - b2.from.total) / Math.max(1e-12, b2.to.gain - b2.from.gain);
            if (r2 < r1) { blocks.splice(blocks.length - 2, 2, { from: b1.from, to: b2.to }); } else break;
          }
        }
        for (const bl of blocks) dmg.push(mk(bl.from, bl.to));
      } else if (steps.length) {
        nodmg.push(mk(null, steps[0]));
      }
    }
    return { dmg, nodmg, items, skipped, ampPrice, ampName: mp ? mp.name : null, fodder: fi.P, syncStones: fi.S, stoneKina };
  }

  // ---- soulbind rows: expected cost of landing the best damage line, using the same simulation as the Soulbind Odds tab
  let rerollCache = { sig: '', res: null };
  async function computeRerolls(onProgress) {
    const fi = fodderInfo();
    if (!window.__v12Apply && !(window.__v12LastRank && window.__v12LastRank.length)) {
    return { rows: [], note: 'Soulbind rows need your build first: open the Character tab, run "Apply and calculate" in the Skills build section, then click Recalculate here.', fi };}
    let rk;
    try { rk = dmgRank(); } catch (e) { return { rows: [], note: 'Reroll ranking unavailable: ' + e.message, fi }; }
    if (!Array.isArray(rk)) return { rows: [], note: 'The reroll ranking is still being prepared. Reopen this tab in a moment.', fi, retry: true };
    const sig = JSON.stringify([charKey(), fi.P, fi.S, rk.map(r => [r.item, r.slot, (r.rows || []).map(x => [x.name, x.best && x.best.name, x.best ? Math.round(x.best.gain * 1e5) : 0, !!x.locked])])]);
    if (rerollCache.sig === sig) return rerollCache.res;
    let pools;
    try { pools = soulPools(); } catch (e) { return { rows: [], note: 'Soulbind pools unavailable.', fi }; }
    const cls = state.char && state.char.profile ? state.char.profile.className : 'Gladiator';
    const classes = ['Gladiator'].concat(typeof SOUL_CLASSES !== 'undefined' ? Object.keys(SOUL_CLASSES) : []);
    const rows = [];
    for (let k = 0; k < rk.length; k++) {
      const r = rk[k];
      if (onProgress) onProgress(k + 1, rk.length);
      await new Promise(res => setTimeout(res, 0));
      try {
        const pool = soulPoolFor(pools[r.slot], r.slot, classes.includes(cls) ? cls : 'Gladiator');
        const names = (r.rows || []).map(x => x.name);
        const lines = names.concat(Array(Math.max(0, 6 - names.length)).fill('')).slice(0, 6);
        const cand = (r.rows || []).map((x, i) => ({ x, i })).filter(o => !o.x.locked && o.x.best && o.x.best.gain > 1e-9).sort((a, b) => b.x.best.gain - a.x.best.gain).slice(0, 3);
        const mine = [];
        for (const o of cand) {
          const locked = [0, 1, 2, 3, 4, 5].filter(j => j !== o.i);
          const res = soulRuns(pool, lines, locked, [o.x.best.name]);
          if (!res || !res.length) continue;
          const st = soulCostStats(res, fi.S);
          const cost = fi.P != null ? st.fodder * fi.P : null, gain = o.x.best.gain * 100;
          mine.push({ kind: 'reroll', tag: 'Soulbind', name: r.item, slot: r.label || r.slot, action: 'Reroll ' + o.x.name + ' → ' + o.x.best.name, att: st.mean, kina: cost, enh: 0, amp: 0, fodderPieces: st.fodder, syncUsed: Math.min(fi.S, st.mean), total: cost, gain, ratio: cost != null && gain > 1e-9 ? cost / gain : null, grade: '', ilvl: null });
        }
        mine.sort((a, b) => (a.ratio == null) - (b.ratio == null) || a.ratio - b.ratio);
        rows.push(...mine.slice(0, 2));
      } catch (e) { console.warn('reroll row failed', e); }
    }
    const res = { rows, note: '', fi };
    rerollCache = { sig, res };
    return res;
  }

  // ---- interface
  function ensureStyle() {
    if (document.getElementById('upgstyle')) return;
    const s = document.createElement('style'); s.id = 'upgstyle';
    s.textContent = `
#pUpg .u-hero{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:14px 0}
#pUpg .u-card{position:relative;overflow:hidden;background:linear-gradient(135deg,#222e41,#101925);border:1px solid #344155;border-radius:14px;padding:13px 15px 13px 19px;box-shadow:0 4px 14px rgba(0,0,0,.25)}
#pUpg .u-card:before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--c,#e8c577)}
#pUpg .u-k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#aab6c9}
#pUpg .u-v{font-size:23px;font-weight:800;color:var(--c,#e8c577);margin:2px 0}
#pUpg .u-s{font-size:12.5px;color:#aab6c9;line-height:1.35}
#pUpg .u-panel{display:flex;flex-wrap:wrap;gap:16px 22px;align-items:flex-end;background:#101925;border:1px solid #344155;border-radius:14px;padding:12px 16px;margin:8px 0}
#pUpg .u-panel label{display:flex;flex-direction:column;gap:4px;margin:0;font-size:12px;color:#aab6c9}
#pUpg .u-panel input{width:150px;border-radius:8px;padding:8px 10px}
#pUpg .u-btn{background:linear-gradient(135deg,#3a4d6b,#2a3a52);border:1px solid #52617a;border-radius:9px;padding:8px 14px;color:#e8c577;font-weight:700}
#pUpg .u-btn:hover{border-color:#e8c577}
#pUpg .u-chart{background:linear-gradient(180deg,#141d2a,#101925);border:1px solid #344155;border-radius:14px;padding:10px 14px;margin:12px 0}
#pUpg table.u{border-collapse:separate;border-spacing:0 7px;width:100%}
#pUpg table.u th{position:sticky;top:0;background:#1b2431;color:#aab6c9;font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding:6px 10px;text-align:right}
#pUpg table.u th:nth-child(2),#pUpg table.u th:nth-child(3){text-align:left}#pUpg th[data-upsort]{cursor:pointer;user-select:none}#pUpg th[data-upsort]:hover{color:#e8c577}
#pUpg table.u td{background:#141d2a;padding:9px 10px;border:0;text-align:right;vertical-align:middle}
#pUpg table.u tr.u-row:hover td{background:#1d2a3d}
#pUpg table.u td:first-child{border-radius:10px 0 0 10px;text-align:center;width:44px}
#pUpg table.u td:last-child{border-radius:0 10px 10px 0}
#pUpg table.u td.l{text-align:left}
#pUpg .u-rank{display:inline-block;min-width:26px;padding:3px 0;border-radius:999px;background:#26344a;color:#e8c577;font-weight:800;font-size:12px}
#pUpg .u-top1 .u-rank{background:linear-gradient(135deg,#e8c577,#b8923c);color:#1b2431}
#pUpg .u-name{font-weight:700}
#pUpg .u-sub{font-size:11.5px;color:#aab6c9;margin-top:2px}
#pUpg .u-slot{display:inline-block;background:#26344a;color:#c5d0e3;border-radius:6px;padding:0 6px;margin-right:6px;font-size:11px}
#pUpg .chip{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800;margin-bottom:3px}
#pUpg .chip.enh{background:#1d3557;color:#8dc0ff}#pUpg .chip.amp{background:#3a2457;color:#d1a6ff}#pUpg .chip.both{background:#2d3a57;color:#b9c8ff}#pUpg .chip.rer{background:#1f3d2b;color:#8fd694}
#pUpg .u-bar{height:6px;border-radius:4px;background:#26344a;overflow:hidden;margin-top:4px;min-width:90px}
#pUpg .u-bar>i{display:block;height:100%;border-radius:4px}
#pUpg .u-bar.g>i{background:linear-gradient(90deg,#4aa86a,#8fd694)}
#pUpg .u-bar.c>i{background:linear-gradient(90deg,#e8c577,#ff9a6a)}
#pUpg .u-est{color:#ffc77a;cursor:help;font-weight:800}
#pUpg details.u-d{background:#101925;border:1px solid #344155;border-radius:12px;padding:8px 14px;margin:12px 0}
#pUpg details.u-d summary{cursor:pointer;font-weight:700;color:#e8c577}
#pUpg h3.u-h{margin:20px 0 4px;color:#e8c577;font-size:17px}
@media (max-width:760px){#pUpg .u-panel input{width:120px}}`;
    document.head.appendChild(s);
  }
  function ensureDom() {
    ensureStyle();
    if (document.getElementById('pUpg')) return;
    const host = document.getElementById('pChar') || document.body;
    const div = document.createElement('div');
    div.id = 'pUpg'; div.hidden = true;
    div.innerHTML = '<section><h2>Cheapest upgrades</h2>' +
      '<p class="muted">Every enhancement, Amplify and soulbind reroll option for the loaded character, ranked by Kina per 1% damage with your damage model. Each step starts with no pity. Steps of one item are grouped when buying them together is cheaper per 1% than one by one.</p>' +
      '<div id="upctl"></div><div id="upout"></div></section>';
    host.insertAdjacentElement('afterend', div);
    div.addEventListener('change', onChange);
    div.addEventListener('click', onClick);
    const tb = document.createElement('button');
    tb.id = 'tabU'; tb.className = 'tab'; tb.textContent = 'Upgrades';
    const th = document.getElementById('tabH'); if (th) th.insertAdjacentElement('afterend', tb);
    tb.onclick = () => window.showTab('U');
  }
  function onChange(e) {
    const t = e.target, u = ui();
    if (t.id === 'upstone') u.stone = Math.max(0, +t.value || 0);
    else if (t.id === 'upamp') u.amp = Math.max(0, +t.value || 0);
    else if (t.dataset && t.dataset.upil) u.ilvl[t.dataset.upil] = +t.value || 0;
    else if (t.dataset && t.dataset.upcap) u.cap[t.dataset.upcap] = t.value === '' ? '' : Math.max(0, Math.min(5, +t.value || 0));
    else return;
    save(); render();
  }
  async function onClick(e) {
    const t = e.target;
    { const th = t.closest && t.closest('th[data-upsort]'); if (th && window.__upSortClick) { window.__upSortClick(th, ui()); save(); render(); return; } }
    { const th = t.closest && t.closest('th[data-upsort]'); if (th && window.__upSortClick) { window.__upSortClick(th, ui()); save(); render(); return; } }
    { const th = t.closest && t.closest('th[data-upsort]'); if (th && window.__upSortClick) { window.__upSortClick(th, ui()); save(); render(); return; } }
    if (t.id === 'uprecalc') { rerollCache = { sig: '', res: null }; render(); }
    if (t.id === 'uptoggle') { ui().showAll = !ui().showAll; save(); render(); }
    if (t.id === 'upfetch') {
      t.disabled = true; const m = document.getElementById('upmsg'); if (m) m.textContent = 'Fetching prices…';
      try { await refreshPrices([], x => { if (m) m.textContent = x; }); } catch (err) { if (m) m.textContent = err.message; }
      t.disabled = false; render();
    }
  }

  function chart(ranked) {
    if (ranked.length < 2) return '';
    const W = 640, H = 170, L = 52, R = 14, T = 14, B = 30, mx = ranked[ranked.length - 1].runCost || 1, my = ranked[ranked.length - 1].runGain || 1;
    const pts = [[L, H - B]].concat(ranked.map(x => [L + (x.runCost / mx) * (W - L - R), H - B - (x.runGain / my) * (H - B - T)]));
    const line = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const area = line + ' ' + (W - R) + ',' + (H - B) + ' ' + L + ',' + (H - B);
    return '<div class="u-chart"><div class="u-k">Your route: cumulative cost against cumulative damage</div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-height:200px"><defs><linearGradient id="ug" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c577" stop-opacity=".55"/><stop offset="1" stop-color="#e8c577" stop-opacity="0"/></linearGradient></defs>' +
      '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="#344155"/><line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (H - B) + '" stroke="#344155"/>' +
      '<polygon points="' + area + '" fill="url(#ug)"/><polyline points="' + line + '" fill="none" stroke="#e8c577" stroke-width="2.5" stroke-linejoin="round"/>' +
      pts.slice(1).map((p, i) => i < 60 ? '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.6" fill="#8fd694"/>' : '').join('') +
      '<text x="' + L + '" y="' + (H - 8) + '" fill="#aab6c9" font-size="11">0</text><text x="' + (W - R) + '" y="' + (H - 8) + '" fill="#aab6c9" font-size="11" text-anchor="end">' + SH(mx) + ' Kina</text>' +
      '<text x="' + (L - 6) + '" y="' + (H - B) + '" fill="#aab6c9" font-size="11" text-anchor="end">0%</text><text x="' + (L - 6) + '" y="' + (T + 8) + '" fill="#aab6c9" font-size="11" text-anchor="end">' + gainF(my) + '</text></svg></div>';
  }

  async function render() {
    ensureDom();
    const ctl = document.getElementById('upctl'), out = document.getElementById('upout');
    if (!state.char) { ctl.innerHTML = ''; out.innerHTML = '<p class="muted">Load a character first (Character tab: look one up, or load characters.json).</p>'; return; }
    const token = (render.t = (render.t || 0) + 1);
    out.innerHTML = '<p class="muted">Calculating…</p>';
    await new Promise(res => setTimeout(res, 10));
    let r;
    try { r = compute(); } catch (e) { out.innerHTML = '<p class="warn">Could not calculate: ' + esc(e.message) + '</p>'; console.error(e); return; }
    if (!r) { out.innerHTML = '<p class="muted">This character has no equipment data.</p>'; return; }
    const u = ui();
    ctl.innerHTML = '<div class="u-panel">' +
      '<label>Price of 10,000 Enhance Stones (Kina)<input id="upstone" type="number" min="0" step="1000" placeholder="' + (window.__qlWing && window.__qlWing() ? NF(window.__qlWing().price) + ' (cheapest Sealed Wing)' : 'enter a price') + '" value="' + (+u.stone > 0 ? +u.stone : '') + '">' + (window.__qlStoneNote ? window.__qlStoneNote(u) : '') + '</label>' +
      '<label>Amplify Stone price (Kina)<input id="upamp" type="number" min="0" step="1000" placeholder="' + (r.ampPrice != null && !(+u.amp > 0) ? NF(r.ampPrice) + ' (market)' : 'market') + '" value="' + (+u.amp > 0 ? +u.amp : '') + '"></label>' +
      '<div class="u-s">' + (window.__qlAmpNote ? window.__qlAmpNote(r, u) : '') + 'Fodder per reroll: <b>' + (r.fodder != null ? NF(r.fodder) + ' Kina' : '<span class="warn">not set</span>') + '</b>' + (window.__qlFodderNote ? window.__qlFodderNote() : '') + '<br>Sync Stones in stock: <b>' + NF(r.syncStones) + '</b><br><span class="muted">set both in Soulbind Odds, Reroll cost</span></div>' +
      '<div><button type="button" class="u-btn" id="upfetch">Fetch market prices</button> <button type="button" class="u-btn" id="uprecalc">Recalculate</button><div id="upmsg" class="u-s"></div></div></div>' +
      (r.ampPrice == null ? '<p class="warn">No Amplify Stone price yet. Click Fetch market prices or type one, otherwise Amplify steps cannot be ranked.</p>' : '');
    const paint = (rer, busy) => {
      if (token !== render.t) return;
      const all = r.dmg.concat(rer ? rer.rows : []);
      const ranked = all.filter(x => x.ratio != null && isFinite(x.ratio)).sort((a, b) => a.ratio - b.ratio);
      const unranked = all.filter(x => !(x.ratio != null && isFinite(x.ratio)));
      let rc = 0, rg = 0; ranked.forEach(x => { rc += x.total; rg += x.gain; x.runCost = rc; x.runGain = rg; });
      const LIM = 40, showAll = !!u.showAll, sorted = window.__upSort ? window.__upSort(ranked, u) : ranked, shown = showAll ? sorted : sorted.slice(0, LIM);
      const maxGain = Math.max(1e-9, ...ranked.map(x => x.gain)), lo = ranked.length ? Math.max(1, ranked[0].ratio) : 1, hi = ranked.length ? Math.max(lo * 1.01, ranked[ranked.length - 1].ratio) : 2;
      const top10 = ranked.slice(0, 10), t10c = top10.reduce((a, x) => a + x.total, 0), t10g = top10.reduce((a, x) => a + x.gain, 0);
      const best = ranked[0], cheapest = ranked.slice().sort((a, b) => a.total - b.total)[0];
      let h = '<div class="u-hero">' +
        '<div class="u-card" style="--c:#e8c577"><div class="u-k">Best value</div><div class="u-v">' + (best ? SH(best.ratio) + ' <span style="font-size:13px">Kina per 1%</span>' : '-') + '</div><div class="u-s">' + (best ? esc(best.name) + '<br>' + esc(best.action) : 'Nothing to rank yet') + '</div></div>' +
        '<div class="u-card" style="--c:#8fd694"><div class="u-k">Top 10 package</div><div class="u-v">' + (best ? gainF(t10g) : '-') + '</div><div class="u-s">' + (best ? 'for about ' + SH(t10c) + ' Kina' : '') + '</div></div>' +
        '<div class="u-card" style="--c:#8dc0ff"><div class="u-k">Cheapest single buy</div><div class="u-v">' + (cheapest ? SH(cheapest.total) + ' <span style="font-size:13px">Kina</span>' : '-') + '</div><div class="u-s">' + (cheapest ? esc(cheapest.name) + '<br>' + esc(cheapest.action) : '') + '</div></div>' +
        '<div class="u-card" style="--c:#d1a6ff"><div class="u-k">Everything ranked</div><div class="u-v">' + gainF(rg) + '</div><div class="u-s">' + ranked.length + ' options · ' + SH(rc) + ' Kina in total</div></div></div>';
      h += chart(ranked);
      const row = (x, i) => {
        const gc = GCOL[x.grade] || '#e5eaf2', cls = x.kind === 'reroll' ? 'rer' : (x.tag === 'Amplify' ? 'amp' : x.tag === 'Enhance' ? 'enh' : 'both');
        const w = Math.round(12 + 88 * (1 - (Math.log(x.ratio) - Math.log(lo)) / Math.max(1e-9, Math.log(hi) - Math.log(lo))));
        const stones = x.kind === 'reroll' ? (x.fodderPieces != null ? NF(x.fodderPieces) + ' fodder' + (x.syncUsed ? ' · ' + NF(x.syncUsed) + ' Sync Stones free' : '') : '') : [x.enh ? NF(x.enh) + ' Enhance Stones' : '', x.amp ? NF(x.amp) + ' Amplify Stones' : ''].filter(Boolean).join(' · ');
        return '<tr class="u-row' + ((x.rk || i + 1) === 1 ? ' u-top1' : '') + '"><td><span class="u-rank">' + (x.rk || i + 1) + '</span></td>' +
          '<td class="l"><div class="u-name" style="color:' + gc + '">' + esc(x.name) + '</div><div class="u-sub"><span class="u-slot">' + esc(x.slot) + '</span>' + (x.ilvl ? 'item level ' + x.ilvl : '') + '</div></td>' +
          '<td class="l"><span class="chip ' + cls + '">' + esc(x.tag) + '</span>' + (x.est ? ' <span class="u-est" title="Item level or grade cost curve is estimated">~</span>' : '') + '<div>' + esc(x.action) + '</div></td>' +
          '<td>' + (Math.round(x.att * 10) / 10) + '</td>' +
          '<td><b title="' + NF(x.total) + ' Kina">' + SH(x.total) + '</b><div class="u-sub">' + esc(stones) + '</div></td>' +
          '<td>' + gainF(x.gain) + '<div class="u-bar g"><i style="width:' + Math.round(100 * x.gain / maxGain) + '%"></i></div></td>' +
          '<td><b title="' + NF(x.ratio) + ' Kina per 1%">' + SH(x.ratio) + '</b><div class="u-bar c"><i style="width:' + w + '%"></i></div></td>' +
          '<td><span title="' + NF(x.runCost) + '">' + SH(x.runCost) + '</span><div class="u-sub">+' + gainF(x.runGain) + '</div></td></tr>';
      };
      h += '<h3 class="u-h">Damage upgrades, best value first</h3><div class="scroll"><table class="u"><thead><tr>' + (window.__upHead ? window.__upHead(u) : '<th>#</th><th>Item</th><th>Upgrade</th><th>Avg tries</th><th>Cost</th><th>Damage gain</th><th>Kina per 1%</th><th>Running total</th>') + '</tr></thead><tbody>' +
        shown.map((x, i) => row(x, i)).join('') + (ranked.length ? '' : '<tr><td colspan="8" class="muted">Nothing to rank yet.</td></tr>') + '</tbody></table></div>' +
        (ranked.length > LIM ? '<p><button type="button" class="u-btn" id="uptoggle">' + (showAll ? 'Show only the first ' + LIM : 'Show all ' + ranked.length + ' rows') + '</button></p>' : '') +
        (busy ? '<p class="u-s">Calculating soulbind reroll costs… ' + busy + '</p>' : '') +
        '<p class="u-s">Cost = Kina + Amplify Stones at the price above + Enhance Stones at your price per 10,000. Soulbind rows are the expected fodder to roll the best damage line onto that item (the Soulbind Odds simulation), times your fodder price. Running total adds each row; the damage gains are approximate when added. ~ means an estimated item level or a non-Unique cost curve.</p>';
      if (rer && rer.note) h += '<p class="warn">' + esc(rer.note) + '</p>';
      if (unranked.length) h += '<p class="u-s">Not ranked: ' + unranked.map(x => esc(x.name + ' ' + x.action) + (x.kind === 'reroll' && x.total == null ? ' (needs a fodder price)' : '')).join('; ') + '</p>';
      const nd = r.nodmg.slice().sort((a, b) => a.total - b.total);
      h += '<h3 class="u-h">Armor: no damage gain, cheapest next step first</h3><div class="scroll"><table class="u"><thead><tr><th></th><th>Item</th><th>Next step</th><th>Avg tries</th><th>Cost</th></tr></thead><tbody>' +
        nd.map(x => '<tr class="u-row"><td></td><td class="l"><div class="u-name" style="color:' + (GCOL[x.grade] || '#e5eaf2') + '">' + esc(x.name) + '</div><div class="u-sub"><span class="u-slot">' + esc(x.slot) + '</span>item level ' + x.ilvl + '</div></td><td class="l">' + esc(x.action) + (x.est ? ' <span class="u-est">~</span>' : '') + '</td><td>' + (Math.round(x.att * 10) / 10) + '</td><td><b>' + SH(x.kina) + '</b> Kina<div class="u-sub">' + [x.enh ? NF(x.enh) + ' Enhance Stones' : '', x.amp ? NF(x.amp) + ' Amplify Stones' : ''].filter(Boolean).join(' · ') + '</div></td></tr>').join('') + '</tbody></table></div>';
      const needsCheck = r.items.some(x => x.src === 'estimated' || x.src === 'guess');
      h += '<details class="u-d"' + (needsCheck ? ' open' : '') + '><summary>Items and assumptions (edit item level or Amplify cap if a value looks wrong)</summary><div class="scroll"><table class="u"><thead><tr><th></th><th>Item</th><th>Grade</th><th>Level</th><th>Item level</th><th>Source</th><th>Amplify cap</th></tr></thead><tbody>' +
        r.items.map(x => '<tr class="u-row"><td></td><td class="l"><div class="u-name" style="color:' + (GCOL[x.eq.grade] || '#e5eaf2') + '">' + esc(x.eq.name) + '</div><div class="u-sub"><span class="u-slot">' + esc(x.eq.slotPosName) + '</span></div></td><td>' + esc(x.eq.grade) + '</td><td>' + lvl(x.cur) + '</td>' +
          '<td><input type="number" data-upil="' + esc(x.key) + '" value="' + x.ilvl + '" style="width:70px"></td><td>' + esc(x.src) + '</td><td>' + (x.eq.grade === 'Unique' ? '<input type="number" min="0" max="5" data-upcap="' + esc(x.key) + '" value="' + x.ampCap + '" style="width:55px">' : '-') + '</td></tr>').join('') + '</tbody></table></div>' +
        (r.skipped.length ? '<p class="u-s">Not modelled: ' + r.skipped.map(esc).join('; ') + '</p>' : '') +
        '<p class="u-s">Costs per attempt are client data for item level 102, scaled linearly with item level. Odds: 100% to +10, then 65/50/35/25/20% with +5% per failure. Amplify: 66/50/33/25/20% with +5/+4/+3/+2/+1% per failure. Attack and Damage Boost gains come from item-level-86 tables (weapons and guards share one; rings, necklaces, earrings and bracelets another), scaled by item level. Bracelet Amplify gains are assumed equal to other accessories. Non-Unique grades use the Unique cost curve.</p></details>';
      out.innerHTML = h;
    };
    paint(null, 'starting…');
    const rer = await computeRerolls((i, n) => { if (token === render.t) { const m = document.getElementById('upmsg'); if (m) m.textContent = 'Soulbind rows: ' + i + ' of ' + n; } });
    paint(rer, '');
    const m = document.getElementById('upmsg'); if (m) m.textContent = '';
    if (rer && rer.retry) setTimeout(() => { if (token === render.t && !document.getElementById('pUpg').hidden) render(); }, 4000);
  }

  ensureDom();
  const origShow = window.showTab;
  window.showTab = function (n) {
    const u = document.getElementById('pUpg'), tb = document.getElementById('tabU');
    if (n === 'U') {
      for (const id of ['pPlanner', 'pMat', 'pOwned', 'pCook', 'pSoul', 'pPools', 'pCraft', 'pChar']) { const e = document.getElementById(id); if (e) e.hidden = true; }
      for (const t of ['P', 'M', 'O', 'K', 'S', 'L', 'C', 'H']) { const b = document.getElementById('tab' + t); if (b) b.classList.remove('on'); }
      if (u) u.hidden = false; if (tb) tb.classList.add('on');
      render(); return;
    }
    if (u) u.hidden = true; if (tb) tb.classList.remove('on');
    return origShow.apply(this, arguments);
  };
  const origApply = window.applySnapshot;
  window.applySnapshot = function (items, wanted, sid) {
    try {
      const extra = items.filter(i => i && /^Amplify Stone/i.test(i.name || '') && !/Bound|Fragment/i.test(i.name)).map(i => i.name);
      wanted = Array.from(new Set([].concat(wanted || [], extra)));
    } catch (e) {}
    return origApply.call(this, items, wanted, sid);
  };
  window.__upg = { compute, computeRerolls, expAttempts, stepInfo, statsAt, detectIlvl, render };
})();

