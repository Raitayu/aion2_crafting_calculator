

/* char-json-full-v3: build a full character (gear + soulbind lines) from characters.json, no lookup needed */
(function () {
  if (window.charJsonFullV3) return;
  const need = { renderChar: typeof renderChar, state: typeof state, save: typeof save, dmgApplyJson: typeof window.dmgApplyJson };
  if (need.renderChar !== 'function' || need.state === 'undefined' || need.save !== 'function' || need.dmgApplyJson !== 'function') {
    console.error('characters.json full-load patch NOT applied, missing:', JSON.stringify(need));
    window.charJsonFullV3 = 'missing: ' + JSON.stringify(need);
    return;
  }
  window.charJsonFullV3 = 1;
  const ITEMS = new Map(), RAW = CHAR_ITEMS_RAW;
  RAW.split('\n').forEach(r => { const a = r.indexOf(','), b = r.indexOf(',', a + 1); ITEMS.set(r.slice(0, a), [+r.slice(a + 1, b), r.slice(b + 1)]); });
  window.__ITEM_NAMES = ITEMS;
  const GRADE = { 1: 'Common', 2: 'Special', 3: 'Legend', 4: 'Unique', 5: 'Heroic', 6: 'Mythic', 7: 'Mythic' };
  const STAT = {"1": "Might", "2": "Dexterity", "3": "Intelligence", "4": "Constitution", "5": "Precision", "6": "Willpower", "28": "Damage Boost", "32": "Weapon Damage Boost", "38": "Critical Attack", "41": "Critical Damage Defense", "44": "Critical Damage Boost", "47": "Critical Damage Tolerance", "70": "Damage Tolerance", "74": "Weapon Damage Tolerance", "98": "Back Attack", "99": "Back Defense", "128": "Critical Hit", "133": "Critical Hit Resist", "146": "Multi-hit Chance", "147": "Multi-hit Resist", "158": "Status Effect Chance", "159": "Status Effect Resist", "193": "HP", "194": "Natural HP Regen", "199": "MP", "200": "Natural MP Regen", "205": "Move Speed", "255": "Block", "282": "Combat Speed", "298": "Flight Power", "307": "Defense", "312": "Evasion", "317": "Attack", "318": "Accuracy", "425": "Attack increase", "426": "Defense increase", "442": "Perfect Chance", "443": "Double Chance", "444": "Regeneration", "445": "Endurance", "446": "Perfect Resist", "447": "Double Resist", "449": "Endurance Penetration", "587": "Front Attack", "588": "Front Defense"}, PCT = new Set([28, 32, 44, 47, 70, 74, 146, 147, 158, 159, 205, 282, 425, 426, 442, 443, 444, 445, 446, 447, 449]), SKILL = {"11010000": "Rending Blow", "11020000": "Keen Strike", "11050000": "Crushing Wave", "11100000": "Ruinous Blow", "11170000": "Overhead Slam", "11190000": "Leaping Slam", "11200000": "Ankle Slice", "11260000": "Defiance", "11280000": "Sword Aura Rampage", "11300000": "Aerial Snare", "11360000": "Rush Strike", "11710000": "Survival Stance", "11720000": "Protection Armor", "11730000": "Blood Absorption", "11740000": "Identify Weakness", "11750000": "Attack Preparation", "11760000": "Impact Hit", "11770000": "Destructive Impulse", "11780000": "Experienced Counterstrike", "11790000": "Survival Willpower", "11800000": "Murderous Burst"};
  const SLOT = { 1: 'MainHand', 2: 'SubHand', 3: 'Helmet', 4: 'Shoulder', 5: 'Torso', 6: 'Pants', 7: 'Gloves', 8: 'Boots', 10: 'Necklace', 11: 'Earring1', 12: 'Earring2', 13: 'Ring1', 14: 'Ring2', 15: 'Bracelet1', 16: 'Bracelet2', 17: 'Belt', 19: 'Cape' };
  const RACE = { dark: 'Asmodian', light: 'Elyos' };
  const cap = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtVal = (id, v) => PCT.has(id) ? (Math.round(v) / 100).toString() + '%' : String(v);
  let pending = null;

  async function pick(fi) {
    if (window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({ id: 'questlog-characters', types: [{ description: 'JSON file', accept: { 'application/json': ['.json'] } }] });
        return await h.getFile();
      } catch (e) { if (e && e.name === 'AbortError') return null; }
    }
    return new Promise(res => { fi.onchange = () => res(fi.files[0] || null); fi.click(); });
  }
  function msg(t, cls) { const m = document.getElementById('cjsonmsg'); if (m) { m.className = cls || 'muted'; m.textContent = t; } }
  function buildChar(key, c) {
    const equipment = [], items = {}, arcana = [];
    for (const g of c.gear || []) {
      const name = SLOT[g.slot];
      if (g.slot >= 41 && g.slot <= 45) arcana.push({ slot: g.slot, item: g.item, enchant: g.enchant || 0, lines: (g.skills || []).map(k => ({ skill: k.skill, level: k.level || 1 })) });
      if (!name) continue;
      const info = ITEMS.get(String(g.item)) || [3, 'Item ' + g.item];
      equipment.push({ slotPos: g.slot, slotPosName: name, name: info[1], grade: GRADE[info[0]] || 'Common', enchantLevel: g.enchant || 0, exceedLevel: 0, id: g.item, itemLevel: g.itemLevel });
      const seen = new Set(), subStats = [];
      for (const s of (g.stats || []).concat(g.soulStats || [])) {
        const n = STAT[s.stat] || ('Stat #' + s.stat);
        if (seen.has(n)) continue;
        seen.add(n); subStats.push({ name: n, value: fmtVal(s.stat, s.value) });
      }
      const subSkills = (g.skills || []).map(k => ({ name: SKILL[k.skill] || ('Skill #' + k.skill), level: k.level || 1 }));
      items[g.slot] = { subStats, subSkills };
    }
    const srv = (typeof DATA !== 'undefined' && DATA.servers) ? DATA.servers.find(s => String(s.id - 10000) === String(c.server)) : null;
    return {
      ids: { characterId: String(c.id), serverId: String(c.server), region: 'eu' },
      at: c.updatedAt || Date.now(),
      profile: { characterName: c.name, className: cap(c.class), characterLevel: c.level, raceName: RACE[c.race] || cap(c.race), serverName: srv ? srv.name : 'Server ' + c.server, combatPower: c.combatPower == null ? null : c.combatPower, titleName: c.legion ? 'Legion: ' + c.legion : '' },
      attrs: c.gearScore != null ? [{ type: 'ItemLevel', name: 'Item Level', value: c.gearScore, statSecondList: [] }] : [],
      equipment, items, arcana
    };
  }
  function use(j, key) {
    const c = j.characters[key];
    state.char = buildChar(key, c);
    let r;
    try { r = window.dmgApplyJson(JSON.stringify(Object.assign({}, j, { characters: { [key]: c } }))); } catch (e) { r = String(e && e.message || e); }
    pending = null;
    save();
    renderChar();
    if (!/^Loaded/.test(String(r))) console.warn('characters.json: gear loaded, stats not applied:', r);
    return true;
  }
  function chooser(j) {
    const box = document.getElementById('cjsonlist');
    if (!box) return;
    box.innerHTML = '<p class="muted">Pick a character from the file:</p>' + Object.keys(j.characters).map(k => {
      const c = j.characters[k];
      return '<button type="button" data-cjk="' + E(k) + '">' + E(c.name) + ' · ' + E(cap(c.class)) + (c.level ? ' · Lv ' + E(c.level) : '') + '</button> ';
    }).join('');
    box.querySelectorAll('[data-cjk]').forEach(b => { b.onclick = () => use(j, b.dataset.cjk); });
  }
  async function start() {
    const f = await pick(document.getElementById('cjsonfile'));
    if (!f) return;
    let j;
    try { j = JSON.parse(await f.text()); } catch (e) { msg('That file is not valid JSON.', 'bad'); return; }
    const keys = j && j.characters ? Object.keys(j.characters) : [];
    if (!keys.length) { msg('No characters found in that file.', 'warn'); return; }
    if (keys.length === 1) { use(j, keys[0]); return; }
    pending = j; msg('This file has ' + keys.length + ' characters.'); chooser(j);
  }
  charRenderStep(function () {
    try {
      if (state.char) return;
      const box = document.getElementById('cresult');
      if (!box || box.querySelector('#cjsonbtn')) return;
      box.insertAdjacentHTML('beforeend',
        '<div class="card" id="cjsonbox"><h4>Load from characters.json</h4>' +
        '<p class="muted">No lookup needed. Load the characters.json file the Questlog app keeps on your PC. It fills in your stats, skill levels, equipment and soulbind lines.</p>' +
        '<button type="button" id="cjsonbtn">Load characters.json</button> <input type="file" id="cjsonfile" accept=".json" hidden> ' +
        '<span id="cjsonmsg" class="muted"></span><div id="cjsonlist"></div></div>');
      document.getElementById('cjsonbtn').onclick = start;
      if (pending) chooser(pending);
    } catch (e) { console.error(e); }
  });
  window.__charJsonOffline = { use, buildChar };
  if (!state.char) { try { window.renderChar(); } catch (e) {} }
})();

