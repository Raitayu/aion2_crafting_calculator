

(function () {
  if (window.__combatBuffsV11) return;
  if (typeof DMG_DEFAULT === 'undefined' || typeof DMG_FIELDS === 'undefined' || typeof DMG_TARGET === 'undefined' || typeof state === 'undefined' || typeof dmgSheet !== 'function' || typeof dmgModelBase !== 'function' || typeof dmgApplyBase !== 'function') { console.error('Combat buffs NOT applied: damage model not found'); window.__combatBuffsV11 = 'missing'; return; }
  window.__combatBuffsV11 = 1;

  // ---- stats: Accuracy (flat), PvE Accuracy, Accuracy increase, and the boss's Accuracy requirement ----
  Object.assign(DMG_DEFAULT, { acc: 1200, accPve: 0, acci: 0, accReq: 1200, parry: 10, parryDmg: 50, skillSel: [] });
  if (typeof DMG_SKILL_LIST !== 'undefined') for (const sk of DMG_SKILL_LIST) { DMG_DEFAULT[sk.k + '_sh'] = sk.sh || 0; DMG_DEFAULT[sk.k + '_lv'] = sk.lv || 1; DMG_DEFAULT[sk.k + '_gc'] = 0; }
  window.SHARE_SKILLS=[{k:'c_nobleaura',cls:'Cleric',name:"Noble Aura"},{k:'s_summonancients',cls:'Spiritmaster',name:"Summon: Ancient Spirit"},{k:'s_flameblessing',cls:'Spiritmaster',name:"Flame Blessing"},{k:'r_ensnaringtrap',cls:'Ranger',name:"Ensnaring Trap"},{k:'r_supportingfire',cls:'Ranger',name:"Supporting Fire"},{k:'s_coldstorm',cls:'Sorcerer',name:"Cold Storm"},{k:'s_delayedexplosi',cls:'Sorcerer',name:"Delayed Explosion"},{k:'s_firewall',cls:'Sorcerer',name:"Fire Wall"}];
  for (const sk of window.SHARE_SKILLS) { DMG_DEFAULT[sk.k + '_sh'] = 0; DMG_DEFAULT[sk.k + '_gc'] = 0; }
  {
    const rename = (k, label) => { const f = DMG_FIELDS.find(x => x[0] === k); if (f) f[1] = label; };
    rename('crit', 'Critical Hit, flat from all sources (before the Critical Hit increase %)');
    rename('chi', 'Critical Hit increase (multiplies Critical Hit, Front/Back Critical Hit and buffs)');
    for (const k of ['acc', 'accPve', 'acci']) { const i = DMG_FIELDS.findIndex(x => x[0] === k); if (i >= 0) DMG_FIELDS.splice(i, 1); }
    const j = DMG_FIELDS.findIndex(f => f[0] === 'crit');
    DMG_FIELDS.splice(j + 1, 0, ['acc', 'Accuracy, flat from all sources (before the Accuracy increase %)', ''], ['acci', 'Accuracy increase', '%'], ['accPve', 'PvE Accuracy (added after the increase)', '']);
  }
  for (const k of ['accReq', 'parry', 'parryDmg']) { const i = DMG_TARGET.findIndex(x => x[0] === k); if (i >= 0) DMG_TARGET.splice(i, 1); }
  DMG_TARGET.push(['accReq', 'Boss Accuracy requirement (Ludra: about 1,200)', ''], ['parry', 'Parry chance per 100 Accuracy short', '%'], ['parryDmg', 'Damage lost on a parried hit', '%']);
  if (typeof DMG_STEPS !== 'undefined' && !DMG_STEPS.some(x => x[0] === 'Accuracy')) DMG_STEPS.push(['Accuracy', 100]);

  // Critical Hit = (flat Critical Hit + Front/Back Critical Hit + buffs) x (1 + Critical Hit increase).
  // Accuracy = (flat Accuracy + buffs) x (1 + Accuracy increase) + PvE Accuracy.
  const mulCrit = s => 1 + (+s.chi || 0) / 100, mulAcc = s => 1 + (+s.acci || 0) / 100;
  const accTotal = s => ((s.acc || 0) + (s.bAccRaw || 0)) * mulAcc(s) + (s.accPve || 0);

  // ---- buffs: Chanter and food (only one food is active in the game; the last one eaten replaces the previous) ----
  const FOODS = [
    { id: 'gp', name: 'Grilled Pujery', tier: 'Common', atk: 15, crit: 0, acc: 50 },
    { id: 'sp', name: 'Steamed Pujery', tier: 'Common', atk: 0, crit: 50, acc: 0, other: '50 Evasion' },
    { id: 'cp', name: 'Conide Paste', tier: 'Common', atk: 0, crit: 50, acc: 0, other: '50 Block' },
    { id: 'of', name: 'Ohkra Fried Meat', tier: 'Common', atk: 15, crit: 0, acc: 0 },
    { id: 'agp', name: "Artisan's Grilled Pujery", tier: 'Rare', atk: 25, crit: 0, acc: 100 },
    { id: 'aof', name: "Artisan's Ohkra Fried Meat", tier: 'Rare', atk: 25, crit: 0, acc: 0 },
    { id: 'asp', name: "Artisan's Steamed Pujery", tier: 'Rare', atk: 0, crit: 100, acc: 0, other: '100 Evasion' },
    { id: 'acp', name: "Artisan's Conide Paste", tier: 'Rare', atk: 0, crit: 100, acc: 0, other: '100 Block' },
    { id: 'dbw', name: "Dark Dragon's Beef Wellington", tier: 'Epic', atk: 25, crit: 0, acc: 100, other: '250 Defense' },
    { id: 'dsp', name: "Dark Dragon's Seafood Pasta", tier: 'Epic', atk: 0, crit: 100, acc: 0, other: '100 Evasion, 100 Block' },
    { id: 'x1', name: 'Other food 1', tier: 'type its values', atk: 0, crit: 0, acc: 0, custom: true },
    { id: 'x2', name: 'Other food 2', tier: 'type its values', atk: 0, crit: 0, acc: 0, custom: true }
  ];
  const B = () => {
    state.ui.dmg ??= {}; const b = state.ui.dmg.buffs ??= {}; b.val ??= {}; if (b.chA == null) b.chA = 100; if (b.chC == null) b.chC = 100;
    if (b.food === undefined) { const old = b.foods ? Object.keys(b.foods).filter(k => b.foods[k]) : []; b.food = old.length ? old[old.length - 1] : ''; delete b.foods; }
    return b;
  };
  const fv = (b, f) => f.custom ? Object.assign({ atk: 0, crit: 0, acc: 0 }, b.val[f.id] || {}) : { atk: f.atk, crit: f.crit, acc: f.acc };
  function totals() {
    const b = B(); let atk = 0, crit = 0, acc = 0;
    if (b.chanter) { crit += +b.chC || 0; acc += +b.chA || 0; }
    const f = FOODS.find(x => x.id === b.food);
    if (f) { const v = fv(b, f); atk += +v.atk || 0; crit += +v.crit || 0; acc += +v.acc || 0; }
    return { atk, crit, acc };
  }
  const allSkills = s => {
    const cls = state.char && state.char.profile && state.char.profile.className;
    return DMG_SKILL_LIST.filter(sk => sk.cls === cls).concat(window.SHARE_SKILLS.filter(sk => sk.cls === cls));
  };
  const activeSkills = s => {
    const all = allSkills(s), sel = s.skillSel;
    if (!Array.isArray(sel) || !sel.length) return all;
    const on = new Set(sel);
    return all.filter(sk => on.has(sk.k));
  };
  const buffed = s => { const mc = mulCrit(s); return Object.assign({}, s, { atk: s.atk + (s.bAtk || 0), crit: (s.crit + (s.bCritRaw || 0)) * mc, frontCrit: (s.frontCrit || 0) * mc, backCrit: (s.backCrit || 0) * mc }); };
  const gcShare = s => { let g = 0; for (const sk of activeSkills(s)) if (+s[sk.k + '_gc']) g += Math.max(0, Math.min(100, s[sk.k + '_sh'] || 0)) / 100; return Math.min(1, g); };
  const critRatio = b => {
    const back = b.side === 'back', c = Math.min(0.5, Math.max(0, (b.crit + (back ? b.backCrit : b.frontCrit) - b.critResist) / 1000)),
      Ab = ((b.atk * (1 + b.wdb / 100)) + (b.ab || 0)) * (1 + b.ai / 100) + b.pveAtk + b.bossAtk + (back ? b.backAtk : b.frontAtk), ca = b.critAtk || 0, cm = 1.5 + (b.cdb - b.critTol) / 100;
    return ((Ab + ca) * cm) / ((Ab + c * ca) * (c * cm + 1 - c));
  };
  const oSheet = window.dmgSheet;
  window.dmgSheet = function () {
    const s = oSheet.apply(this, arguments), t = totals();
    const us = state.ui.dmg || {}; s.skillSel = Array.isArray(us.skillSel) ? us.skillSel.slice() : [];
    s.bAtk = t.atk; s.bCritRaw = t.crit; s.bAccRaw = t.acc;
    s.gcG = gcShare(s); s.gcR0 = s.gcG > 0 ? critRatio(buffed(s)) : 1;
    return s;
  };

  const oBase = window.dmgModelBase;
  window.dmgModelBase = function (s) {
    const b = buffed(s);
    let f = 1;
    if (s.side !== 'back') {
      const short = Math.max(0, (s.accReq || 0) - accTotal(s)), pc = Math.min(0.8, short / 100 * (s.parry || 0) / 100);
      f = 1 - pc * Math.min(100, Math.max(0, s.parryDmg || 0)) / 100;
    }
    let gf = 1;
    if (s.gcG > 0) gf = (1 - s.gcG) + s.gcG * critRatio(b) / s.gcR0;
    return oBase(b) * f * gf;
  };
  window.dmgSkillFactor = function (s) {
    const act = activeSkills(s).filter(sk => DMG_SKILL_LIST.includes(sk));
    let f = 1;
    for (const sk of act) {
      const sh = Math.max(0, Math.min(100, s[sk.k + '_sh'] || 0)) / 100;
      if (!sh) continue;
      f += sh * (dmgSkillHit(sk, s[sk.k + '_lv'], s.atk) / dmgSkillHit(sk, s[sk.k + '_l0'], s.atk) - 1);
    }
    return f;
  };
  const oApply = window.dmgApplyBase;
  window.dmgApplyBase = function (s, name, v) {
    // flat lines: the model multiplies by the increase %, so the earlier built-in multiplication is cancelled here
    if (name === 'Critical Hit') return oApply.call(this, s, name, v / mulCrit(s));
    if (name === 'Accuracy') { const t = Object.assign({}, s); t.acc = (t.acc || 0) + v; return t; }
    if (name === 'Precision') { // each point: +0.1% Critical Hit increase and +0.1% Accuracy increase
      const t = Object.assign({}, s); t.chi = (+s.chi || 0) + 0.1 * v; t.acci = (+s.acci || 0) + 0.1 * v; return t;
    }
    return oApply.apply(this, arguments);
  };

  // ---- characters.json: Accuracy parts and increase ----
  // stat 318 = Accuracy, stat 104 = Accuracy Bonus (inferred: gear, stones, Genus), stat 110 = PvE Accuracy, stat 427 = Accuracy increase
  const oJson = window.dmgApplyJson;
  if (typeof oJson === 'function') window.dmgApplyJson = function (text) {
    const r = oJson.apply(this, arguments);
    try {
      const j = JSON.parse(text), chars = j.characters || {}, keys = Object.keys(chars), p = (state.char && state.char.profile) || {}, ids = (state.char && state.char.ids) || {}, name = String(p.characterName || '').toLowerCase();
      const same = k => chars[k] && String(chars[k].name || '').toLowerCase() === name;
      const key = keys.find(k => same(k) && (!ids.serverId || k.indexOf(String(ids.serverId) + ':') === 0)) || keys.find(same) || (keys.length === 1 ? keys[0] : null);
      if (key) {
        const st = {}; for (const s of chars[key].stats || []) st[s.stat] = s.value;
        const u = state.ui.dmg ??= {}, n = x => Number.isFinite(x) ? x : 0;
        u.acc = String(n(st[318]) + n(st[104])); u.accPve = String(n(st[110])); u.acci = String(Math.round(n(st[427])) / 100);
        u.accParts = { base: n(st[318]), bonus: n(st[104]) };
        save();
      }
    } catch (e) { console.error(e); }
    return r;
  };

  // ---- panel in the Character tab ----
  const f0 = x => (Math.round(x * 10) / 10).toLocaleString('en-US');
  const chip = (txt, col) => `<span style="display:inline-block;margin:1px 4px 1px 0;padding:1px 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:${col[0]};color:${col[1]}">${txt}</span>`;
  const C_ATK = ['#3d2a1f', '#ffb27a'], C_CRIT = ['#3a2457', '#d1a6ff'], C_ACC = ['#1d3557', '#8dc0ff'], C_OTH = ['#222b38', '#7f8ea6'];
  function chips(v, f) {
    let h = '';
    if (+v.atk) h += chip('+' + f0(+v.atk) + ' Attack', C_ATK);
    if (+v.crit) h += chip('+' + f0(+v.crit) + ' Critical Hit', C_CRIT);
    if (+v.acc) h += chip('+' + f0(+v.acc) + ' Accuracy', C_ACC);
    if (f.other) h += f.other.split(', ').map(o => chip(esc(o) + ' (ignored)', C_OTH)).join('');
    return h;
  }
  function panel() {
    const b = B(), s = window.dmgSheet(), u = state.ui.dmg || {}, back = s.side === 'back', pos = back ? s.backCrit : s.frontCrit, mc = mulCrit(s), ma = mulAcc(s);
    const flatCrit = s.crit + s.bCritRaw + pos, critAll = flatCrit * mc, chance = Math.min(0.5, Math.max(0, (critAll - s.critResist) / 1000)), capNeed = Math.max(0, s.critResist + 500 - critAll);
    const accAll = accTotal(s), short = Math.max(0, s.accReq - accAll);
    const act = activeSkills(s), gcNames = act.filter(sk => +s[sk.k + '_gc'] && (s[sk.k + '_sh'] || 0) > 0).map(sk => sk.name);
    const gcLine = s.gcG > 0 ? `<br>Guaranteed Crit: ${f0(s.gcG * 100)}% of your damage (${esc(gcNames.join(', '))}) always crits, so extra Critical Hit only helps the other ${f0((1 - s.gcG) * 100)}%.` : '';
    const num = (id, key, v, lab) => `<label class="muted" style="font-size:11px">${lab} <input type="number" step="any" data-buffv="${id}" data-key="${key}" value="${v}" style="width:60px"></label> `;
    const rows = FOODS.map(f => { const v = fv(b, f); return `<tr><td style="white-space:nowrap"><label><input type="checkbox" data-buff="food" data-id="${f.id}"${b.food === f.id ? ' checked' : ''}> ${esc(f.name)}</label> <span class="muted" style="font-size:11px">${esc(f.tier)}</span></td><td>${f.custom ? num(f.id, 'atk', v.atk, 'Attack') + num(f.id, 'crit', v.crit, 'Crit') + num(f.id, 'acc', v.acc, 'Accuracy') : ''}${chips(v, f)}</td></tr>`; }).join('');
    const fileLine = u.accParts ? `<p class="muted">From characters.json: Accuracy ${f0(u.accParts.base)} + Accuracy Bonus ${f0(u.accParts.bonus)} = ${f0(u.accParts.base + u.accParts.bonus)} flat, Accuracy increase ${f0(s.acci)}%, PvE Accuracy ${f0(s.accPve)}. The Accuracy Bonus stat (id 104) is inferred, not confirmed, so compare the total below with your stat window and correct the field if it differs.</p>` : '';
    return `<h4>Buffs and food</h4><div id="buffbox"><label><input type="checkbox" data-buff="chanter"${b.chanter ? ' checked' : ''}> <b>Chanter buff</b> active: +<input type="number" step="any" data-buff="chA" value="${b.chA}" style="width:58px"> Accuracy and +<input type="number" step="any" data-buff="chC" value="${b.chC}" style="width:58px"> Critical Hit</label>
    <div class="scroll"><table><tr><th>Food (one at a time)</th><th>Effect</th></tr>${rows}</table></div>
    <p class="muted">Only one food is active in the game, and the last one eaten replaces the previous, so ticking a food unticks the others. Enter your stats without buffs. The game adds buffs to the flat Critical Hit and Accuracy, then multiplies by your increase %. Evasion, Block and Defense are shown in grey and ignored.</p>
    ${fileLine}
    <p><b>With buffs now:</b> Attack +${f0(s.bAtk)}, flat Critical Hit +${f0(s.bCritRaw)}, flat Accuracy +${f0(s.bAccRaw)}.<br>
    Critical Hit: (${f0(s.crit)} + ${f0(s.bCritRaw)} buffs + ${f0(pos)} ${back ? 'back' : 'front'}) × ${mc.toFixed(3)} = <b>${f0(critAll)}</b> against ${f0(s.critResist)} resist, crit chance <b>${(chance * 100).toFixed(1)}%</b>${chance >= 0.5 ? ', at the 50% cap.' : ', ' + f0(capNeed) + ' more Critical Hit reaches the 50% cap.'}<br>
    Accuracy: (${f0(s.acc)} + ${f0(s.bAccRaw)} buffs) × ${ma.toFixed(3)} + ${f0(s.accPve)} PvE = <b>${f0(accAll)}</b> of ${f0(s.accReq)} needed${short > 0 ? ' (<span style="color:#e8c577">' + f0(short) + ' short' + (back ? ', but back attacks skip the check' : '') + '</span>)' : ' (<span style="color:#8fd694">enough, no parries</span>)'}.${gcLine}</p></div>`;
  }
  const oSteps = window.dmgSkillSteps;
  if (typeof oSteps === 'function') window.dmgSkillSteps = function () {
    const s = dmgSheet(), act = activeSkills(s).filter(sk => DMG_SKILL_LIST.includes(sk));
    return act.map(sk => [sk.name + ' level', 1]).concat(DMG_PASSIVES.filter(p => p.cls === (state.char && state.char.profile && state.char.profile.className)).map(p => [p.name + ' rank', 1]));
  };

  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.skilltoggle) {
      state.ui.dmg ??= {}; const set = new Set(Array.isArray(state.ui.dmg.skillSel) ? state.ui.dmg.skillSel : []);
      if (t.checked) set.add(t.dataset.skilltoggle); else set.delete(t.dataset.skilltoggle);
      state.ui.dmg.skillSel = [...set]; save(); if (typeof renderChar === 'function') renderChar(); return;
    }
    if (!t.dataset.gc) return;
    state.ui.dmg ??= {}; state.ui.dmg[t.dataset.gc] = t.checked ? 1 : 0; save();
  });

  const oHtml = window.dmgHtml;
  window.dmgHtml = function () {
    const h = oHtml.apply(this, arguments); if (!h) return h;
    const mark = '<h4>What a bit more of each stat is worth</h4>', i = h.indexOf(mark);
    if (i >= 0) return h.slice(0, i) + panel() + h.slice(i);
    const k = h.lastIndexOf('</details>'); return k >= 0 ? h.slice(0, k) + panel() + h.slice(k) : h + panel();
  };
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.dataset || !t.closest || !t.closest('#buffbox')) return;
    const b = B();
    if (t.dataset.buff === 'chanter') b.chanter = t.checked;
    else if (t.dataset.buff === 'food') b.food = t.checked ? t.dataset.id : '';
    else if (t.dataset.buff === 'chA' || t.dataset.buff === 'chC') b[t.dataset.buff] = +t.value || 0;
    else if (t.dataset.buffv) (b.val[t.dataset.buffv] ??= {})[t.dataset.key] = +t.value || 0;
    else return;
    save(); if (typeof renderChar === 'function') renderChar();
  });

  // ---- Upgrades tab: sortable headers ----
  const COLS = [['rk', '#'], ['name', 'Item'], ['action', 'Upgrade'], ['att', 'Avg tries'], ['total', 'Cost'], ['gain', 'Damage gain'], ['ratio', 'Kina per 1%'], ['runCost', 'Running total']];
  window.__upHead = function (u) {
    const cur = u.sort || { k: 'ratio', dir: 1 };
    return COLS.map(([k, l]) => `<th data-upsort="${k}" title="Click to sort">${l}${cur.k === k ? (cur.dir > 0 ? ' \u25b2' : ' \u25bc') : ''}</th>`).join('');
  };
  window.__upSort = function (ranked, u) {
    ranked.forEach((x, i) => { x.rk = i + 1; });
    const sc = u.sort; if (!sc || sc.k === 'ratio' && sc.dir > 0) return ranked;
    const k = sc.k, txt = k === 'name' || k === 'action';
    return ranked.slice().sort((a, b) => {
      let x = a[k], y = b[k];
      if (txt) return String(x || '').localeCompare(String(y || '')) * sc.dir || a.rk - b.rk;
      const nx = x == null || !isFinite(x), ny = y == null || !isFinite(y);
      if (nx || ny) return nx === ny ? a.rk - b.rk : nx ? 1 : -1;
      return (x - y) * sc.dir || a.rk - b.rk;
    });
  };
  window.__upSortClick = function (th, u) {
    const k = th.dataset.upsort, cur = u.sort || { k: 'ratio', dir: 1 };
    u.sort = cur.k === k ? { k, dir: -cur.dir } : { k, dir: k === 'gain' ? -1 : 1 };
  };
})();



/* ---- v12 build editor + manual apply ---- */
window.__v12Saved = localStorage.getItem('aion2v12saved') === '1';
window.__v12Apply = false;
window.__v12LastRank = [];
const oRank12 = window.dmgRank;
window.dmgRank = function (...a) {
  if (!window.__v12Apply) return window.__v12LastRank || [];
  const r = oRank12.apply(this, a);
  window.__v12LastRank = r;
  return r;
};
function v12Inp(k, l, unit) {
  const s = dmgSheet();
  return '<label class="dmg-f"><span>' + esc(l) + (unit ? ' ' + unit : '') + '</span><input type="number" step="any" data-dmg="' + esc(k) + '" value="' + esc(String(Math.round((+s[k] || 0) * 100) / 100)) + '"></label>';
}
function v12RenderSkillBox() {
  const box = document.getElementById('v12skillbox');
  if (!box) return;
  const s = dmgSheet();
  box.outerHTML = dmgSkillHtml(s, v12Inp);
  const nb = document.getElementById('v12skillbox');
  if (!nb) return;
  nb.querySelectorAll('input[data-dmg]').forEach(el => {
    if (el.__v12b) return;
    el.__v12b = 1;
    el.addEventListener('change', () => {
      state.ui.dmg = state.ui.dmg || {};
      state.ui.dmg[el.dataset.dmg] = el.value;
      save();
    });
  });
}
document.addEventListener('click', e => {
  const t = e.target;
  if (!t || !t.id) return;
  if (t.id === 'v12save') {
    const picks = [...document.querySelectorAll('input[data-v12pick]:checked')].map(x => x.dataset.v12pick);
    state.ui.dmg = state.ui.dmg || {};
    state.ui.dmg.skillSel = picks;
    save();
    localStorage.setItem('aion2v12saved', '1');
    window.__v12Saved = true;
    v12RenderSkillBox();
    return;
  }
  if (t.id === 'v12edit') {
    localStorage.removeItem('aion2v12saved');
    window.__v12Saved = false;
    v12RenderSkillBox();
    return;
  }
  if (t.id === 'v12apply') {
    window.__v12Apply = true;
    try { renderChar(); } catch (err) { console.error(err); }
    try { if (window.upg && window.upg.render) window.upg.render(); } catch (err) { console.error(err); }
    window.__v12Apply = false;
  }
});

