
/*selftest-v1*/
(function () {
  if (window.selfTestV1) return;
  if (typeof state === 'undefined') { console.error('Self-test NOT applied: state not found'); window.selfTestV1 = 'missing'; return; }
  window.selfTestV1 = 1;

  const SKIP = msg => { throw { skip: msg }; };
  const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol) * Math.max(1, Math.abs(a), Math.abs(b));
  const M = s => window.dmgModelBase(s);
  const base = () => {
    if (typeof DMG_DEFAULT === 'undefined') SKIP('DMG_DEFAULT not found');
    const s = { ...DMG_DEFAULT };
    for (const k of ['ai', 'ab', 'chi', 'tol', 'critTol', 'gcG']) if (s[k] == null) s[k] = 0;
    return s;
  };
  const critBase = () => ({ ...base(), crit: 1500, frontCrit: 10, backCrit: 10, critResist: 1200, gcG: 0 });
  const missing = s => typeof DMG_FIELDS === 'undefined' ? [] : DMG_FIELDS.map(f => f[0]).filter(k => typeof s[k] !== 'number');
  const need = (...fns) => { for (const f of fns) if (typeof window[f] !== 'function') SKIP(f + ' not found'); };

  const FIELD = { 'Attack': 'atk', 'Attack increase': 'ai', 'Weapon Damage Boost': 'wdb', 'Damage Boost': 'db', 'Critical Damage Boost': 'cdb', 'Critical Attack': 'critAtk', 'Front Attack': 'frontAtk', 'Back Attack': 'backAtk', 'Double Chance': 'double', 'Perfect Chance': 'perfect', 'Multi-hit Chance': 'multi', 'PvE Damage Boost': 'pveDb', 'Front Attack Damage Boost': 'frontDb', 'Back Attack Damage Boost': 'backDb', 'Combat Speed': 'cs' };

  // ---- price pipeline checks: they use throwaway server ids and remove everything they stored
  const row = (n, p, k) => ({ item_key: k, name: n, price: p, listed: p != null, listings: p != null ? 3 : 0, captured_at: '2026-01-01T00:00:00.000Z' });
  function pipe(fn) {
    if (typeof window.applySnapshot !== 'function' || typeof catalog === 'undefined') SKIP('applySnapshot not found');
    const x = { sid: 'ZT1', wid: 'ZW1', A: 'Zz Test Item A', B: 'Zz Test Item B', AMP: 'Amplify Stone Zz Test' };
    const had = [x.A, x.B, x.AMP].some(n => catalog.has(n));
    try { return fn(x); }
    finally {
      delete state.caches[x.sid]; delete state.caches[x.wid];
      if (state.fodder) { delete state.fodder[x.sid]; delete state.fodder[x.wid]; }
      if (!had) for (const n of [x.A, x.B, x.AMP]) catalog.delete(n);
      if (typeof window.__histDrop === 'function') { window.__histDrop(x.sid); window.__histDrop(x.wid); }
    }
  }

  // ---- World Market merge checks: they use temporary entries and put everything back
  function mrg(fn) {
    if (typeof cache !== 'function') SKIP('cache() not found');
    const srv = String(server), wk = /^113/.test(srv) ? 'W63' : /^123/.test(srv) ? 'W73' : null;
    if (!wk) SKIP('select a regular server first');
    const x = { A: 'Zz Merge Item A', saved: [], made: [], useWorld: state.ui.useWorld };
    x.put = (n, s, w) => {
      for (const [id, e] of [[srv, s], [wk, w]]) {
        if (!state.caches[id]) { state.caches[id] = {}; x.made.push(id); }
        const c = state.caches[id];
        if (!x.saved.some(q => q.id === id && q.n === n)) x.saved.push({ id, n, had: n in c, old: c[n] });
        if (e) c[n] = e; else delete c[n];
      }
    };
    state.ui.useWorld = true;
    try { return fn(x); }
    finally {
      for (const q of x.saved.reverse()) { const c = state.caches[q.id]; if (q.had) c[q.n] = q.old; else delete c[q.n]; }
      for (const id of x.made) if (state.caches[id] && !Object.keys(state.caches[id]).length) delete state.caches[id];
      state.ui.useWorld = x.useWorld;
    }
  }

  // ---- cleanup checks (refresh status notes, owned items in the material list, replaced renderers)
  function rr(fn) {
    if (typeof window.renderRefresh !== 'function' || !document.getElementById('refresh')) SKIP('refresh status not found');
    const sid = server, had = Object.prototype.hasOwnProperty.call(state.refresh, sid), old = state.refresh[sid], oc = state.caches[sid];
    const H = 36e5, iso = h => new Date(Date.now() - h * H).toISOString();
    try { state.caches[sid] = {}; return fn({ sid, iso, set: v => { state.refresh[sid] = v; window.renderRefresh(); return document.getElementById('refresh'); } }); }
    finally { if (had) state.refresh[sid] = old; else delete state.refresh[sid]; state.caches[sid] = oc; window.renderRefresh(); }
  }

  // ---- damage panel checks: they need a loaded character (Character tab)
  function dp(fn) {
    need('dmgHtml'); if (!state.char) SKIP('load a character first (Character tab)');
    let h; try { h = window.dmgHtml(); } catch (e) { return 'dmgHtml threw: ' + e.message; }
    return h ? fn(h) : 'The damage panel is empty';
  }

  // ---- character page checks: they restore your saved damage stats and your loaded character
  function jsn(fn) {
    need('dmgApplyJson');
    const had = state.ui.dmg !== undefined, keep = had ? JSON.parse(JSON.stringify(state.ui.dmg)) : undefined, msg = window.__pasteMsg;
    try { return fn(); }
    finally { if (had) state.ui.dmg = keep; else delete state.ui.dmg; window.__pasteMsg = msg; save(); }
  }

  // ---- fodder price checks: they use temporary entries and put everything back
  function fod(fn) {
    need('fodderGroups');
    const srv = String(server), wk = /^113/.test(srv) ? 'W63' : /^123/.test(srv) ? 'W73' : null;
    if (!wk) SKIP('select a regular server first');
    const had = state.fodder !== undefined, f0 = state.fodder || (state.fodder = {}), saved = [srv, wk].map(id => [id, Object.prototype.hasOwnProperty.call(f0, id), f0[id]]);
    const ui = { src: state.ui.fodderSrc, w: state.ui.useWorld };
    const grp = low => ({ All: { n: low.length, used: low.length, avg: low.reduce((a, x) => a + x[1], 0) / low.length, low } });
    try { state.ui.useWorld = true; return fn({ srv, wk, set: (s, w) => { f0[srv] = { at: '', groups: s ? grp(s) : {} }; f0[wk] = { at: '', groups: w ? grp(w) : {} }; } }); }
    finally {
      for (const [id, h, v] of saved) { if (h) f0[id] = v; else delete f0[id]; }
      if (!had) delete state.fodder;
      state.ui.fodderSrc = ui.src; state.ui.useWorld = ui.w;
    }
  }

  // ---- Arcana compare checks: they use a made-up Gladiator with a Bell and a Mirror, and put your character and settings back
  function arc(fn, o) {
    if (!window.__arcCmp) SKIP('Arcana compare not loaded'); need('dmgSheet', 'dmgModel', 'dmgApply');
    const A = window.__arcCmp, keep = { char: state.char, ui: state.ui.arcCmp, had: Object.prototype.hasOwnProperty.call(state.ui, 'arcCmp') };
    const L = a => a.map(([skill, level]) => ({ skill, level }));
    state.char = { profile: { className: 'Gladiator' }, arcana: [
      { slot: 44, item: 810430002, enchant: 4, lines: L([[11710000, 1], [11750000, 1], [11770000, 1], [11730000, 1], [11710000, 1], [11770000, 2], [11730000, 1]]) },
      { slot: 45, item: 810530002, enchant: 5, lines: L([[11720000, 1], [11780000, 1], [11800000, 1], [11760000, 1], [11720000, 2], [11800000, 3]]) }] };
    state.ui.arcCmp = Object.assign({ type: 'Mirror', newSet: 'Magic', sets: {}, grades: {}, newGrade: '', ups: '', statCur: '', statNew: '', cum: true, known: [] }, o || {});
    try { return fn(A); } finally { state.char = keep.char; if (keep.had) state.ui.arcCmp = keep.ui; else delete state.ui.arcCmp; }
  }  const tests = [
    // ---- Arcana compare checks
    ['Arcana compare: level-ups are spread over 4 lines and none goes above +4', () => arc(A => {
      const st = A.states(4, 5, 3), sum = st.reduce((a, x) => a + x[1], 0);
      return near(sum, 1) && st.every(([g]) => g.reduce((a, b) => a + b, 0) === 5 && Math.max(...g) <= 3) ? true : 'probabilities add up to ' + sum;
    })],
    ['Arcana compare: Bell and Mirror split the 10 passives 5 and 5', () => arc(A => {
      const b = A.pool('Bell', 'Gladiator'), m = A.pool('Mirror', 'Gladiator');
      return b.length === 5 && m.length === 5 && b.every(i => !m.includes(i)) && A.pool('Bell', 'Cleric').length === 5 ? true : 'Bell ' + b.length + ', Mirror ' + m.length;
    })],
    ['Arcana compare: a card is read from characters.json (a line level is the sum of its entries)', () => arc(A => {
      const c = A.cards().Mirror, want = JSON.stringify([[11720000, 3], [11780000, 1], [11800000, 4], [11760000, 1]]);
      return c && JSON.stringify(c.lines) === want && c.ups === 5 ? true : 'Got ' + JSON.stringify(c && c.lines) + ', level-ups ' + (c && c.ups);
    })],
    ['Arcana compare: card stats table (Vigor and Magic stat of every card, grade bases 8, 12, 16, 20)', () => arc(A => {
      const V = ['Time', 'Life', 'Freedom', 'Justice', 'Illusion'], M = ['Space', 'Destiny', 'Death', 'Destruction', 'Wisdom'];
      const okNames = A.TYPES.every((t, i) => A.CARD_STATS[t].Vigor.stat === V[i] && A.CARD_STATS[t].Magic.stat === M[i]);
      return okNames && JSON.stringify(A.GRADES) === '{"Common":8,"Rare":12,"Epic":16,"Unique":20}' ? true : 'The table does not match';
    })],
    ['Arcana compare: Wisdom and Destruction are the grade base plus 1 per level, 0.1% per point', () => arc(A => {
      const w = A.fxFor('Mirror', 'Magic', 'Unique', 5), w3 = A.fxFor('Mirror', 'Magic', 'Common', 3), d = A.fxFor('Bell', 'Magic', 'Unique', 4);
      return w.length === 1 && w[0][0] === 'Double Chance' && near(w[0][1], 2.5) && near(w3[0][1], 1.1) && d.length === 1 && d[0][0] === 'Attack increase' && near(d[0][1], 2.4) ? true : 'Got ' + JSON.stringify([w, w3, d]);
    })],
    ['Arcana compare: Freedom and Death add to your Accuracy increase and Critical Hit increase', () => arc(A => {
      const s = window.dmgSheet(), snap = JSON.stringify(s), a = A.applyFx(s, 'Accuracy increase', 3), c = A.applyFx(s, 'Critical Hit increase', 5), d = A.applyFx(s, 'Double Chance', 2), e = window.dmgApply(s, 'Double Chance', 2);
      const f = A.fxFor('Compass', 'Vigor', 'Unique', 5), g = A.fxFor('Compass', 'Magic', 'Unique', 5);
      return near(a.acci, (+s.acci || 0) + 3) && near(c.chi, (+s.chi || 0) + 5) && JSON.stringify(s) === snap && JSON.stringify(d) === JSON.stringify(e) && f.length === 1 && f[0][0] === 'Accuracy increase' && near(f[0][1], 2.5) && g.length === 1 && g[0][0] === 'Critical Hit increase' && near(g[0][1], 2.5) ? true : 'acci ' + a.acci + ', chi ' + c.chi + ', Freedom ' + JSON.stringify(f) + ', Death ' + JSON.stringify(g);
    })],
    ['Arcana compare: every card stat converts 10 points to 1% (Justice gives Perfect Chance)', () => arc(A => {
      const j = A.fxFor('Bell', 'Vigor', 'Unique', 4), all = A.TYPES.every(t => ['Vigor', 'Magic'].every(s => A.CARD_STATS[t][s].fx.every(f => near(f[1], 0.1))));
      return j.length === 1 && j[0][0] === 'Perfect Chance' && near(j[0][1], 2.4) && all ? true : 'Got ' + JSON.stringify(j) + ', every rate 0.1: ' + all;
    })],
    ['Arcana compare: the set and grade are guessed from the item id', () => arc(A => {
      const a = A.detect(810530002), b = A.detect(810130001);
      return a.grade === 'Unique' && a.set === 'Magic' && b.set === 'Vigor' && A.detect(5).set === '' ? true : 'Got ' + JSON.stringify([a, b]);
    })],
    ['Arcana compare: your own card scores zero against itself', () => arc(A => {
      const r = A.run(); return Math.abs(r.ev.gain(r.card.lines)) < 1e-9 ? true : 'Got ' + r.ev.gain(r.card.lines);
    })],
    ['Arcana compare: the result matches a count of every possible card', () => arc(A => {
      const r = A.run(), s0 = window.dmgSheet(), d0 = window.dmgModel(s0), nm = A.names('Gladiator'); let b = s0;
      for (const [id, lv] of r.card.lines) b = window.dmgApply(b, nm[id], -lv);
      let sum = 0, mn = Infinity, mx = -Infinity;
      const rec = (sub, g, k, p) => {
        if (k === r.K) { let t = b; sub.forEach((id, i) => { t = window.dmgApply(t, nm[id], 1 + g[i]); }); const v = window.dmgModel(t) / d0 - 1; sum += v * p / 5; mn = Math.min(mn, v); mx = Math.max(mx, v); return; }
        const open = g.map((x, i) => x < 3 ? i : -1).filter(i => i >= 0);
        for (const i of open) { const h = g.slice(); h[i]++; rec(sub, h, k + 1, p / open.length); }
      };
      for (let i = 0; i < 5; i++) rec(r.P.filter((_, j) => j !== i), [0, 0, 0, 0], 0, 1);
      return near(sum, r.res.avg, 1e-9) && near(mn, r.res.worst.g, 1e-9) && near(mx, r.res.best.g, 1e-9) ? true : 'average ' + r.res.avg + ' vs ' + sum + ', worst ' + r.res.worst.g + ' vs ' + mn + ', best ' + r.res.best.g + ' vs ' + mx;
    })],
    ['Arcana compare: with the 4 lines of the new card given, only the level-ups are random', () => arc(A => {
      const cur = A.cards().Mirror, mine = cur.lines.map(x => x[0]);
      state.ui.arcCmp.known = mine; const r = A.run(), s0 = window.dmgSheet(), d0 = window.dmgModel(s0), nm = A.names('Gladiator'); let b = s0;
      for (const [id, lv] of cur.lines) b = window.dmgApply(b, nm[id], -lv);
      let sum = 0;
      const rec = (g, k, p) => {
        if (k === r.K) { let t = b; mine.forEach((id, i) => { t = window.dmgApply(t, nm[id], 1 + g[i]); }); sum += (window.dmgModel(t) / d0 - 1) * p; return; }
        const open = g.map((x, i) => x < 3 ? i : -1).filter(i => i >= 0);
        for (const i of open) { const h = g.slice(); h[i]++; rec(h, k + 1, p / open.length); }
      };
      rec([0, 0, 0, 0], 0, 1);
      const n = A.states(4, r.K, 3).length;
      return r.fixed && r.res.n === n && near(r.res.avg, sum, 1e-9) && r.res.pUp > 0 && r.res.pUp < 1 && r.res.pUp + r.res.pDown + r.res.pSame > 0.999999 ? true : 'cases ' + r.res.n + ' (want ' + n + '), average ' + r.res.avg + ' vs ' + sum + ', chance of a gain ' + r.res.pUp;
    })],
    ['Arcana compare: fewer than 4 ticked lines, or lines from another card, count as any lines', () => arc(A => {
      const m = A.pool('Mirror', 'Gladiator'), b = A.pool('Bell', 'Gladiator');
      state.ui.arcCmp.known = m.slice(0, 3); const r1 = A.run();
      state.ui.arcCmp.known = b.slice(0, 4); const r2 = A.run();
      return !r1.fixed && !r2.fixed && r1.res.n === r2.res.n ? true : 'fixed ' + !!r1.fixed + ', ' + !!r2.fixed;
    })],
    ['Arcana compare: worst case, median, average and best case are in order', () => arc(A => {
      const s = A.run().res; return s.worst.g <= s.median + 1e-12 && s.median <= s.best.g + 1e-12 && s.worst.g <= s.avg + 1e-12 && s.avg <= s.best.g + 1e-12 && s.pUp >= 0 && s.pUp <= 1 ? true : JSON.stringify([s.worst.g, s.median, s.avg, s.best.g, s.pUp]);
    })],
    ['Arcana compare: a new card of a lower grade gives less stat, the set bonus follows the 5 sets', () => arc(A => {
      state.ui.arcCmp.newGrade = 'Rare'; const a = A.run();
      state.ui.arcCmp = Object.assign(state.ui.arcCmp, { newGrade: '', newSet: 'Vigor', sets: { Chalice: 'Vigor', Parchment: 'Vigor', Compass: 'Vigor', Bell: 'Magic', Mirror: 'Magic' } }); const b = A.run();
      return near(a.newFx[0][1], 1.7) && A.setBonus(2, true) === 60 && A.setBonus(4, true) === 210 && A.setBonus(4, false) === 150 && b.vc0 === 3 && b.vc1 === 4 && b.pveDelta === 150 ? true : 'new stat ' + JSON.stringify(a.newFx) + ', Vigor cards ' + b.vc0 + ' to ' + b.vc1 + ', PvE Attack ' + b.pveDelta;
    })],
    ['Arcana compare: the panel shows the worst, average and best case and the line pickers', () => arc(A => {
      const h = A.html(); return /worst case/.test(h) && /best case/.test(h) && /data-acmpline/.test(h) && /Expected damage change/.test(h) ? true : 'Got: ' + h.slice(0, 160);
    })],
    ['Arcana tab: the comparison is above the odds and both sections collapse', () => {
      const host = document.getElementById('pArc'); if (!host || typeof window.arcCmpRender !== 'function') SKIP('Arcana tab not loaded');
      window.arcCmpRender();
      const secs = [...host.children].filter(e => e.tagName === 'SECTION'), ids = secs.map(s => s.id), d = secs.map(s => !!s.querySelector('details'));
      return ids[0] === 'acmpsec' && ids[1] === 'acoddssec' && d.every(Boolean) ? true : 'Order ' + ids.join(', ') + ', collapsible ' + d.join(', ');
    }],
    // ---- Genus tab checks
    ['Genus: an Analysis costs what the game says (0 to 8 locked lines)', () => {
      if (!window.__genus) SKIP('Genus tab not loaded');
      const G = window.__genus, want = [[36, 9000], [40, 10000], [44, 11000], [60, 15000], [96, 24000], [172, 43000], [248, 62000], [324, 81000], [400, 100000]], bad = [];
      want.forEach(([c, k], n) => { const x = G.cost(n); if (x.c !== c || x.k !== k) bad.push(n + ' locked gave ' + x.c + ' C / ' + x.k); });
      return bad.length ? bad.join('; ') : true;
    }],
    ['Genus: the grade odds add up to 100% and every line pool to 10,000', () => {
      if (!window.__genus) SKIP('Genus tab not loaded');
      const G = window.__genus, bad = []; if (!near(G.ODDS.reduce((a, b) => a + b, 0), 1, 1e-9)) bad.push('grade odds');
      for (const b of G.BOARDS) for (let s = 1; s <= 9; s++) for (let g = 1; g <= 5; g++) { const sum = G.poolOf(b, s, g).reduce((a, l) => a + l[3], 0); if (Math.abs(sum - 10000) > 20) bad.push(b + ' slot ' + s + ' grade ' + g + ' = ' + sum); }
      return bad.length ? bad.slice(0, 5).join('; ') : true;
    }],
    ['Genus: more of a line never lowers damage, and taking a line off and putting it back changes nothing', () => {
      if (!window.__genus) SKIP('Genus tab not loaded'); need('dmgSheet', 'dmgModel');
      const G = window.__genus, s = window.dmgSheet(), d0 = window.dmgModel(s), bad = [];
      for (const [stat, d] of Object.entries(G.DEF)) {
        if (!G.modeled(d)) continue;
        const a = window.dmgModel(G.applyLine(s, d, 10)), b = window.dmgModel(G.applyLine(s, d, 20)), back = window.dmgModel(G.applyLine(G.applyLine(s, d, -15), d, 15));
        if (!(b >= a - 1e-9 && a >= d0 - 1e-9)) bad.push(d.label + ' lowers damage'); if (!near(back, d0, 1e-9)) bad.push(d.label + ' is not undone');
      }
      return bad.length ? bad.join('; ') : true;
    }],
    ['Genus: the lines of your boards are recognised (needs a loaded character with Genus data)', () => {
      if (!window.__genus) SKIP('Genus tab not loaded'); if (!state.char || !state.char.genus || !state.char.genus.length) SKIP('load your characters.json again (Character tab) so the Genus boards are stored');
      const G = window.__genus, bs = G.boardsOf(), bad = [];
      for (const b of Object.keys(bs)) for (const L of bs[b].lines) if (!L.stat) bad.push(G.BNAME[b] + ' slot ' + L.slot + ' (option ' + L.option + ', ' + L.value + ')');
      if (bad.length) throw { warn: 'Not recognised: ' + bad.join(', ') };
      return Object.keys(bs).length ? true : 'No boards found';
    }],
    ['Genus: Accuracy and PvE Accuracy lines go into the sheet\'s Accuracy fields, Penetration is ignored', () => {
      if (!window.__genus) SKIP('Genus tab not loaded'); need('dmgSheet');
      const G = window.__genus, s = window.dmgSheet(), a = G.applyLine(s, G.DEF.Accuracy, 30), p = G.applyLine(s, G.DEF.PvEAccuracy, 40), d = G.applyLine(s, G.DEF.DefensePierce, 100);
      return near(a.acc, (+s.acc || 0) + 30) && near(p.accPve, (+s.accPve || 0) + 40) && d === s && !G.modeled(G.DEF.DefensePierce) ? true : 'acc ' + a.acc + ', accPve ' + p.accPve + ', Penetration changed the sheet: ' + (d !== s);
    }],
    ['Genus: the expected Analyses are 1 / the chance, and the cost is Analyses times the price', () => {
      if (!window.__genus) SKIP('Genus tab not loaded'); if (!state.char || !state.char.genus || !state.char.genus.length) SKIP('load your characters.json again (Character tab)'); need('dmgSheet', 'dmgModel');
      const r = window.__genus.run(); if (!r) SKIP('no complete board found');
      if (!(r.p > 0)) return true;
      return near(r.tries * r.p, 1, 1e-9) && r.q50 < r.tries * 1.0001 + 1 && r.q90 > r.q50 && r.cs.c === 4 * r.unl.length + [0, 8, 16, 36, 76, 156, 236, 316, 396][9 - r.unl.length] ? true : 'Analyses ' + r.tries + ', chance ' + r.p + ', price ' + JSON.stringify(r.cs);
    }],
    ['Genus: the tab shows the price of an Analysis and the expected cost', () => {
      if (!window.__genus) SKIP('Genus tab not loaded'); if (!state.char || !state.char.genus || !state.char.genus.length) SKIP('load your characters.json again (Character tab)'); need('dmgSheet', 'dmgModel');
      const h = window.__genus.html(); return /One Analysis costs/.test(h) && /data-gtarget/.test(h) && /data-gopen/.test(h) ? true : 'Got: ' + h.slice(0, 160);
    }],
    ['Genus tab: the Genus button sits in the Upgrades menu', () => {
      if (!document.getElementById('tabG')) SKIP('Genus tab not loaded');
      const b = document.getElementById('tabG'); return b.closest('.tabgrp') || b.classList.contains('tg-hide') || document.querySelector('.tabgrp[data-grp="upg"] [data-for="tabG"]') ? true : 'The Genus button is not in the Upgrades menu (26-tab-groups.js)';
    }],
    // ---- bound items in the Planner
    ['Planner: a "(Bound)" item counts as owned, together with the plain item', () => {
      if (typeof compute !== 'function' || typeof pack === 'undefined' || typeof effInv !== 'function') SKIP('planner not found');
      const keep = state.inv, f = Object.keys(pack.families)[0], R = recipes(f);
      try {
        const k = R[0].inputs.map(x => x[0]).find(n => n !== E && !info(n)), last = R.length - 1; if (!k) SKIP('no plain material found');
        const used = inv => { state.inv = inv; return compute(f, -1, last, 100, 'none').ownUsed[k] || 0; };
        const a = used({}), b = used({ [k + ' (Bound)']: 5 }), c = used({ [k]: 2, [k + ' (Bound)']: 3 });
        return a === 0 && b === 5 && c === 5 ? true : 'none ' + a + ', bound 5 gave ' + b + ', 2 plain + 3 bound gave ' + c;
      } finally { state.inv = keep; }
    }],
    ['Character page: the Accuracy and Critical Hit badges match the damage sheet and turn green or red against the target', () => {
      if (typeof window.__ccResist !== 'function' || typeof dmgSheet !== 'function' || !state.char) SKIP('no character loaded');
      const r = window.__ccResist(); if (!r.length) SKIP('stats not entered');
      const s = dmgSheet(), b = dmgBuffed(s), back = s.side === 'back', acc = dmgAccTotal(s), crit = b.crit + (back ? b.backCrit : b.frontCrit);
      const el = k => document.querySelector('#pChar .cc-stat[data-res="' + k + '"]');
      const a = el('acc'), c = el('crit'); if (!a || !c) return 'the badges are not in the character header';
      const want = (v, n) => v >= n ? 'ok' : 'bad';
      if (!a.classList.contains(want(acc, +s.accReq || 0))) return 'Accuracy badge has the wrong colour';
      if (!c.classList.contains(want(crit, +s.critResist || 0))) return 'Critical Hit badge has the wrong colour';
      const num = n => +n.querySelector('b').textContent.replace(/,/g, '');
      return num(a) === Math.round(acc) && num(c) === Math.round(crit) ? true : 'badge numbers ' + num(a) + ' / ' + num(c) + ' differ from ' + Math.round(acc) + ' / ' + Math.round(crit);
    }],
    ['Each stat line changes exactly its own field by the value (no double counting)', () => {
      need('dmgApplyBase'); const s = base(), bad = [];
      for (const [name, f] of Object.entries(FIELD)) {
        const d = (window.dmgApplyBase(s, name, 10)[f] || 0) - (s[f] || 0);
        if (!near(d, 10, 1e-9)) bad.push(name + ' gave ' + Math.round(d * 1e6) / 1e6 + ' instead of 10');
      }
      return bad.length ? bad.join('; ') : true;
    }],
    ['Removing a line (negative value) undoes it exactly', () => {
      need('dmgApplyBase'); const s = base(), bad = [];
      for (const [name, f] of Object.entries(FIELD)) {
        const t = window.dmgApplyBase(window.dmgApplyBase(s, name, 25), name, -25);
        if (!near(t[f] || 0, s[f] || 0, 1e-9)) bad.push(name);
      }
      return bad.length ? 'Not undone: ' + bad.join(', ') : true;
    }],
    ['Applying a line does not change the original sheet', () => {
      need('dmgApplyBase'); const s = base(), snap = JSON.stringify(s);
      for (const name of Object.keys(FIELD)) window.dmgApplyBase(s, name, 10);
      return JSON.stringify(s) === snap ? true : 'The input sheet was modified';
    }],
    ['The model returns a finite positive number for the default sheet', () => {
      need('dmgModelBase'); const s = base(), v = M(s);
      if (Number.isFinite(v) && v > 0) return true;
      const m = missing(s);
      return 'Got ' + v + (m.length ? '. Fields missing from the test sheet: ' + m.join(', ') : '');
    }],
    ['More of any damage stat never lowers damage', () => {
      need('dmgModelBase', 'dmgApplyBase'); const s = base(), b = M(s);
      if (!Number.isFinite(b)) SKIP('model did not return a number'); const bad = [];
      for (const name of Object.keys(FIELD)) { if (name === 'Combat Speed') continue; const v = M(window.dmgApplyBase(s, name, 10)); if (!(v >= b - 1e-9)) bad.push(name); }
      return bad.length ? 'Damage went down for: ' + bad.join(', ') : true;
    }],
    ['Critical Attack is flat: the same extra damage whatever your Attack and Damage Boost are', () => {
      need('dmgModelBase'); const s1 = critBase(), s2 = { ...critBase(), atk: 3600, db: 40, cdb: 30 };
      const d = s => M({ ...s, critAtk: s.critAtk + 10 }) - M(s), d1 = d(s1), d2 = d(s2);
      if (!Number.isFinite(d1) || !Number.isFinite(d2)) SKIP('model did not return a number');
      if (!(d1 > 0)) return 'Critical Attack added nothing (' + d1 + ')';
      return near(d1, d2) ? true : 'Extra damage differs: ' + d1 + ' vs ' + d2;
    }],
    ['Critical Attack scales in a straight line (20 gives double of 10)', () => {
      need('dmgModelBase'); const s = critBase(), b = M(s), d10 = M({ ...s, critAtk: s.critAtk + 10 }) - b, d20 = M({ ...s, critAtk: s.critAtk + 20 }) - b;
      if (!Number.isFinite(d10)) SKIP('model did not return a number');
      return near(d20, 2 * d10) ? true : '10 gave ' + d10 + ' but 20 gave ' + d20;
    }],
    ['Critical Attack adds nothing when you cannot crit at all', () => {
      need('dmgModelBase'); const s = { ...base(), crit: 0, frontCrit: 0, backCrit: 0, critResist: 99999, gcG: 0 };
      const d = M({ ...s, critAtk: s.critAtk + 100 }) - M(s);
      if (!Number.isFinite(d)) SKIP('model did not return a number');
      return Math.abs(d) < 1e-9 ? true : 'Still added ' + d;
    }],
    ['Page title, version label and APP_VERSION agree', () => {
      if (typeof APP_VERSION === 'undefined') SKIP('APP_VERSION not found');
      const v = String(APP_VERSION), el = document.getElementById('ver'), bad = [];
      if (!document.title.includes(v)) bad.push('title is "' + document.title + '"');
      if (el && el.textContent.trim() !== v) bad.push('label shows ' + el.textContent.trim());
      return bad.length ? 'Version ' + v + ' but ' + bad.join(', ') + '. Rebuild calculator.html, then reload.' : true;
    }],
    ['Every patch reports that it applied', () => {
      const bad = [];
      for (const k of Object.getOwnPropertyNames(window)) { if (!/V\d+$/.test(k)) continue; let v; try { v = window[k]; } catch (e) { continue; } if (typeof v === 'string') bad.push(k + ': ' + v); }
      return bad.length ? bad.join('; ') : true;
    }],
    ['Saved settings in the browser are readable', () => {
      const bad = [];
      for (const k of ['aion9', 'aion2v12rank', 'aion2v1soultrack', 'aion2v1pricehist', 'aion2v1budget']) { const raw = localStorage.getItem(k); if (raw == null) continue; try { JSON.parse(raw); } catch (e) { bad.push(k); } }
      return bad.length ? 'Unreadable: ' + bad.join(', ') : true;
    }],
    ['Budget amounts understand K, M and B', () => {
      if (!window.__bf || !window.__bf.parseAmount) SKIP('budget filter not loaded'); const p = window.__bf.parseAmount, bad = [];
      for (const [s, v] of [['100K', 1e5], ['1.7M', 1.7e6], ['1,7M', 1.7e6], ['2B', 2e9], ['1,500,000', 1.5e6], ['', 0]]) if (p(s) !== v) bad.push(s + ' gave ' + p(s));
      if (!Number.isNaN(p('abc'))) bad.push('abc was accepted');
      return bad.length ? bad.join('; ') : true;
    }],
    ['Soulbind pools add up to about 100%', () => {
      const sp = typeof soulPools === 'function' ? soulPools : (typeof window.soulPools === 'function' ? window.soulPools : null);
      if (!sp) SKIP('soulPools not found');
      const pools = sp(), bad = [];
      for (const [slot, arr] of Object.entries(pools)) {
        if (!Array.isArray(arr)) continue;
        const sum = arr.reduce((a, p) => a + (parseFloat(String(p[1]).replace(',', '.')) || 0), 0);
        if (Math.abs(sum - 100) > 0.5) bad.push(slot + ' = ' + Math.round(sum * 100) / 100 + '%');
      }
      if (bad.length) throw { warn: bad.join('; ') };
      return true;
    }],
    ['Price snapshot: a listed item gets its price, an unlisted one gets none', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001), row(x.B, null, 9000002)], [x.A, x.B], x.sid);
      const c = state.caches[x.sid];
      return c && c[x.A] && c[x.A].price === 1000 && c[x.B] && c[x.B].price == null ? true : 'Got ' + JSON.stringify([c && c[x.A] && c[x.A].price, c && c[x.B] && c[x.B].price]);
    })],
    ['Price snapshot: the previous price is kept when the price changes', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001)], [x.A], x.sid);
      window.applySnapshot([row(x.A, 800, 9000001)], [x.A], x.sid);
      const p1 = state.caches[x.sid][x.A].prev;
      window.applySnapshot([row(x.A, 800, 9000001)], [x.A], x.sid);
      const c = state.caches[x.sid][x.A];
      return c.price === 800 && p1 === 1000 && c.prev === 1000 ? true : 'price ' + c.price + ', previous after change ' + p1 + ', previous after a repeat ' + c.prev;
    })],
    ['Price snapshot: an item that becomes unlisted keeps its last known price', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001)], [x.A], x.sid);
      window.applySnapshot([row(x.A, null, 9000001)], [x.A], x.sid);
      const c = state.caches[x.sid][x.A];
      return c.price == null && c.lastPrice === 1000 ? true : 'price ' + c.price + ', last known ' + c.lastPrice;
    })],
    ['Price snapshot: a Questlog snapshot stores every item, not only the ones asked for', () => pipe(x => {
      const items = [row(x.A, 1000, 9000001), row(x.B, 500, 9000002)]; items.__ql = true;
      window.applySnapshot(items, [x.A], x.sid);
      const c = state.caches[x.sid];
      return c[x.B] && c[x.B].price === 500 ? true : 'The second item was not stored';
    })],
    ['Price snapshot: Amplify Stone prices are always stored', () => pipe(x => {
      window.applySnapshot([row(x.A, 1000, 9000001), row(x.AMP, 70000, 9000003)], [x.A], x.sid);
      const c = state.caches[x.sid];
      return c[x.AMP] && c[x.AMP].price === 70000 ? true : 'The Amplify Stone was not stored';
    })],
    ['Price snapshot: World Market prices go to the World Market cache', () => pipe(x => {
      const items = [row(x.A, 1000, 9000001)]; items.__world = { sid: x.wid, items: [row(x.A, 900, 9000001)] };
      window.applySnapshot(items, [x.A], x.sid);
      const s = state.caches[x.sid] && state.caches[x.sid][x.A], w = state.caches[x.wid] && state.caches[x.wid][x.A];
      return s && s.price === 1000 && w && w.price === 900 ? true : 'server ' + (s && s.price) + ', World Market ' + (w && w.price);
    })],
    ['Price snapshot: a failed World Market part keeps the server prices and reports the error', () => pipe(x => {
      const items = [row(x.A, 1000, 9000001)]; items.__worldErr = 'test error';
      window.applySnapshot(items, [x.A], x.sid);
      const ok = state.caches[x.sid][x.A].price === 1000 && window.__qlWorldErr === 'test error';
      window.__qlWorldErr = null;
      return ok ? true : 'The server price or the error message is missing';
    })],
    ['Price history: saves the server price and the World Market price', () => {
      if (typeof window.__histGet !== 'function') SKIP('price history not loaded');
      return pipe(x => {
        const items = [row(x.A, 1000, 9000001)]; items.__world = { sid: x.wid, items: [row(x.A, 900, 9000001)] };
        window.applySnapshot(items, [x.A], x.sid);
        const s = window.__histGet(x.sid, x.A), w = window.__histGet(x.wid, x.A);
        return s.length === 1 && s[0][1] === 1000 && w.length === 1 && w[0][1] === 900 ? true : 'server points ' + s.length + ', World Market points ' + w.length;
      });
    }],
    ['Price history: adds a point only when the price changes', () => {
      if (typeof window.__histGet !== 'function') SKIP('price history not loaded');
      return pipe(x => {
        for (const p of [1000, 1000, 800]) window.applySnapshot([row(x.A, p, 9000001)], [x.A], x.sid);
        const h = window.__histGet(x.sid, x.A);
        return h.length === 2 && h[0][1] === 1000 && h[1][1] === 800 ? true : 'points: ' + JSON.stringify(h.map(p => p[1]));
      });
    }],
    ['Good-deal marker: a 30% drop after days at the old price is flagged', () => {
      if (typeof window.__dealCalc !== 'function') SKIP('good-deal marker not loaded');
      const D = 864e5, N = Date.now(), r = window.__dealCalc([[N - 6 * D, 1000, N - 2 * D], [N - D, 700, N - 36e5]], 700, N, 20);
      return r && Math.round(r.drop) === 30 ? true : 'Got ' + JSON.stringify(r);
    }],
    ['Good-deal marker: a 15% drop is not flagged at a 20% threshold', () => {
      if (typeof window.__dealCalc !== 'function') SKIP('good-deal marker not loaded');
      const D = 864e5, N = Date.now();
      return window.__dealCalc([[N - 6 * D, 1000, N - 2 * D], [N - D, 850, N - 36e5]], 850, N, 20) === null ? true : 'A 15% drop was flagged';
    }],
    ['Good-deal marker: needs a day of earlier history and a fetch in the last 24 hours', () => {
      if (typeof window.__dealCalc !== 'function') SKIP('good-deal marker not loaded');
      const D = 864e5, H = 36e5, N = Date.now(), bad = [];
      if (window.__dealCalc([[N - 20 * H, 1000, N], [N - H, 600, N - H]], 600, N, 20) !== null) bad.push('less than a day of history was accepted');
      if (window.__dealCalc([[N - 6 * D, 1000, N], [N - 2 * D, 600, N - 30 * H]], 600, N, 20) !== null) bad.push('a stale price was accepted');
      if (window.__dealCalc([[N - 6 * D, 600, N]], 600, N, 20) !== null) bad.push('a single point was accepted');
      if (window.__dealCalc([[N - 6 * D, 1000, N - 2 * D], [N - D, 700, N - H]], 650, N, 20) !== null) bad.push('a price that differs from the last saved point was accepted');
      return bad.length ? bad.join('; ') : true;
    }],
    ['World Market merge: the cheaper side wins and says where it comes from', () => mrg(x => {
      x.put(x.A, { price: 1000, label: 'a' }, { price: 900, label: 'b' });
      const a = cache()[x.A]; if (!(a.price === 900 && a.src === 'Global Market' && /^@GM\|1000\|b$/.test(a.label))) return 'World Market cheaper: ' + JSON.stringify(a);
      x.put(x.A, { price: 800, label: 'a' }, { price: 900, label: 'b' });
      const b = cache()[x.A]; return b.price === 800 && b.src === 'Server' && /^@SV\|900\|a$/.test(b.label) ? true : 'Server cheaper: ' + JSON.stringify(b);
    })],
    ['World Market merge: an item that is only listed on one side is shown with its source', () => mrg(x => {
      x.put(x.A, null, { price: 300, label: 'b' });
      const a = cache()[x.A]; return a && a.price === 300 && a.src === 'Global Market' ? true : 'Got ' + JSON.stringify(a);
    })],
    ['World Market merge: a manual price is never replaced', () => mrg(x => {
      x.put(x.A, { price: 5, label: 'Manual override' }, { price: 1, label: 'b' });
      const a = cache()[x.A]; return a.price === 5 ? true : 'Got ' + a.price;
    })],
    ['World Market merge: finished dishes you sell keep your server price', () => mrg(x => {
      if (typeof COOK === 'undefined' || !COOK.length) SKIP('no cooking recipes');
      x.put(COOK[0].name, { price: 1000, label: 'a' }, { price: 900, label: 'b' });
      const a = cache()[COOK[0].name]; return a.price === 1000 ? true : 'Got ' + a.price;
    })],
    ['World Market merge: switching it off uses your server price only', () => mrg(x => {
      x.put(x.A, { price: 1000, label: 'a' }, { price: 900, label: 'b' }); state.ui.useWorld = false;
      const a = cache()[x.A]; return a.price === 1000 && !a.src ? true : 'Got ' + JSON.stringify(a);
    })],
    ['World Market merge: the price label explains where the price comes from', () => {
      need('readable'); const t = window.readable('@GM|1000|2026-01-01T00:00:00.000Z \u00b7 3 listings'), u = window.readable('@SV||');
      return /^Global Market \(server: 1,000\)\n/.test(t) && /^Server \(only listed here\)\n/.test(u) ? true : 'Got ' + JSON.stringify([t, u]);
    }],
    ['World Market merge: Owned Materials shows your server price, not the cheaper World Market price', () => mrg(x => {
      if (typeof window.renderOwned !== 'function' || !document.getElementById('otable')) SKIP('Owned Materials not found');
      x.put(x.A, { price: 1000, label: 'a' }, { price: 900, label: 'b' });
      const had = catalog.has(x.A), inv = state.inv[x.A]; catalog.set(x.A, { name: x.A, item_key: 9000001 }); state.inv[x.A] = 3;
      try {
        window.renderOwned();
        const tr = [...document.querySelectorAll('#otable tr')].find(r => r.children[0] && r.children[0].textContent.trim() === x.A);
        if (!tr) return 'The test item has no row in Owned Materials';
        const cell = tr.children[3].textContent.trim();
        return cell === '1,000' ? true : 'The unit price shows ' + cell + ' instead of 1,000';
      } finally {
        if (inv === undefined) delete state.inv[x.A]; else state.inv[x.A] = inv; if (!had) catalog.delete(x.A); window.renderOwned();
      }
    })],
    ['Refresh status: says how old the prices are once they are over 24 hours old', () => rr(x => {
      const fresh = x.set({ ok: true, lastAttempt: x.iso(2), lastSuccess: x.iso(2), counts: {} }).textContent;
      if (/Prices are/.test(fresh)) return 'A fresh refresh was reported as old';
      const a = x.set({ ok: true, lastAttempt: x.iso(30), lastSuccess: x.iso(30), counts: {} }).innerHTML;
      if (!/class="warn">Prices are 30 hours old/.test(a)) return '30 hours old: ' + a.slice(-200);
      const b = x.set({ ok: true, lastAttempt: x.iso(80), lastSuccess: x.iso(80), counts: {} }).innerHTML;
      return /class="bad">Prices are 3 days old/.test(b) ? true : '80 hours old: ' + b.slice(-200);
    })],
    ['Refresh status: lists items that lost their listing with their last known price', () => rr(x => {
      state.caches[x.sid]['Zz Refresh Item'] = { price: null, lastPrice: 1234, lastSeen: x.iso(2), label: 'Unlisted / unavailable' };
      const t = x.set({ ok: true, lastAttempt: x.iso(1), lastSuccess: x.iso(1), counts: {} }).textContent;
      return /1 item has no current listing/.test(t) && /Zz Refresh Item 1,234 \(2 hours ago\)/.test(t) ? true : 'Got: ' + t.slice(-250);
    })],
    ['Refresh status: shows nothing extra while a refresh is running', () => rr(x => {
      state.caches[x.sid]['Zz Refresh Item'] = { price: null, lastPrice: 1234, lastSeen: x.iso(2) };
      const t = x.set({ pending: true, lastSuccess: x.iso(40) }).textContent;
      return /Refreshing/.test(t) && !/Prices are|no current listing/.test(t) ? true : 'Got: ' + t.slice(-250);
    })],
    ['Owned items that are not in any recipe still appear in the material list', () => {
      need('allMaterials'); state.inv['Zz Inv Item'] = 1;
      try { const m = window.allMaterials(); return m.get('Zz Inv Item') === 'Other' ? true : 'Got ' + m.get('Zz Inv Item'); }
      finally { delete state.inv['Zz Inv Item']; }
    }],
    ['Splendent Prices: the recipe-based table is the one that is shown', () => {
      if (!window.__recipes || !document.getElementById('ctable')) SKIP('recipes not loaded');
      window.renderCrafts(); const t = document.getElementById('ctable').textContent;
      return /Craft cost \(expected\)/.test(t) && /If materials bought at market/.test(t) ? true : 'A different table is shown: ' + t.slice(0, 120);
    }],
    ['Cooking: the game-data table is the one that is shown', () => {
      if (window.__gamedataV1 !== 1 || !document.getElementById('ktable')) SKIP('game data not loaded');
      window.renderCook(); const t = document.getElementById('ktable').textContent;
      return /Dishes per attempt/.test(t) ? true : 'A different table is shown: ' + t.slice(0, 120);
    }],
    ['Damage panel: the stats loader and the attack check are part of the panel', () => dp(h => /id="dmgpastebox"/.test(h) && /id="dmgattackcheck"/.test(h) ? true : 'Missing: ' + ['dmgpastebox', 'dmgattackcheck'].filter(i => h.indexOf('id="' + i + '"') < 0).join(', '))],
    ['Damage panel: the rank list and the worth table are collapsible', () => dp(h => /id="dmgrankwrap"/.test(h) && /id="dmgworth"/.test(h) ? true : 'Missing: ' + ['dmgrankwrap', 'dmgworth'].filter(i => h.indexOf('id="' + i + '"') < 0).join(', '))],
    ['Damage panel: "Set my current lines" is collapsible', () => dp(h => /id="dmgovwrap"/.test(h) ? true : 'dmgovwrap is missing')],
    ['Damage panel: the buffs and food panel is inside the damage box', () => dp(h => { const i = h.indexOf('id="buffbox"'), j = h.lastIndexOf('</details>'); return i > h.indexOf('id="dmgbox"') && i < j ? true : 'buffbox position ' + i + ', box end ' + j; })],
    ['Damage panel: the passive rows can be edited', () => dp(h => {
      if (typeof dmgPassiveNames !== 'function' || !dmgPassiveNames().size) SKIP('this class has no passives');
      return /data-pv="/.test(h) ? true : 'No editable passive row found';
    })],
    ['Damage panel: every part is wired up (buttons and toggles respond)', () => {
      need('dmgWire'); if (!state.char || !document.getElementById('cresult')) SKIP('load a character first (Character tab)');
      const box = document.getElementById('cresult'), bad = [];
      for (const [sel, what] of [['#dmgpastego', 'Apply pasted stats'], ['#dmgloadjson', 'Load characters.json'], ['#dmgranktoggle', 'rank toggle']]) { const el = box.querySelector(sel); if (el && !el.onclick) bad.push(what); }
      const w = box.querySelector('#dmgworth'); if (w && !w.ontoggle) bad.push('worth table toggle');
      return bad.length ? 'Not wired: ' + bad.join(', ') : true;
    }],
    ['characters.json: a file without your character gives the "not found" message and a hint where to load another one', () => jsn(() => {
      const r = String(window.dmgApplyJson(JSON.stringify({ characters: { '1:1': { name: 'Zz Nobody' }, '2:1': { name: 'Zz Nobody Two' } } })));
      return /was not found in the file/.test(r) && /use "Load characters\.json" at the top of this page\.$/.test(r) ? true : 'Got: ' + r.slice(-200);
    })],
    ['characters.json: a file with no characters in it gives the "not found" message', () => jsn(() => {
      const r = String(window.dmgApplyJson(JSON.stringify({ characters: {} })));
      return /was not found in the file/.test(r) ? true : 'Got: ' + r.slice(-200);
    })],
    ['characters.json: Accuracy parts and Accuracy increase are filled in from the stats', () => jsn(() => {
      const c = { name: 'Zz Solo', class: 'gladiator', stats: [{ stat: 317, value: 1000 }, { stat: 31, value: 100 }, { stat: 33, value: 120 }, { stat: 318, value: 1000 }, { stat: 104, value: 250 }, { stat: 110, value: 30 }, { stat: 427, value: 1250 }] };
      const r = String(window.dmgApplyJson(JSON.stringify({ characters: { '1:1': c } }))), u = state.ui.dmg || {};
      const ok = u.acc === '1250' && u.accPve === '30' && u.acci === '12.5' && u.accParts && u.accParts.base === 1000 && u.accParts.bonus === 250;
      return ok ? true : 'acc ' + u.acc + ', pve ' + u.accPve + ', increase ' + u.acci + ', parts ' + JSON.stringify(u.accParts) + ' (message: ' + r.slice(0, 80) + ')';
    })],
    ['Character page: with no character the empty-state box is shown, once', () => {
      need('renderChar'); const box = document.getElementById('cresult'); if (!box || !state.char) SKIP('load a character first (Character tab)');
      const keep = state.char;
      try {
        state.char = null; window.renderChar(); const h = box.innerHTML;
        return /No character loaded yet/.test(h) && !/id="cjsonbox"/.test(h) && (h.match(/cc-empty/g) || []).length === 1 ? true : 'Got: ' + h.slice(0, 160);
      } finally { state.char = keep; window.renderChar(); }
    }],
    ['Character page: a loaded character is shown as the hero card with the stats box', () => {
      need('renderChar'); const box = document.getElementById('cresult'); if (!box || !state.char) SKIP('load a character first (Character tab)');
      window.renderChar(); const h = box.innerHTML;
      return /cc-hero/.test(h) && /id="dmgbox"/.test(h) && /cc-last/.test(h) ? true : 'Missing: ' + ['cc-hero', 'id="dmgbox"', 'cc-last'].filter(s => h.indexOf(s) < 0).join(', ');
    }],
    ['Damage model: the numbers are the same as in the saved baseline (run twice to save it first)', () => {
      need('dmgModelBase', 'dmgApplyBase', 'dmgSkillFactor', 'dmgModel', 'dmgApply', 'dmgSkillSteps');
      if (typeof DMG_SKILL_LIST === 'undefined' || typeof DMG_STEPS === 'undefined') SKIP('damage data not found');
      const cls = (state.char && state.char.profile && state.char.profile.className) || 'none', KEY = 'aion2_dmg_baseline';
      const R = x => Number.isFinite(x) ? +x.toPrecision(9) : String(x);
      const mk = o => { const s = { ...DMG_DEFAULT }; for (const k of ['ai', 'ab', 'chi', 'tol', 'critTol', 'gcG']) if (s[k] == null) s[k] = 0; for (const sk of DMG_SKILL_LIST) s[sk.k + '_l0'] = s[sk.k + '_lv']; return Object.assign(s, o); };
      const sheets = [mk({}), mk({ side: 'back' }), mk({ chi: 20, acci: 15, bAtk: 40, bCritRaw: 120, bAccRaw: 100 }), mk({ gcG: 0.3, gcR0: 1.2, crit: 1500 }), mk({ accReq: 2000, parry: 20, parryDmg: 60 }), mk({ atk: 3000, wdb: 40, critAtk: 300, cs: 80, csEff: 60 })];
      const s6 = mk({}); for (const sk of DMG_SKILL_LIST.filter(x => x.cls === cls).slice(0, 2)) { s6[sk.k + '_lv'] += 3; s6[sk.k + '_sh'] = 40; } sheets.push(s6);
      const names = ['Attack', 'Attack Bonus', 'Attack increase', 'Might', 'Weapon Damage Boost', 'Damage Boost', 'Critical Damage Boost', 'Critical Hit', 'Critical Attack', 'Front Attack', 'Back Attack', 'Double Chance', 'Perfect Chance', 'Multi-hit Chance', 'PvE Damage Boost', 'Front Attack Damage Boost', 'Back Attack Damage Boost', 'Combat Speed', 'Accuracy', 'Precision'].concat(window.dmgSkillSteps().map(x => x[0]));
      const out = [];
      for (const s of sheets) { out.push(R(window.dmgModelBase(s)), R(window.dmgSkillFactor(s)), R(window.dmgModel(s))); for (const n of names) out.push(R(window.dmgModel(window.dmgApply(s, n, 10)))); }
      let all = {}; try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { all = {}; }
      if (!all[cls]) { all[cls] = out; localStorage.setItem(KEY, JSON.stringify(all)); throw { warn: 'Baseline saved for class ' + cls + ' (' + out.length + ' numbers). Run Self-test again after the next change to compare. To accept an intended change: run localStorage.removeItem("aion2_dmg_baseline") in the console, then Self-test twice.' }; }
      const was = all[cls], bad = [];
      if (was.length !== out.length) return 'The baseline has ' + was.length + ' numbers, now ' + out.length + ' (class ' + cls + '). Clear the baseline if the change is intended.';
      for (let i = 0; i < out.length && bad.length < 4; i++) if (!Object.is(was[i], out[i])) bad.push('#' + i + ' was ' + was[i] + ', now ' + out[i]);
      return bad.length ? 'Damage numbers changed (class ' + cls + '): ' + bad.join('; ') : true;
    }],
    ['Fodder prices: with the World Market switched off only your server counts', () => fod(x => {
      x.set([['S1', 500], ['S2', 900]], [['W1', 300]]); state.ui.useWorld = false;
      const g = window.fodderGroups().All;
      return g && g.low.length === 2 && g.low[0][0] === 'S1' && !g.mix ? true : 'Got ' + JSON.stringify(g);
    })],
    ['Fodder prices: server and World Market are combined, cheapest first, with the source in each name', () => fod(x => {
      x.set([['S1', 500], ['S2', 900]], [['W1', 300], ['W2', 700]]);
      const g = window.fodderGroups().All;
      const ok = g && g.low.map(l => l[0] + ':' + l[1]).join('|') === 'W1 (Global Market):300|S1 (Server):500|W2 (Global Market):700|S2 (Server):900' && g.n === 4 && g.used === 4 && g.avg === 600 && g.mix.Server === 2 && g.mix['Global Market'] === 2;
      return ok ? true : 'Got ' + JSON.stringify(g);
    })],
    ['Fodder prices: only the 10 cheapest of both sides are kept', () => fod(x => {
      const mk = (p, base) => Array.from({ length: 8 }, (_, i) => [p + i, base + i * 10]);
      x.set(mk('S', 100), mk('W', 105));
      const g = window.fodderGroups().All;
      return g && g.low.length === 10 && g.used === 10 && g.n === 16 && g.low.every((l, i, a) => !i || a[i - 1][1] <= l[1]) ? true : 'Got ' + JSON.stringify(g && { n: g.n, used: g.used, len: g.low.length });
    })],
    ['Fodder prices: a category only the World Market has is still offered', () => fod(x => {
      const f = state.fodder; f[x.srv] = { at: '', groups: {} }; f[x.wk] = { at: '', groups: { All: { n: 1, used: 1, avg: 300, low: [['W1', 300]] } } };
      const g = window.fodderGroups().All;
      return g && g.low.length === 1 && g.low[0][0] === 'W1 (Global Market)' && g.mix['Global Market'] === 1 && g.mix.Server === 0 ? true : 'Got ' + JSON.stringify(g);
    })],
    ['Fodder note: says where the fodder is bought from', () => fod(x => {
      need('fodderChoice'); if (typeof window.__qlFodderNote !== 'function') SKIP('fodder note not found');
      x.set([['S1', 500]], [['W1', 300]]); state.ui.fodderSrc = 'All';
      const t = window.__qlFodderNote();
      return /Fodder bought from: 1 on Server, 1 on Global Market \(of the 2 cheapest\)\. Cheapest: W1 \(Global Market\) 300/.test(t) ? true : 'Got ' + t;
    })],
    ['Amplify note: names the market the Amplify Stone comes from, or says it is your price', () => {
      if (typeof window.__qlAmpNote !== 'function') SKIP('amplify note not found');
      const a = window.__qlAmpNote({ ampName: 'Zz Stone' }, { amp: 0 }), b = window.__qlAmpNote({ ampName: 'Zz Stone' }, { amp: 5 }), c = window.__qlAmpNote({}, { amp: 0 });
      return a === 'Amplify Stone bought from: <b>Zz Stone</b><br>' && b === 'Amplify Stone: <b>your price</b><br>' && c === '' ? true : 'Got ' + JSON.stringify([a, b, c]);
    }]
  ];

  function run() {
    const res = [];
    for (const [name, fn] of tests) {
      try { const r = fn(); res.push(r === true ? { n: name, s: 'pass' } : { n: name, s: 'fail', m: String(r) }); }
      catch (e) { res.push(e && e.skip ? { n: name, s: 'skip', m: e.skip } : e && e.warn ? { n: name, s: 'warn', m: e.warn } : { n: name, s: 'fail', m: 'Error: ' + (e && e.message || e) }); }
    }
    return res;
  }
  window.runSelfTest = run;
  const report = res => {
    const c = k => res.filter(r => r.s === k).length;
    return 'Planner self-test, version ' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?') + ': ' + c('pass') + ' passed, ' + c('fail') + ' failed, ' + c('warn') + ' warnings, ' + c('skip') + ' skipped\n' +
      res.map(r => '[' + r.s.toUpperCase() + '] ' + r.n + (r.m ? ': ' + r.m : '')).join('\n');
  };

  const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = document.createElement('style');
  css.textContent = '#stBtn2{position:fixed;left:228px;bottom:12px;z-index:9998;background:#101925;color:#e8c577;border:1px solid #344155;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;opacity:.85}#stBtn2:hover{opacity:1;border-color:#e8c577}#stBtn2.bad{border-color:#ff6a5f;color:#ff8a80}' +
    '#stBox2{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}#stBox2[hidden]{display:none}' +
    '#stIn2{background:#141d2a;color:#e5eaf2;border:1px solid #344155;border-radius:14px;width:min(820px,94vw);max-height:88vh;overflow:auto;padding:16px 20px}#stIn2 h3{margin:0 0 6px;color:#e8c577}#stIn2 table{border-collapse:collapse;width:100%;font-size:12.5px}#stIn2 td{padding:4px 8px;border-bottom:1px solid #26344a;text-align:left;vertical-align:top}' +
    '#stIn2 .p{color:#8fd694}#stIn2 .f{color:#ff8a80;font-weight:700}#stIn2 .w{color:#ffc77a}#stIn2 .s{color:#aab6c9}';
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.id = 'stBtn2'; btn.type = 'button'; btn.textContent = 'Self-test';
  const box = document.createElement('div');
  box.id = 'stBox2'; box.hidden = true; box.innerHTML = '<div id="stIn2"></div>';
  document.body.appendChild(btn); document.body.appendChild(box);

  let last = [];
  function show() {
    last = run();
    const fails = last.filter(r => r.s === 'fail').length, label = { pass: 'PASS', fail: 'FAIL', warn: 'WARN', skip: 'SKIP' }, cls = { pass: 'p', fail: 'f', warn: 'w', skip: 's' };
    btn.className = fails ? 'bad' : '';
    box.firstChild.innerHTML = '<h3>Self-test</h3><div class="muted">' + esc2(report(last).split('\n')[0]) + '</div>' +
      '<table>' + last.map(r => '<tr><td class="' + cls[r.s] + '">' + label[r.s] + '</td><td>' + esc2(r.n) + (r.m ? '<div class="' + cls[r.s] + '">' + esc2(r.m) + '</div>' : '') + '</td></tr>').join('') + '</table>' +
      '<p class="muted">Skipped tests were not run because a part they need is not in this version. They are not failures. Press Copy report and paste it to get help with a failure.</p>' +
      '<div style="margin-top:12px;text-align:right"><button type="button" data-st2="run">Run again</button> <button type="button" data-st2="copy">Copy report</button> <button type="button" data-st2="close">Close</button></div>';
  }
  btn.onclick = () => { show(); box.hidden = false; };
  box.addEventListener('click', e => {
    const t = e.target;
    if (t === box) { box.hidden = true; return; }
    const a = t && t.dataset && t.dataset.st2;
    if (a === 'close') box.hidden = true;
    else if (a === 'run') show();
    else if (a === 'copy') { const txt = report(last); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { t.textContent = 'Copied'; }, () => prompt('Copy this report:', txt)); }
  });
  setTimeout(() => { try { const r = run(); console.log(report(r)); if (r.some(x => x.s === 'fail')) btn.className = 'bad'; } catch (e) { console.error(e); } }, 2500);
})();
