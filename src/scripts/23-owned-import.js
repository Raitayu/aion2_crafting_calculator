

/*owned-import-v2*/
(function () {
  if (window.__ownedImportV2) return;
  const panel = document.getElementById('pOwned');
  if (typeof state === 'undefined' || !panel || typeof allMaterials !== 'function' || typeof renderOwned !== 'function') { console.error('Owned import NOT applied: base calculator not found'); window.__ownedImportV2 = 'missing'; return; }
  window.__ownedImportV2 = 1;
  const IDN = (() => { const o = Object.assign({}, OWNED_ID_NAMES); const names = window.__ITEM_NAMES; if (!names) console.error('Item names missing: some storage item IDs will be unknown'); let id = 0; for (const d of "1tkguq,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,2hdkp,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,18,1,1,1,1,1,1,1,1,1,1,1,1,1,7mz,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1klogo,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,j,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mj,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1n5udg,1,1,2,1,1,2,1,h,1,1,n,3,14,1,1,1,1,1,1,1,1,1,1,1,1,1,7ms,1,1,1,7pn,1,1,1,7pw,1,1i0b,1,1,2,1,1,2,1,h,1,1,m,2,1,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mq,1,1,1,7pn,1,1,1,7pw,1,1i0b,1,1,2,1,1,2,1,h,1,1,m,2,1,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mq,1,1,1,7pn,1,1,1,7pw,1,1pq7,1,7pr,1,7pd,3".split(',')) { id += parseInt(d, 36); const e = names && names.get(String(id)); if (e) o[id] = e[1]; } return o; })(), MKT = new Set(OWNED_MARKET_ITEMS.slice());
  const isBound = n => /\(Bound\)$/.test(n);
  const listable = n => !isBound(n) && (MKT.has(n) || (typeof catalog !== 'undefined' && catalog.has(n)));
  const origAM = window.allMaterials;
  window.allMaterials = function () { const m = origAM.apply(this, arguments); for (const k of Object.keys(state.inv || {})) if (!m.has(k)) m.set(k, 'Other'); return m; };
  const origRO = window.renderOwned;
  const $o = id => document.getElementById(id);
  let bound = $o('obound');
  if (!bound) { bound = document.createElement('div'); bound.id = 'obound'; const tbl = $o('otable'); tbl.parentNode.insertBefore(bound, tbl.nextSibling); }
  window.renderOwned = function () {
    const stash = {};
    for (const k of Object.keys(state.inv || {})) if (state.inv[k] && !listable(k)) { stash[k] = state.inv[k]; delete state.inv[k]; }
    try { origRO.apply(this, arguments); } finally { Object.assign(state.inv, stash); }
    const names = Object.keys(stash).sort(), units = names.reduce((s, k) => s + stash[k], 0), s = $o('osummary');
    if (s) s.textContent = s.textContent.replace(/^Net if sold:/, 'Net if listed on the Market:');
    bound.innerHTML = names.length ? `<h3>Bound or not listable (${names.length} item types, ${fmt(units)} items, not counted above)</h3><div class="scroll"><table><tr><th>Item</th><th>Owned</th><th>Why</th></tr>` + names.map(k => `<tr><td>${esc(k)}</td><td><input class="qtyin" type="number" min="0" step="1" data-ob="${esc(k)}" value="${stash[k]}"></td><td class="muted">${isBound(k) ? 'Bound item' : 'Not sold on the Market'}</td></tr>`).join('') + '</table></div>' : '';
    bound.querySelectorAll('[data-ob]').forEach(e => e.onchange = () => { const n = e.dataset.ob, v = Math.max(0, Math.floor(+e.value || 0)); if (v) state.inv[n] = v; else delete state.inv[n]; save(); window.renderOwned(); });
  };
  const box = document.createElement('div'); box.id = 'oimp'; box.style.cssText = 'margin:8px 0;padding:8px;border:1px solid #344155;border-radius:8px';
  box.innerHTML = '<b>Import storage</b> <span class="muted">(JSON export with item IDs and counts, for example your Questlog storage file; you can pick several files, such as server storage and character storage)</span><br>' +
    '<input type="file" id="oimpf" accept=".json,application/json" multiple> ' +
    '<label>Then <select id="oimpm"><option value="replace">replace the owned quantities of these items</option><option value="add">add to what I already entered</option></select></label> ' +
    '<label><input type="checkbox" id="oimpb" checked> include bound items (listed separately, never counted as Market value)</label> <button id="oimpgo" disabled>Import</button><div id="oimps" class="muted"></div>';
  const sum = $o('osummary'); sum.parentNode.insertBefore(box, sum);
  let texts = [];
  $o('oimpf').onchange = async () => { texts = []; for (const f of $o('oimpf').files) texts.push([f.name, await f.text()]); $o('oimpgo').disabled = !texts.length; $o('oimps').textContent = texts.length + ' file(s) loaded.'; };
  function collect(o, path, out) {
    if (Array.isArray(o)) {
      if (o.length && o.every(x => x && typeof x === 'object' && ('item' in x || 'itemId' in x) && ('count' in x || 'quantity' in x))) out.push({ path, rows: o });
      else o.forEach((x, i) => collect(x, path + '[' + i + ']', out));
    } else if (o && typeof o === 'object') for (const k of Object.keys(o)) collect(o[k], path ? path + '.' + k : k, out);
  }
  $o('oimpgo').onclick = () => {
    const qid = /^W/.test(String(server)) ? null : String(+server - 10000), tot = new Map(), notes = [];
    for (const [name, txt] of texts) {
      let j; try { j = JSON.parse(txt); } catch (e) { notes.push(name + ': not valid JSON'); continue; }
      const found = []; collect(j, '', found); let used = 0;
      for (const f of found) {
        const m = /(?:^|\.)servers\.(\d+)/.exec(f.path);
        if (m && m[1] !== qid) { notes.push(name + ': skipped ' + f.path + ' (not this server)'); continue; }
        used++; for (const r of f.rows) { const id = String(r.item ?? r.itemId), c = +(r.count ?? r.quantity) || 0; if (c > 0) tot.set(id, (tot.get(id) || 0) + c); }
      }
      if (!used) notes.push(name + ': nothing found for this server');
    }
    const inc = $o('oimpb').checked, byName = new Map(); let unknown = 0, skipped = 0, units = 0, bt = 0;
    for (const [id, c] of tot) {
      const n = IDN[id]; if (!n) { unknown++; continue; }
      if (!listable(n)) { if (!inc) { skipped++; continue; } bt++; }
      byName.set(n, (byName.get(n) || 0) + c); units += c;
    }
    const add = $o('oimpm').value === 'add';
    for (const [n, c] of byName) state.inv[n] = (add ? (state.inv[n] || 0) : 0) + c;
    save(); render(); window.renderOwned();
    $o('oimps').innerHTML = `Imported ${byName.size} item types (${fmt(units)} items), of which ${bt} are bound or not listable. Skipped: ${unknown} unknown item ID(s)${skipped ? ', ' + skipped + ' bound item type(s)' : ''}.` + (notes.length ? '<br>' + notes.map(esc).join('<br>') : '');
  };
  window.renderOwned();
})();

