

(function () {
  if (window.__combatBuffsV11) return;
  if (typeof DMG_DEFAULT === 'undefined' || typeof DMG_FIELDS === 'undefined' || typeof DMG_TARGET === 'undefined' || typeof state === 'undefined' || typeof dmgSheet !== 'function' || typeof dmgModelBase !== 'function' || typeof dmgApplyBase !== 'function') { console.error('Combat buffs NOT applied: damage model not found'); window.__combatBuffsV11 = 'missing'; return; }
  window.__combatBuffsV11 = 1;

  // ---- characters.json: Accuracy parts and increase ----
  // stat 318 = Accuracy, stat 104 = Accuracy Bonus (inferred: gear, stones, Genus), stat 110 = PvE Accuracy, stat 427 = Accuracy increase
  if (typeof window.dmgApplyJsonStep === 'function') window.dmgApplyJsonStep(function (text, r) {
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
  });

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
    const b = dmgBuffs(), s = window.dmgSheet(), u = state.ui.dmg || {}, back = s.side === 'back', pos = back ? s.backCrit : s.frontCrit, mc = dmgMulCrit(s), ma = dmgMulAcc(s);
    const flatCrit = s.crit + s.bCritRaw + pos, critAll = flatCrit * mc, chance = Math.min(0.5, Math.max(0, (critAll - s.critResist) / 1000)), capNeed = Math.max(0, s.critResist + 500 - critAll);
    const accAll = dmgAccTotal(s), short = Math.max(0, s.accReq - accAll);
    const act = dmgActiveSkills(s), gcNames = act.filter(sk => +s[sk.k + '_gc'] && (s[sk.k + '_sh'] || 0) > 0).map(sk => sk.name);
    const gcLine = s.gcG > 0 ? `<br>Guaranteed Crit: ${f0(s.gcG * 100)}% of your damage (${esc(gcNames.join(', '))}) always crits, so extra Critical Hit only helps the other ${f0((1 - s.gcG) * 100)}%.` : '';
    const num = (id, key, v, lab) => `<label class="muted" style="font-size:11px">${lab} <input type="number" step="any" data-buffv="${id}" data-key="${key}" value="${v}" style="width:60px"></label> `;
    const rows = DMG_FOODS.map(f => { const v = dmgFoodVals(b, f); return `<tr><td style="white-space:nowrap"><label><input type="checkbox" data-buff="food" data-id="${f.id}"${b.food === f.id ? ' checked' : ''}> ${esc(f.name)}</label> <span class="muted" style="font-size:11px">${esc(f.tier)}</span></td><td>${f.custom ? num(f.id, 'atk', v.atk, 'Attack') + num(f.id, 'crit', v.crit, 'Crit') + num(f.id, 'acc', v.acc, 'Accuracy') : ''}${chips(v, f)}</td></tr>`; }).join('');
    const fileLine = u.accParts ? `<p class="muted">From characters.json: Accuracy ${f0(u.accParts.base)} + Accuracy Bonus ${f0(u.accParts.bonus)} = ${f0(u.accParts.base + u.accParts.bonus)} flat, Accuracy increase ${f0(s.acci)}%, PvE Accuracy ${f0(s.accPve)}. The Accuracy Bonus stat (id 104) is inferred, not confirmed, so compare the total below with your stat window and correct the field if it differs.</p>` : '';
    return `<h4>Buffs and food</h4><div id="buffbox"><label><input type="checkbox" data-buff="chanter"${b.chanter ? ' checked' : ''}> <b>Chanter buff</b> active: +<input type="number" step="any" data-buff="chA" value="${b.chA}" style="width:58px"> Accuracy and +<input type="number" step="any" data-buff="chC" value="${b.chC}" style="width:58px"> Critical Hit</label>
    <div class="scroll"><table><tr><th>Food (one at a time)</th><th>Effect</th></tr>${rows}</table></div>
    <p class="muted">Only one food is active in the game, and the last one eaten replaces the previous, so ticking a food unticks the others. Enter your stats without buffs. The game adds buffs to the flat Critical Hit and Accuracy, then multiplies by your increase %. Evasion, Block and Defense are shown in grey and ignored.</p>
    ${fileLine}
    <p><b>With buffs now:</b> Attack +${f0(s.bAtk)}, flat Critical Hit +${f0(s.bCritRaw)}, flat Accuracy +${f0(s.bAccRaw)}.<br>
    Critical Hit: (${f0(s.crit)} + ${f0(s.bCritRaw)} buffs + ${f0(pos)} ${back ? 'back' : 'front'}) × ${mc.toFixed(3)} = <b>${f0(critAll)}</b> against ${f0(s.critResist)} resist, crit chance <b>${(chance * 100).toFixed(1)}%</b>${chance >= 0.5 ? ', at the 50% cap.' : ', ' + f0(capNeed) + ' more Critical Hit reaches the 50% cap.'}<br>
    Accuracy: (${f0(s.acc)} + ${f0(s.bAccRaw)} buffs) × ${ma.toFixed(3)} + ${f0(s.accPve)} PvE = <b>${f0(accAll)}</b> of ${f0(s.accReq)} needed${short > 0 ? ' (<span style="color:#e8c577">' + f0(short) + ' short' + (back ? ', but back attacks skip the check' : '') + '</span>)' : ' (<span style="color:#8fd694">enough, no parries</span>)'}.${gcLine}</p></div>`;
  }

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

  dmgHtmlStep(function (h) {
    if (!h) return h;
    const mark = '<h4>What a bit more of each stat is worth</h4>', i = h.indexOf(mark);
    if (i >= 0) return h.slice(0, i) + panel() + h.slice(i);
    const k = h.lastIndexOf('</details>'); return k >= 0 ? h.slice(0, k) + panel() + h.slice(k) : h + panel();
  });
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.dataset || !t.closest || !t.closest('#buffbox')) return;
    const b = dmgBuffs();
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
