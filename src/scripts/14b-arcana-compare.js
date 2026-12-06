/*arcana-compare-v2*/
(function () {
  if (window.arcanaCompareV1) return;
  if (typeof state === 'undefined' || typeof dmgSheet !== 'function' || typeof dmgModel !== 'function' || typeof dmgApply !== 'function') { console.error('Arcana compare NOT applied: damage model not found'); window.arcanaCompareV1 = 'missing'; return; }
  window.arcanaCompareV1 = 1;

  const TYPES = ['Chalice', 'Parchment', 'Compass', 'Bell', 'Mirror'], COMPARE = ['Bell', 'Mirror'], SLOT_TYPE = { 41: 'Chalice', 42: 'Parchment', 43: 'Compass', 44: 'Bell', 45: 'Mirror' };
  // the 10 passives of each class, ids 71 to 80 in the tens place (names are in the same order as the ids)
  const PASSIVES = {"Assassin":[[13710000,"Heightened Sixth Sense"],[13720000,"Exploit Weakness"],[13730000,"Apply Poison"],[13740000,"Rear Smite"],[13750000,"Assault Stance"],[13760000,"Impact Hit"],[13770000,"Ambush Stance"],[13780000,"Defense Break"],[13790000,"Revitalization Contract"],[13800000,"Determination"]],"Chanter":[[18710000,"Blessing of Life"],[18720000,"Crossguard"],[18730000,"Protection Circle"],[18740000,"Inspiring Spell"],[18750000,"Attack Preparation"],[18760000,"Impact Hit"],[18770000,"Raging Spell"],[18780000,"Earth's Promise"],[18790000,"Survival Willpower"],[18800000,"Wind's Promise"]],"Cleric":[[17710000,"Warm Benediction"],[17720000,"Empyrean Lords' Benediction"],[17730000,"Empyrean Lord's Grace"],[17740000,"Healing Enhancement"],[17750000,"Immortal Veil"],[17760000,"Heal Block"],[17770000,"Prayer of Concentration"],[17780000,"Earth's Grace"],[17790000,"Survival Willpower"],[17800000,"Radiant Benediction"]],"Ranger":[[14710000,"Vigilant Eye"],[14720000,"Concentrated Fire"],[14730000,"Wind Vigor"],[14740000,"Focused Eye"],[14750000,"Hunter's Resolve"],[14760000,"Unyielding Resolve"],[14770000,"Rooting Eye"],[14780000,"Melee Fire"],[14790000,"Revitalization Contract"],[14800000,"Hunter's Soul"]],"Sorcerer":[[15710000,"Fire Mark"],[15720000,"Robe of Earth"],[15730000,"Cold Snap"],[15740000,"Robe of Flame"],[15750000,"Absorb Essence"],[15760000,"Grace of Resistance"],[15770000,"Robe of Cold"],[15780000,"Grace of Enhancement"],[15790000,"Revitalization Contract"],[15800000,"Vitality Evaporation"]],"Spiritmaster":[[16710000,"Spirit Strike"],[16720000,"Spirit Protection"],[16730000,"Spirit's Descent"],[16740000,"Corrode"],[16750000,"Spirit Revitalization"],[16760000,"Mental Focus"],[16770000,"Consecutive Countercurrent"],[16780000,"Spirit Communion"],[16790000,"Revitalization Contract"],[16800000,"Element Unification"]],"Templar":[[12710000,"Enhance Health"],[12720000,"Warding Shield"],[12730000,"Punishing Benediction"],[12740000,"Ironclad Defense"],[12750000,"Guarding Seal"],[12760000,"Impact Hit"],[12770000,"Insulting Roar"],[12780000,"Fury"],[12790000,"Survival Willpower"],[12800000,"Block Pain"]],"Gladiator":[[11710000,"Survival Stance"],[11720000,"Protection Armor"],[11730000,"Blood Absorption"],[11740000,"Identify Weakness"],[11750000,"Attack Preparation"],[11760000,"Impact Hit"],[11770000,"Destructive Impulse"],[11780000,"Experienced Counterstrike"],[11790000,"Survival Willpower"],[11800000,"Murderous Burst"]]};
  // Bell rolls the odd ones (71, 73, 75, 77, 79) and Mirror the even ones (72 to 80). Checked on aion2.gg for Gladiator; assumed for the other classes.
  const VIGOR = [[2, 60], [4, 150]];               // Primal Vigor: +60 PvE Attack with 2 cards, +150 with 4 (needs HP 70% or more)

  // What a card gives. The stat points are the grade's base plus 1 per card level, and every 10 points is 1% of each effect.
  // Each effect is [name, % per point, counted in damage]. Accuracy increase and Critical Hit increase are added to the sheet's own multipliers of the same name, which multiply the flat Accuracy and Critical Hit.
  const GRADES = { Common: 8, Rare: 12, Epic: 16, Unique: 20 }, GRADE_LIST = ['Common', 'Rare', 'Epic', 'Unique'];
  const CARD_STATS = {
    Chalice: { Vigor: { stat: 'Time', god: 'Siel', fx: [['Combat Speed', 0.1, true], ['Double Resist', 0.1, false]] }, Magic: { stat: 'Space', god: 'Israphel', fx: [['Move Speed', 0.1, false], ['Block', 0.1, false]] } },
    Parchment: { Vigor: { stat: 'Life', god: 'Yustiel', fx: [['HP', 0.1, false], ['Regeneration Activation Chance', 0.1, false]] }, Magic: { stat: 'Destiny', god: 'Marchutan', fx: [['MP', 0.1, false], ['Endurance Chance', 0.1, false]] } },
    Compass: { Vigor: { stat: 'Freedom', god: 'Vaizel', fx: [['Accuracy increase', 0.1, true], ['Evasion', 0.1, false]] }, Magic: { stat: 'Death', god: 'Triniel', fx: [['Critical Hit increase', 0.1, true], ['Regeneration Penetration', 0.1, false]] } },
    Bell: { Vigor: { stat: 'Justice', god: 'Nezekan', fx: [['Defense', 0.1, false], ['Perfect Chance', 0.1, true]] }, Magic: { stat: 'Destruction', god: 'Zikel', fx: [['Attack increase', 0.1, true], ['Perfect Resist', 0.1, false]] } },
    Mirror: { Vigor: { stat: 'Illusion', god: 'Kaisinel', fx: [['Cooldown Reduction', 0.1, false], ['Endurance Penetration', 0.1, false]] }, Magic: { stat: 'Wisdom', god: 'Lumiel', fx: [['Double Chance', 0.1, true], ['MP Cost Reduction', 0.1, false]] } }
  };
  // item ids look like 81 + type (01 to 05) + grade (0 Common to 3 Unique) + set (0001 Vigor, 0002 Magic). This is a guess from the ids, so the panel lets you correct it.
  function detect(item) {
    const m = /^81(0[1-5])(\d)(\d{4})$/.exec(String(item)); if (!m) return { grade: '', set: '' };
    return { grade: GRADE_LIST[+m[2]] || '', set: +m[3] === 1 ? 'Vigor' : +m[3] === 2 ? 'Magic' : '' };
  }
  // the stat points a card gives and the effects they turn into
  function fxFor(type, set, grade, level, manual) {
    const d = CARD_STATS[type] && CARD_STATS[type][set]; if (!d) return [];
    const pts = (GRADES[grade] || 0) + level, out = [];
    for (const [name, per, dmg] of d.fx) {
      if (!dmg) continue;
      if (per != null) out.push([name, pts * per]);
      else { const x = parseFloat(manual); if (Number.isFinite(x) && x !== 0) out.push([name, x]); }
    }
    return out;
  }
  const manualFx = (type, set) => { const d = CARD_STATS[type] && CARD_STATS[type][set]; return d ? d.fx.find(f => f[2] && f[1] == null) || null : null; };

  const cfg = () => { const u = (state.ui = state.ui || {}), c = (u.arcCmp = Object.assign({ type: 'Mirror', newSet: 'Magic', sets: {}, grades: {}, newGrade: '', ups: '', statCur: '', statNew: '', cum: true, known: [] }, u.arcCmp || {})); if (!c.sets || typeof c.sets !== 'object') c.sets = {}; if (!c.grades || typeof c.grades !== 'object') c.grades = {}; if (!Array.isArray(c.known)) c.known = []; return c; };
  const clsKey = () => { let c = state.char && state.char.profile && state.char.profile.className; if (c === 'Elementalist') c = 'Spiritmaster'; return PASSIVES[c] ? c : null; };
  const names = cl => { const o = {}; for (const [i, n] of PASSIVES[cl] || []) o[i] = n; return o; };
  const pool = (type, cl) => { const t = PASSIVES[cl]; if (!t || COMPARE.indexOf(type) < 0) return null; const odd = type === 'Bell'; return t.map(x => x[0]).filter(i => (((i / 10000) | 0) % 2 === 1) === odd); };
  // the equipped cards from characters.json: the first 4 entries are the lines at level 1 and later entries are level-ups, so a line's level is the sum of its entries
  function cards() {
    const out = {};
    for (const a of (state.char && state.char.arcana) || []) {
      const type = SLOT_TYPE[a.slot]; if (!type) continue;
      const lv = new Map(); for (const l of a.lines || []) lv.set(l.skill, (lv.get(l.skill) || 0) + (l.level || 1));
      const lines = [...lv], total = lines.reduce((s, x) => s + x[1], 0);
      out[type] = { type, slot: a.slot, item: a.item, enchant: a.enchant || 0, lines, ups: total - lines.length };
    }
    return out;
  }
  const effSets = (cs, c) => { const o = {}; for (const t of TYPES) o[t] = c.sets[t] || (cs[t] ? detect(cs[t].item).set : '') || ''; return o; };
  const gradeOf = (cs, c, type) => c.grades[type] || (cs[type] ? detect(cs[type].item).grade : '') || 'Unique';
  // every level-up goes to a random line that is not yet at its highest level
  function states(n, ups, maxG) {
    let cur = new Map([[new Array(n).fill(0).join(','), 1]]);
    for (let u = 0; u < ups; u++) {
      const nxt = new Map();
      for (const [key, p] of cur) {
        const g = key.split(',').map(Number), open = g.map((x, i) => x < maxG ? i : -1).filter(i => i >= 0);
        if (!open.length) { nxt.set(key, (nxt.get(key) || 0) + p); continue; }
        for (const i of open) { const h = g.slice(); h[i]++; const k2 = h.join(','); nxt.set(k2, (nxt.get(k2) || 0) + p / open.length); }
      }
      cur = nxt;
    }
    return [...cur].map(([k, p]) => [k.split(',').map(Number), p]);
  }
  function combos(arr, k) {
    const out = [], rec = (from, pick) => { if (pick.length === k) { out.push(pick.slice()); return; } for (let i = from; i < arr.length; i++) { pick.push(arr[i]); rec(i + 1, pick); pick.pop(); } };
    rec(0, []); return out;
  }
  const setBonus = (count, cum) => { let b = 0; for (const [n, v] of VIGOR) if (count >= n) b = cum ? b + v : v; return b; };
  const vigorCount = (sets, type, newSet) => { let n = 0; for (const t of TYPES) if ((t === type && newSet ? newSet : sets[t]) === 'Vigor') n++; return n; };

  // a card effect is added to the sheet: the two increase stats go straight into the sheet's multipliers, the rest through the damage model
  const INCREASE = { 'Accuracy increase': 'acci', 'Critical Hit increase': 'chi' };
  function applyFx(s, name, v) { const f = INCREASE[name]; return f ? Object.assign({}, s, { [f]: (+s[f] || 0) + v }) : dmgApply(s, name, v); }
  // gain(lines) = damage with that card instead of your current one, as a fraction of today's damage
  function makeEval(s0, curLines, nm, extra) {
    extra = extra || {};
    let base = s0;
    for (const [id, lv] of curLines) base = dmgApply(base, nm[id] || ('Skill ' + id), -lv);
    for (const [n, v] of extra.curFx || []) base = applyFx(base, n, -v);
    const d0 = dmgModel(s0), dBase = dmgModel(base);
    const gain = lines => {
      let t = base; for (const [id, lv] of lines) t = dmgApply(t, nm[id] || ('Skill ' + id), lv);
      for (const [n, v] of extra.newFx || []) t = applyFx(t, n, v);
      if (extra.pveDelta) t = Object.assign({}, t, { pveAtk: (t.pveAtk || 0) + extra.pveDelta });
      return dmgModel(t) / d0 - 1;
    };
    return { base, d0, dBase, gain, valueOf: (id, lv) => dmgModel(dmgApply(base, nm[id] || ('Skill ' + id), lv)) / dBase - 1 };
  }
  function summarize(list) {
    const a = list.slice().sort((x, y) => x.g - y.g);
    let tot = 0, avg = 0, up = 0, down = 0; for (const o of a) { tot += o.p; avg += o.p * o.g; if (o.g > 1e-9) up += o.p; else if (o.g < -1e-9) down += o.p; }
    let acc = 0, med = a[a.length - 1].g; for (const o of a) { acc += o.p; if (acc >= tot / 2 - 1e-12) { med = o.g; break; } }
    return { n: a.length, avg: avg / tot, worst: a[0], best: a[a.length - 1], median: med, pUp: up / tot, pDown: down / tot, pSame: 1 - (up + down) / tot };
  }
  // fixed = the 4 lines of the new card when you know them, otherwise every possible set of 4 lines from the pool
  function compare(P, K, ev, fixed) {
    const st = states(4, K, 3), subs = fixed && fixed.length === 4 ? [fixed] : combos(P, 4), w = 1 / subs.length, list = [];
    for (const sub of subs) for (const [g, p] of st) { const lines = sub.map((id, i) => [id, 1 + g[i]]); list.push({ g: ev.gain(lines), p: p * w, lines }); }
    return summarize(list);
  }
  function run() {
    const c = cfg(), cl = clsKey(), cs = cards(), card = cs[c.type];
    if (!cl || !card || COMPARE.indexOf(c.type) < 0) return null;
    const P = pool(c.type, cl), nm = names(cl), s0 = dmgSheet(), eff = effSets(cs, c);
    const curSet = eff[c.type] || '', allKnown = TYPES.every(t => eff[t]);
    const vc0 = vigorCount(eff, c.type, ''), vc1 = vigorCount(eff, c.type, c.newSet);
    const pveDelta = allKnown ? setBonus(vc1, c.cum) - setBonus(vc0, c.cum) : 0;
    const K = c.ups === '' || c.ups == null ? card.ups : Math.max(0, Math.min(5, Math.round(+c.ups) || 0));
    const curGrade = gradeOf(cs, c, c.type), newGrade = c.newGrade || curGrade;
    const curFx = fxFor(c.type, curSet, curGrade, card.ups, c.statCur), newFx = curSet ? fxFor(c.type, c.newSet, newGrade, K, c.statNew) : [];
    const known = (c.known || []).filter(id => P.indexOf(id) >= 0), fixed = known.length === 4 ? known : null;
    const ev = makeEval(s0, card.lines, nm, { pveDelta, curFx, newFx });
    return { c, cl, cs, card, P, nm, K, ev, res: compare(P, K, ev, fixed), fixed, known, curFx, newFx, curGrade, newGrade, curSet, eff, allKnown, vc0, vc1, pveDelta };
  }

  const fp = x => (x >= 0 ? '+' : '-') + (Math.abs(x) * 100).toFixed(Math.abs(x) < 0.0005 ? 3 : 2) + '%';
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const lineTxt = (lines, nm) => lines.slice().sort((a, b) => b[1] - a[1]).map(([id, lv]) => E(nm[id] || ('Skill ' + id)) + ' +' + lv).join(', ');
  const note = t => '<p class="muted">' + t + '</p>';
  const selOpts = (cur, opts) => opts.map(([v, l]) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>').join('');
  // "Wisdom 25 (Unique 20 + 5) = Double Chance 2.5%, MP Cost Reduction 2.5% (not counted)"
  function statLine(type, set, grade, level) {
    const d = CARD_STATS[type] && CARD_STATS[type][set]; if (!d) return '';
    const pts = (GRADES[grade] || 0) + level, known = d.fx.filter(f => f[1] != null);
    return E(d.stat) + ' ' + pts + ' (' + grade + ' ' + (GRADES[grade] || 0) + ' + ' + level + ')' + (known.length ? ' = ' + known.map(f => E(f[0]) + ' ' + (pts * f[1]).toFixed(1) + '%' + (f[2] ? '' : ' (not counted)')).join(', ') : ' (effects: ' + d.fx.map(f => E(f[0])).join(', ') + '; conversion not known yet)');
  }

  function html() {
    const c = cfg();
    if (!state.char) return note('Load a character first: use the Character tab and load your characters.json file.');
    const cl = clsKey(); if (!cl) return note('This class is not supported yet.');
    const cs = cards();
    if (!Object.keys(cs).length) return note('The loaded character has no Arcana data. Load your characters.json file from the Questlog app in the Character tab. The official character page does not include Arcana cards.');
    if (COMPARE.indexOf(c.type) < 0) c.type = 'Mirror';
    const banner = typeof dmgBanner === 'function' ? dmgBanner((state.ui && state.ui.dmg) || {}) : '';
    let h = banner + '<div class="ac-types">' + COMPARE.map(t => '<button type="button" class="ac-type' + (t === c.type ? ' on' : '') + '" data-acmptype="' + t + '"><b>' + t + '</b><span>' + (cs[t] ? 'equipped, +' + cs[t].ups : 'not equipped') + '</span></button>').join('') + '</div>';
    const r = run();
    if (!r) return h + note('You have no ' + E(c.type) + ' equipped.');
    const { card, nm, res, ev } = r;
    const setSel = t => '<label class="muted">' + t + ' <select data-acmpset="' + t + '">' + selOpts(r.eff[t], [['', 'set?'], ['Vigor', 'Vigor'], ['Magic', 'Magic']]) + '</select></label> ';
    const manIn = (key, f, v) => '<div class="ac-row"><label class="muted">' + E(f[0]) + ' from the card (optional, the conversion is not known) <input type="number" step="any" data-acmpnum="' + key + '" value="' + E(v) + '" style="width:80px"></label></div>';
    const guessed = TYPES.some(t => !c.sets[t] && cs[t] && detect(cs[t].item).set);
    const manCur = manualFx(c.type, r.curSet), manNew = manualFx(c.type, c.newSet);
    h += '<div class="ac-ask"><div class="ac-row"><b>Your ' + E(c.type) + '</b>, level-ups used: ' + card.ups + ' &middot; grade <select data-acmpgrade="cur">' + selOpts(r.curGrade, GRADE_LIST.map(g => [g, g])) + '</select></div>' +
      '<div class="scroll"><table class="ac"><thead><tr><th>Line</th><th>Level</th><th>Worth on its own</th></tr></thead><tbody>' +
      card.lines.map(([id, lv]) => { const v = ev.valueOf(id, lv); return '<tr><td>' + E(nm[id] || ('Skill ' + id)) + '</td><td>+' + lv + '</td><td>' + (Math.abs(v) < 1e-9 ? '<span class="muted">no damage value in the model</span>' : fp(v)) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<div class="ac-row">The set of each of your 5 cards: ' + TYPES.map(setSel).join('') + '</div>' +
      (r.curSet ? '<div class="ac-row muted">Card stat: ' + statLine(c.type, r.curSet, r.curGrade, card.ups) + '</div>' : '') +
      (manCur ? manIn('statCur', manCur, c.statCur) : '') +
      (guessed ? '<p class="muted">Sets and grades are guessed from the card item ids until you pick them. Check them against your cards in game.</p>' : '') + '</div>';
    h += '<div class="ac-ask"><div class="ac-row"><b>The new ' + E(c.type) + '</b>: set <select data-acmpnew="newSet">' + selOpts(c.newSet, [['Vigor', 'Primal Vigor'], ['Magic', 'Magic Armor']]) + '</select> grade <select data-acmpgrade="new">' + selOpts(c.newGrade, [['', 'same as yours']].concat(GRADE_LIST.map(g => [g, g]))) + '</select> level-ups <input type="number" min="0" max="5" data-acmpnum="ups" value="' + (c.ups === '' ? card.ups : E(c.ups)) + '" style="width:60px"> <span class="muted">(yours has ' + card.ups + ': feed it to the new one)</span></div>' +
      (r.curSet ? '<div class="ac-row muted">Card stat: ' + statLine(c.type, c.newSet, r.newGrade, r.K) + '</div>' : '<div class="ac-row muted">Pick the set of your current card above, or the new card\'s stat is left out.</div>') +
      (manNew && r.curSet ? manIn('statNew', manNew, c.statNew) : '') +
      '<div class="ac-row"><b>Lines on the new card</b> <span class="muted">tick its 4 lines if you know them (' + r.known.length + ' of 4 ticked), or leave it empty to cover every possible card</span></div>' +
      '<div class="ac-row">' + r.P.map(id => '<label><input type="checkbox" data-acmpline="' + id + '"' + (r.known.indexOf(id) >= 0 ? ' checked' : '') + '> ' + E(nm[id] || ('Skill ' + id)) + (card.lines.some(x => x[0] === id) ? ' <span class="muted">(on yours)</span>' : '') + '</label> ').join('') + '</div>' +
      '<div class="ac-row"><button type="button" class="ac-mini" data-acmpsame>Same lines as mine</button> <button type="button" class="ac-mini" data-acmpclear>Any lines</button></div></div>';
    h += '<div class="ac-hero"><div class="ac-k">Expected damage change with the new ' + E(c.type) + (r.fixed ? ' (these 4 lines)' : ' (any lines)') + '</div><div class="ac-big">' + fp(res.avg) + '</div>' +
      '<div class="ac-sub">' + (res.pUp * 100).toFixed(0) + '% chance of a gain, ' + (res.pDown * 100).toFixed(0) + '% chance of a loss' + (res.pSame > 0.005 ? ', ' + (res.pSame * 100).toFixed(0) + '% the same' : '') + '</div>' +
      '<div class="ac-chips"><div class="ac-chip">worst case<b>' + fp(res.worst.g) + '</b></div><div class="ac-chip">average<b>' + fp(res.avg) + '</b></div><div class="ac-chip">typical (median)<b>' + fp(res.median) + '</b></div><div class="ac-chip">best case<b>' + fp(res.best.g) + '</b></div></div>' +
      '<p class="muted" style="margin:10px 0 0">Worst: ' + lineTxt(res.worst.lines, nm) + '.<br>Best: ' + lineTxt(res.best.lines, nm) + '.</p></div>';
    h += '<p class="muted">' + (r.allKnown ? 'Primal Vigor cards: ' + r.vc0 + ' now, ' + r.vc1 + ' with the new card, a PvE Attack change of ' + (r.pveDelta >= 0 ? '+' : '') + r.pveDelta + '.' : 'Pick the set of all 5 of your cards above to include the Primal Vigor bonus (PvE Attack). It is left out for now.') + '</p>';
    h += '<details><summary>What each line is worth</summary><div class="scroll"><table class="ac"><thead><tr><th>Line</th><th>+1</th><th>+2</th><th>+3</th><th>+4</th></tr></thead><tbody>' +
      r.P.map(id => '<tr><td>' + E(nm[id] || ('Skill ' + id)) + (card.lines.some(x => x[0] === id) ? ' <span class="muted">(on your card)</span>' : '') + '</td>' + [1, 2, 3, 4].map(l => '<td>' + fp(ev.valueOf(id, l)) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div><p class="muted">Each figure is the damage change from that line alone, measured against your character without this card. A passive that shows 0.000% has no effect in the damage model: type its value under the passive values in the Character tab to count it.</p></details>';
    h += '<details><summary>How this is calculated</summary><p class="muted">A card has 4 different lines from its pool of 5 and every line starts at +1. The card then gets the level-ups you set, each going to a random line that is not at +4 yet. ' + (r.fixed ? 'You gave the 4 lines, so only the level-ups are random: ' : 'With no lines given, every possible set of 4 lines is equally likely: ') + res.n + ' cases are valued with your damage sheet, with your current card taken off first, and compared with your character as it is now. A card\'s stat is the grade\'s base (Common 8, Rare 12, Epic 16, Unique 20) plus 1 per level. Primal Vigor is counted as +60 PvE Attack with 2 cards and ' + (c.cum ? '+150 more' : '+150 in total') + ' with 4. <label><input type="checkbox" data-acmpcum' + (c.cum ? ' checked' : '') + '> the 4-card bonus adds to the 2-card bonus</label></p></details>';
    return h;
  }

  // both sections are collapsible, and whether each one is open is remembered
  function arcMemory(host) {
    if (!document.getElementById('acmpstyle')) { const st = document.createElement('style'); st.id = 'acmpstyle'; st.textContent = '#pArc section>details{background:none;border:0;padding:0;margin:0}#pArc section>details>summary h2{margin:0}'; document.head.appendChild(st); }
    const open = (state.ui && state.ui.arcOpen) || {};
    for (const [key, sel] of [['cmp', '#acmpsec details'], ['odds', '#acoddssec details']]) {
      const d = host.querySelector(sel); if (!d || d.dataset.mem) continue; d.dataset.mem = '1';
      if (open[key] === false) d.open = false;
      d.addEventListener('toggle', () => { (state.ui.arcOpen = state.ui.arcOpen || {})[key] = d.open; save(); });
    }
  }
  function dom() {
    const host = document.getElementById('pArc'); if (!host) return null;
    let box = document.getElementById('acmp');
    if (!box) {
      const sec = document.createElement('section'); sec.id = 'acmpsec';
      sec.innerHTML = '<details open><summary><h2 style="display:inline;margin:0">Compare with a new card</h2></summary><p class="muted">Replace your equipped Bell or Mirror with a new one of the same level. Shows what the new card is worth in damage: the worst case, the average and the best case. Tick its 4 lines if you already know them.</p><div id="acmp"></div></details>';
      host.insertBefore(sec, host.firstChild); arcMemory(host); box = document.getElementById('acmp');
      sec.addEventListener('click', e => {
        const t = e.target.closest ? e.target : null; if (!t) return;
        const b = t.closest('[data-acmptype]'), c = cfg();
        if (b) { c.type = b.dataset.acmptype; c.known = []; }
        else if (t.closest('[data-acmpsame]')) { const card = cards()[c.type]; if (card) c.known = card.lines.map(x => x[0]); }
        else if (t.closest('[data-acmpclear]')) c.known = [];
        else return;
        save(); render();
      });
      sec.addEventListener('change', e => {
        const t = e.target, c = cfg(); if (!t || !t.dataset) return;
        if (t.dataset.acmpset) c.sets[t.dataset.acmpset] = t.value;
        else if (t.dataset.acmpnew) c.newSet = t.value;
        else if (t.dataset.acmpgrade === 'cur') c.grades[c.type] = t.value;
        else if (t.dataset.acmpgrade === 'new') c.newGrade = t.value;
        else if (t.dataset.acmpnum) c[t.dataset.acmpnum] = t.value;
        else if (t.dataset.acmpline) { const id = +t.dataset.acmpline; c.known = c.known.filter(x => x !== id); if (t.checked) { c.known.push(id); while (c.known.length > 4) c.known.shift(); } }
        else if (t.dataset.acmpcum !== undefined) c.cum = t.checked;
        else return;
        save(); render();
      });
    }
    return box;
  }
  function render() {
    const box = dom(); if (!box) return;
    try { box.innerHTML = html(); } catch (e) { console.error(e); box.innerHTML = '<p class="bad">The Arcana comparison failed: ' + E(e && e.message || e) + '</p>'; }
  }
  window.arcCmpRender = render;
  window.__arcCmp = { states, combos, pool, cards, names, setBonus, vigorCount, makeEval, compare, summarize, run, html, fxFor, applyFx, detect, statLine, CARD_STATS, GRADES, TYPES, SLOT_TYPE, VIGOR, PASSIVES };
})();
