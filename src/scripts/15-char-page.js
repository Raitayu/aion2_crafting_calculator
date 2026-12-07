

/*char-page-v5*/
(function () {
  if (window.__charPageV5) return;
  const pc = document.getElementById('pChar');
  if (typeof state === 'undefined' || typeof renderChar !== 'function' || !pc || !window.__charJsonOffline || !document.getElementById('cname')) {
    console.error('Character page v5 NOT applied: needs the character page and the characters.json loader (char-json-full-v3)');
    window.__charPageV5 = 'missing';
    return;
  }
  window.__charPageV5 = 1;
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  const $id = id => document.getElementById(id);
  const srvName = id => { try { const s = DATA.servers.find(x => String(x.id - 10000) === String(id)); return s ? s.name : 'Server ' + id; } catch (e) { return 'Server ' + id; } };

  // ---------- style
  const css = document.createElement('style'); css.id = 'ccstyle';
  css.textContent = `
#pChar > section > h2{margin-bottom:.2rem}
#pChar .cc-lead{color:#aab6c9;margin:.2rem 0 .8rem;font-size:14px}
#pChar .cc-sources{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin:10px 0}
#pChar .cc-src{background:linear-gradient(135deg,#1c2738,#101925);border:1px solid #344155;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:9px}
#pChar .cc-h{display:flex;align-items:center;gap:9px;font-weight:700;color:#e5eaf2;font-size:15px}
#pChar .cc-n{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#26344a;color:#e8c577;font-weight:800;font-size:12px}
#pChar .cc-body{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}
#pChar .cc-body label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#aab6c9;margin:0;flex:1 1 140px}
#pChar .cc-body input,#pChar .cc-body select{width:100%!important;box-sizing:border-box;border-radius:8px;padding:8px 10px}
#pChar .cc-btn,#pChar .cc-body button{background:linear-gradient(135deg,#3a4d6b,#2a3a52);border:1px solid #52617a;border-radius:9px;padding:8px 14px;color:#e8c577;font-weight:700;cursor:pointer}
#pChar .cc-btn:hover,#pChar .cc-body button:hover{border-color:#e8c577}
#pChar .cc-s{font-size:12.5px;color:#aab6c9;line-height:1.4}
#pChar .cc-pick{width:100%}
#pChar .cc-pick label{flex:1 1 100%}
#pChar #cstatus{min-height:1.2em}
#pChar .char-card.cc-hero{position:relative;overflow:hidden;gap:1.3rem;background:linear-gradient(135deg,#2d3a52,#101925 70%);border:1px solid #52617a;border-radius:16px;padding:16px 20px;margin:14px 0;box-shadow:0 6px 18px rgba(0,0,0,.28)}
#pChar .char-card.cc-hero:before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:linear-gradient(#e8c577,#b8923c)}
#pChar .cc-hero .char-pic{width:104px;height:104px;border:2px solid #e8c577;box-shadow:0 0 0 4px rgba(232,197,119,.12)}
#pChar .cc-name{font-size:26px;font-weight:800;color:#e8c577;margin:0 0 6px}
#pChar .cc-chips{display:flex;flex-wrap:wrap;gap:7px;margin:4px 0}
#pChar .cc-chip{background:#141d2a;border:1px solid #344155;border-radius:999px;padding:3px 11px;font-size:12.5px;color:#c5d0e3}
#pChar .cc-chip.hl{border-color:#8a7a4a;color:#e8c577;font-weight:700}
#pChar .cc-stats{display:flex;flex-wrap:wrap;gap:12px;margin-top:8px}
#pChar .cc-stat{background:#0f1722;border:1px solid #26344a;border-radius:10px;padding:6px 12px}
#pChar .cc-stat b{display:block;font-size:20px;color:#e5eaf2}#pChar .cc-stat span{font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#aab6c9}
#pChar .cc-stat.ok{border-color:#3f6b45}#pChar .cc-stat.ok b{color:#8fd694}#pChar .cc-stat.bad{border-color:#7a3b3b}#pChar .cc-stat.bad b{color:#ff9a9a}
#pChar .cc-when{font-size:12px;color:#7f8ca3;margin-top:6px}
#pChar .cc-empty{border:1px dashed #344155;border-radius:14px;padding:22px;text-align:center;color:#aab6c9;margin:14px 0}
#pChar .dmg-box{background:#101925;border:1px solid #344155;border-radius:14px;padding:6px 16px 12px;margin:14px 0}
#pChar .dmg-box>summary{cursor:pointer;font-weight:800;font-size:16px;color:#e8c577;padding:8px 0}
#pChar .dmg-box h4{color:#e8c577;margin:1.1rem 0 .3rem;font-size:14px;letter-spacing:.04em;text-transform:uppercase}
#pChar .dmg-f input,#pChar .dmg-f select{border-radius:8px;padding:7px 9px}
#pChar .dmg-f span{font-size:12px}
#pChar .dmg-box table,#pChar #cresult table{border-collapse:separate;border-spacing:0 5px;width:100%}
#pChar .dmg-box th,#pChar #cresult th{color:#aab6c9;font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding:4px 10px;font-weight:600}
#pChar .dmg-box td,#pChar #cresult td{background:#141d2a;padding:8px 10px;vertical-align:middle}
#pChar .dmg-box td:first-child,#pChar #cresult td:first-child{border-radius:10px 0 0 10px}
#pChar .dmg-box td:last-child,#pChar #cresult td:last-child{border-radius:0 10px 10px 0}
#pChar .dmg-box tr.best td{background:#2b2a1d;box-shadow:inset 0 0 0 1px #8a7a4a}
#pChar .dmg-box tr.best td:first-child{box-shadow:inset 3px 0 0 #e8c577,inset 0 0 0 1px #8a7a4a}
#pChar details#dmgworth,#pChar details.cc-last{background:#0f1722;border:1px solid #26344a;border-radius:12px;padding:6px 14px;margin:12px 0}
#pChar details#dmgworth>summary,#pChar details.cc-last>summary{cursor:pointer;font-weight:700;color:#e8c577}
#pChar details.cc-last{margin-top:18px}
#pChar details.cc-last .card{border:0;background:transparent;padding:6px 0}
#pChar #dmgrankwrap button,#pChar .dmg-box button{border-radius:8px}
#pChar .dmg-box button{background:#26344a;border:1px solid #52617a;color:#e5eaf2;padding:5px 11px;cursor:pointer}
#pChar .dmg-box button:hover{border-color:#e8c577}
#pChar textarea{width:100%;box-sizing:border-box;border-radius:10px;background:#101925;color:#e5eaf2;border:1px solid #344155;padding:8px}`;
  document.head.appendChild(css);

  // ---------- source cards (the existing inputs and buttons are moved, so their handlers keep working)
  function build() {
    const sec = pc.querySelector('section');
    if (!sec || sec.dataset.cc) return;
    sec.dataset.cc = '1';
    const lead = sec.querySelector(':scope > p.muted');
    if (lead) { lead.className = 'cc-lead'; lead.innerHTML = 'Load a character in one of three ways. Looking up and links need the planner program, like Fetch prices does; the file needs nothing.'; }
    const nameL = $id('cname').closest('label'), srvL = $id('cserver').closest('label'), linkL = $id('clink').closest('label');
    const look = $id('clookup'), load = $id('cload'), refresh = $id('crefresh'), status = $id('cstatus');
    nameL.firstChild.textContent = 'Character name '; srvL.firstChild.textContent = 'Server '; linkL.firstChild.textContent = 'Paste a character link ';
    const wrap = document.createElement('div'); wrap.className = 'cc-sources';
    wrap.innerHTML =
      '<div class="cc-src"><div class="cc-h"><span class="cc-n">1</span>Look up by name</div><div class="cc-body" id="cc1"></div></div>' +
      '<div class="cc-src"><div class="cc-h"><span class="cc-n">2</span>Use a character link</div><div class="cc-body" id="cc2"></div></div>' +
      '<div class="cc-src"><div class="cc-h"><span class="cc-n">3</span>Load characters.json</div><div class="cc-body" id="cc3"></div></div>';
    sec.insertBefore(wrap, status);
    $id('cc1').append(nameL, srvL, look);
    $id('cc2').append(linkL, load, refresh);
    $id('cc3').innerHTML = '<button type="button" id="ccFileBtn">Choose characters.json…</button><input type="file" id="ccFileIn" accept=".json" hidden>' +
      '<div class="cc-s" id="ccFileMsg">The Questlog app keeps this file at <code>%appdata%\\Questlog\\aion-2</code>. It is read in your browser only. You can pick any character in it.</div>' +
      '<div class="cc-pick" id="ccPick" hidden><label>Character in this file<select id="ccSel"></select></label></div>';
    sec.querySelectorAll(':scope > .char-form').forEach(f => f.remove());
    $id('ccFileBtn').onclick = start;
    $id('ccSel').onchange = e => { const k = e.target.value; if (k && window.__ccFile) useChar(window.__ccFile, k); };
  }
  function fmsg(t, cls) { const m = $id('ccFileMsg'); if (m) { m.textContent = t; m.className = 'cc-s' + (cls ? ' ' + cls : ''); } }
  async function pickFile() {
    if (window.showOpenFilePicker) {
      try { const [h] = await window.showOpenFilePicker({ id: 'questlog-characters', types: [{ description: 'JSON file', accept: { 'application/json': ['.json'] } }] }); return await h.getFile(); }
      catch (e) { if (e && e.name === 'AbortError') return null; }
    }
    return new Promise(res => { const fi = $id('ccFileIn'); fi.value = ''; fi.onchange = () => res(fi.files[0] || null); fi.click(); });
  }
  function fillSelect(j, selectKey) {
    const keys = Object.keys(j.characters), sel = $id('ccSel');
    keys.sort((a, b) => String(j.characters[a].name).localeCompare(String(j.characters[b].name)));
    sel.innerHTML = '<option value="">Choose a character…</option>' + keys.map(k => { const c = j.characters[k]; return '<option value="' + E(k) + '"' + (k === selectKey ? ' selected' : '') + '>' + E(c.name) + ' · ' + E(cap(c.class)) + (c.level ? ' · Lv ' + E(c.level) : '') + ' · ' + E(srvName(c.server)) + '</option>'; }).join('');
    $id('ccPick').hidden = false;
  }
  function useChar(j, key) {
    try { window.__charJsonOffline.use(j, key); fmsg('Loaded ' + j.characters[key].name + '. Pick another character from the list to switch.'); }
    catch (e) { fmsg('Could not load that character: ' + e.message, 'bad'); console.error(e); }
  }
  async function start() {
    const f = await pickFile(); if (!f) return;
    let j; try { j = JSON.parse(await f.text()); } catch (e) { fmsg('That file is not valid JSON.', 'bad'); return; }
    const keys = j && j.characters ? Object.keys(j.characters) : [];
    if (!keys.length) { fmsg('No characters found in that file.', 'warn'); return; }
    window.__ccFile = j;
    const curName = state.char && state.char.profile && String(state.char.profile.characterName || '').toLowerCase();
    const curKey = keys.find(k => String(j.characters[k].name || '').toLowerCase() === curName);
    fillSelect(j, '');
    if (keys.length === 1) { $id('ccSel').value = keys[0]; useChar(j, keys[0]); return; }
    fmsg('This file has ' + keys.length + ' characters. Choose one to load it.' + (curKey ? ' (Your current character is in the list.)' : ''));
  }

  // ---------- Accuracy and Critical Hit against the target (same numbers as the damage panel)
  function resStats() {
    try {
      if (typeof dmgSheet !== 'function' || typeof dmgBuffed !== 'function' || typeof dmgAccTotal !== 'function') return [];
      const u = (state.ui && state.ui.dmg) || {};
      if (typeof DMG_CORE !== 'undefined' && DMG_CORE.filter(k => u[k] !== undefined && u[k] !== '' && u[k] !== null).length < 4) return [];
      const s = dmgSheet(), b = dmgBuffed(s), back = s.side === 'back';
      return [
        { k: 'acc', label: 'Accuracy', val: dmgAccTotal(s), need: +s.accReq || 0 },
        { k: 'crit', label: 'Critical Hit', val: b.crit + (back ? b.backCrit : b.frontCrit), need: +s.critResist || 0 }
      ];
    } catch (e) { return []; }
  }
  const resBadges = () => resStats().map(r => '<div class="cc-stat ' + (r.val >= r.need ? 'ok' : 'bad') + '" data-res="' + r.k + '" title="Target ' + Number(r.need).toLocaleString('en-US') + '"><b>' + Math.round(r.val).toLocaleString('en-US') + '</b><span>' + r.label + '</span></div>').join('');
  function refreshBadges() {
    const row = pc.querySelector('.cc-stats'); if (!row) return;
    row.querySelectorAll('[data-res]').forEach(n => n.remove());
    row.insertAdjacentHTML('beforeend', resBadges());
  }
  window.__ccResist = resStats;
  // ---------- hero card, collapsed last-resort box, empty state
  function decorate() {
    build();
    const box = $id('cresult'); if (!box) return;
    const old = box.querySelector('#cjsonbox'); if (old) old.remove();
    const c = state.char;
    if (!c) {
      if (!box.querySelector('.cc-empty') && !box.querySelector('.char-card')) box.innerHTML = '<div class="cc-empty"><b>No character loaded yet</b><br>Look one up, paste a link, or load your characters.json above.</div>';
      return;
    }
    const card = box.querySelector('.char-card');
    if (card && !card.classList.contains('cc-hero')) {
      const p = c.profile || {}, ilv = (c.attrs || []).find(a => a.type === 'ItemLevel'), pic = card.querySelector('.char-pic');
      card.classList.add('cc-hero');
      const when = c.at ? new Date(c.at).toLocaleString('en-GB') : '';
      const meta = document.createElement('div'); meta.className = 'char-meta';
      meta.innerHTML = '<div class="cc-name">' + E(p.characterName || '') + '</div><div class="cc-chips">' +
        '<span class="cc-chip hl">' + E(p.className || '') + '</span>' +
        (p.characterLevel != null ? '<span class="cc-chip">Level ' + E(p.characterLevel) + '</span>' : '') +
        (p.raceName ? '<span class="cc-chip">' + E(p.raceName) + '</span>' : '') +
        (p.serverName ? '<span class="cc-chip">' + E(p.serverName) + '</span>' : '') +
        (p.titleName ? '<span class="cc-chip">' + E(p.titleName) + '</span>' : '') + '</div>' +
        '<div class="cc-stats">' + (p.combatPower != null ? '<div class="cc-stat"><b>' + Number(p.combatPower).toLocaleString('en-US') + '</b><span>Combat power</span></div>' : '') +
        (ilv && Number.isFinite(+ilv.value) ? '<div class="cc-stat"><b>' + Number(ilv.value).toLocaleString('en-US') + '</b><span>Item level</span></div>' : '') + resBadges() + '</div>' +
        (when ? '<div class="cc-when">Loaded ' + E(when) + '</div>' : '');
      card.innerHTML = ''; if (pic) card.appendChild(pic); card.appendChild(meta);
    }
    const pb = box.querySelector('#dmgpastebox');
    if (pb && !pb.closest('.cc-last')) {
      const det = document.createElement('details'); det.className = 'cc-last';
      det.innerHTML = '<summary>Last resort: enter your stats by hand</summary><p class="cc-s">Only needed if the stats did not load from your character. You can load the file for your current character here, or paste the Stats list from the Questlog app.</p>';
      pb.parentNode.insertBefore(det, pb); det.appendChild(pb);
    }
  }
  charRenderStep(function () { try { decorate(); } catch (e) { console.error(e); } });
  document.addEventListener('change', e => { if (pc.contains(e.target)) setTimeout(() => { try { refreshBadges(); } catch (x) { console.error(x); } }, 0); }, true);
  // the speed patch re-renders without going through window.renderChar, so decorate whenever the result box changes
  const res = $id('cresult');
  if (res) { let q = 0; new MutationObserver(() => { if (q) return; q = requestAnimationFrame(() => { q = 0; try { decorate(); } catch (e) { console.error(e); } }); }).observe(res, { childList: true }); }
  // a clearer message when the old stats loader cannot find the loaded character in the file
  if (typeof window.dmgApplyJsonStep === 'function') window.dmgApplyJsonStep(function (text, r) { return /was not found in the file/.test(String(r)) ? r + ' To load a different character from a file, use "Load characters.json" at the top of this page.' : r; });
  try { decorate(); if (state.char) renderChar(); } catch (e) { console.error(e); }
})();

