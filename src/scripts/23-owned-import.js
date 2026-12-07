

/*owned-import-v2*/
// Bound item id -> id of the plain item (made by tools\bound_pairs_build.py from Item.json)
const OWNED_BOUND_PLAIN = {"503700067":"516150001","503700081":"512100001","530116005":"510116005","530116006":"510116011","530116010":"510116006","530116014":"510116010","530126004":"510126002","530126005":"510126003","530146002":"510146002","530615003":"510615003","530615004":"510615004","530615009":"510615009","530615010":"510615010","530616009":"510616003","530616010":"510616004","530616011":"510616007","530616012":"510616008","530715007":"510715007","530715008":"510715008","530715011":"510715011","530715025":"510715025","530715026":"510715026","530715029":"510715029","530716025":"510716001","530716026":"510716002","530716027":"510716003","530716028":"510716004","530716029":"510716005","530716030":"510716006","530716031":"510716007","530716032":"510716008","530716033":"510716009","530716034":"510716010","530716035":"510716011","530716036":"510716012","530716037":"510716013","530716038":"510716014","530716039":"510716015","530716040":"510716016","530716041":"510716017","530716042":"510716018","530716043":"510716019","530716044":"510716020","530716045":"510716021","530716046":"510716022","530716047":"510716023","530716048":"510716024","530800001":"510800006","530800022":"510800007","531060015":"511060015","531060016":"511060016","531060025":"511060025","531060028":"511060028","531110009":"600590001","531110010":"600590001","531490001":"511490001","532000022":"512100001","532100001":"512100001","534200001":"514200001","535510063":"515810008","535510138":"515810015","535510143":"515810036","535510144":"515810043","535810008":"515810008","535810009":"515810009","535810010":"515810010","535810011":"515810011","535810012":"515810012","535810013":"515810013","535810014":"515810014","535810015":"515810015","535810016":"515810016","535810017":"515810017","535810018":"515810018","535810019":"515810019","535810020":"515810020","535810021":"515810021","535810036":"515810036","535810037":"515810037","535810038":"515810038","535810040":"515810040","535810041":"515810041","535810043":"515810043","535810044":"515810044","535810045":"515810045","535810046":"515810046","535810047":"515810047","535810048":"515810048","535810049":"515810049","535810435":"515810008","535810436":"515810009","535810437":"515810010","535810438":"515810011","535810439":"515810012","535810440":"515810013","535810441":"515810014","535810960":"515810015","535810961":"515810016","535810962":"515810017","535810963":"515810018","535810964":"515810019","535810965":"515810020","535810966":"515810021","535810995":"515810036","535810996":"515810037","535810997":"515810038","535810999":"515810040","535811000":"515810041","535811002":"515810043","535811003":"515810044","535811004":"515810045","535811005":"515810046","535811006":"515810047","535811007":"515810048","535811008":"515810049","535910001":"515910001","535910005":"515910005","535910006":"515910006","535910007":"515910007","535910009":"515910009","535910010":"515910010","535910011":"515910011","535910012":"515910012","535910013":"515910013","535910014":"515910014","535910016":"515910016","535910022":"515910011","535910023":"515910015","535910028":"515910013","535910029":"515910009","535910069":"515910003","535910082":"515910007","535910142":"515910002","535910147":"515910006","535910159":"515910012","535910160":"515910016","535910165":"515910014","535910166":"515910010","535910206":"515910004","535910219":"515910008","536010006":"516010006","536010007":"516010007","536010024":"516010001","536010025":"516010002","536010026":"516010003","536010027":"516010004","536010028":"516010006","536530001":"516530001","560116001":"510116011","560116004":"510116005","560116007":"510116006","560116008":"510116010","560116010":"510116011","561060008":"511060015","561060009":"511060016","561060011":"511060025","561060013":"511060028","562100001":"512100001","562100005":"512100001","562100006":"512100001","562100007":"512100001","562100008":"512100001","562100009":"512100001","562100010":"512100001","562100011":"512100001","562100013":"512100001","566530001":"516530001","600900004":"600590001","630511013":"610511013","630511014":"610511014","630511015":"610511015","630512002":"610512002","630530001":"610530001","630530002":"610530005","630530003":"610530008","630530004":"610530010","630530005":"610530011","630530006":"610530014","630531001":"610531001","630531002":"610531002","630610001":"610610013","630610002":"610610014","630610003":"610610015","630610004":"610610016","630620001":"610620013","630620002":"610620014","630620003":"610620015","630620004":"610620016","630650001":"610650011","630650002":"610650012","630650003":"610650013","630650004":"610650014","630650005":"610650015","630650006":"610650016","630650007":"610650017","630650008":"610650018","630660001":"610660025","630660002":"610660026","630660003":"610660027","630660004":"610660028","630660005":"610660029","630660006":"610660030","630660007":"610660031","630660008":"610660032","630660009":"610660033","630660010":"610660034","630660011":"610660035","630660012":"610660036","630670001":"610670041","630670002":"610670042","630670003":"610670043","630670004":"610670044","630670005":"610670045","630670006":"610670046","630670007":"610670047","630670008":"610670048","630680003":"610680045","630680008":"610680051","630710001":"610710001","630710002":"610710006","630710003":"610710007","630710004":"610710008","630710005":"610710009","630710006":"610710010","630710007":"610710011","630720001":"610720011","630730001":"610730016","630730002":"610730020","630730003":"610730021","630730004":"610730006","630730005":"610730011","630730006":"610730022","630730007":"610730023","630730008":"610730024","630740001":"610740001","630740006":"610740008","630740007":"610740009","630740008":"610740010","630740013":"610740015","660511001":"610511013","660511002":"610511014","660511003":"610511015","660530001":"610530001","660530002":"610530005","660530003":"610530008","660530004":"610530010"};
/*owned-merge-v1*/
(function (root) {
  const MIN_ID = 400000000;
  const isTickets = o => !!(o && o.characters && typeof o.characters === 'object' && Object.values(o.characters).some(c => c && Array.isArray(c.stacks)));
  const isStorage = o => !!(o && !o.characters && o.servers && typeof o.servers === 'object');
  function mergeQuestlogOwned(files) {
    const tickets = files.filter(f => isTickets(f.json)), storages = files.filter(f => isStorage(f.json));
    if (!tickets.length) return null;
    const personal = {}, sharedT = {}, newest = {}, info = { personal: [], from: {} };
    let storageTime = 0;
    for (const f of tickets) for (const [key, c] of Object.entries(f.json.characters)) {
      const sv = key.split(':')[0]; let n = 0;
      personal[sv] = personal[sv] || {}; sharedT[sv] = sharedT[sv] || {};
      for (const t of (c.tickets || [])) newest[sv] = Math.max(newest[sv] || 0, t.at || 0);
      const seen = {};
      for (const s of (c.stacks || [])) {
        const id = +s.item, cnt = +s.count || 0;
        if (s.shared) seen[id] = (seen[id] || 0) + cnt; else { personal[sv][id] = (personal[sv][id] || 0) + cnt; n++; }
      }
      info.personal.push(key.split(':')[1] + ' ' + n);
      for (const [id, cnt] of Object.entries(seen)) sharedT[sv][id] = Math.max(sharedT[sv][id] || 0, cnt);
    }
    const sharedS = {};
    for (const f of storages) {
      storageTime = Math.max(storageTime, f.lastModified || 0);
      for (const [sid, list] of Object.entries(f.json.servers)) { sharedS[sid] = sharedS[sid] || {}; for (const e of list) sharedS[sid][+e.item] = (sharedS[sid][+e.item] || 0) + (+e.count || 0); }
    }
    const servers = {};
    for (const sv of Object.keys(personal)) {
      const haveS = sharedS[sv] && Object.keys(sharedS[sv]).length > 0;
      const useT = !haveS || (newest[sv] && storageTime && storageTime < newest[sv]);
      info.from[sv] = useT ? 'tickets.json' : 'storage.json';
      const total = Object.assign({}, useT ? sharedT[sv] : sharedS[sv]);
      for (const [id, cnt] of Object.entries(personal[sv])) total[id] = (total[id] || 0) + cnt;
      servers[sv] = Object.entries(total).filter(([id, cnt]) => +id >= MIN_ID && !String(id).startsWith('9') && cnt > 0).map(([id, cnt]) => ({ item: +id, count: cnt })).sort((a, b) => a.item - b.item);
    }
    return { json: { servers }, info };
  }
  mergeQuestlogOwned.isTickets = isTickets; mergeQuestlogOwned.isStorage = isStorage;
  root.mergeQuestlogOwned = mergeQuestlogOwned;
  if (typeof module !== 'undefined') module.exports = { mergeQuestlogOwned };
})(typeof window !== 'undefined' ? window : globalThis);
(function () {
  if (window.__ownedImportV2) return;
  const panel = document.getElementById('pOwned');
  if (typeof state === 'undefined' || !panel || typeof allMaterials !== 'function' || typeof renderOwned !== 'function') { console.error('Owned import NOT applied: base calculator not found'); window.__ownedImportV2 = 'missing'; return; }
  window.__ownedImportV2 = 1;
  const IDN = (() => { const o = Object.assign({}, OWNED_ID_NAMES); const names = window.__ITEM_NAMES; if (!names) console.error('Item names missing: some storage item IDs will be unknown'); let id = 0; for (const d of "1tkguq,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1hzt,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,1a,1,1,1,1,1,1,1,1,1,1,1,1,1,7mx,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,2hdkp,1,3,1,4,1,1,1,1,2,1,1,2,1,n,1,18,1,1,1,1,1,1,1,1,1,1,1,1,1,7mz,1,1,2,1,1,2,1,1,1,1,1,n,1,1,7or,1,1,3,1,1,3,1,1,1,1,7ps,1,3,1,1,1,1,1klogo,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,j,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mj,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1hzs,1,3,1,5,1,1,1,1,2,1,1,2,1,h,1,1,i,1,2,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mk,1,1,2,1,1,2,1,1,1,1,1,n,1,f,1,1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,3,1,1,1,7ne,1,1,3,1,1,3,1,1,1,1,t,5,5,1,1,1,8,1,1,1,7ob,1,3,1,1,1,1,1n5udg,1,1,2,1,1,2,1,h,1,1,n,3,14,1,1,1,1,1,1,1,1,1,1,1,1,1,7ms,1,1,1,7pn,1,1,1,7pw,1,1i0b,1,1,2,1,1,2,1,h,1,1,m,2,1,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mq,1,1,1,7pn,1,1,1,7pw,1,1i0b,1,1,2,1,1,2,1,h,1,1,m,2,1,3,7,1,w,1,1,1,1,1,1,1,1,1,1,1,1,1,7mq,1,1,1,7pn,1,1,1,7pw,1,1pq7,1,7pr,1,7pd,3".split(',')) { id += parseInt(d, 36); const e = names && names.get(String(id)); if (e) o[id] = e[1]; } return o; })(), MKT = new Set(OWNED_MARKET_ITEMS.slice());
  const isBound = n => /\(Bound\)$/.test(n);
  const listable = n => !isBound(n) && (MKT.has(n) || (typeof catalog !== 'undefined' && catalog.has(n)));
  // Bound copies of an item have the id of the plain item plus 20,000,000 (or 50,000,000), for example 511351001 Lesser Abyssal Manastone and 531351001 / 561351001 (Bound)
  const idName = id => { if (IDN[id]) return IDN[id]; const bp = typeof OWNED_BOUND_PLAIN !== 'undefined' && OWNED_BOUND_PLAIN[id]; if (bp && IDN[bp] && !isBound(IDN[bp])) return IDN[bp] + ' (Bound)'; const v = +id; for (const off of [20000000, 50000000]) { const b = IDN[String(v - off)]; if (b && !isBound(b)) return b + ' (Bound)'; } return null; };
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
  box.innerHTML = '<b>Import storage</b> <span class="muted">(JSON export with item IDs and counts, for example your Questlog storage file; pick tickets.json and storage.json together from %APPDATA%/Questlog/aion-2 and the app combines them, counting the shared server storage once; other item-and-count JSON files also work)</span><br>' +
    '<input type="file" id="oimpf" accept=".json,application/json" multiple> ' +
    '<label>Then <select id="oimpm"><option value="replace">replace the owned quantities of these items</option><option value="add">add to what I already entered</option></select></label> ' +
    '<label><input type="checkbox" id="oimpb" checked> include bound items (listed separately, never counted as Market value)</label> <button id="oimpgo" disabled>Import</button><div id="oimps" class="muted"></div>';
  const sum = $o('osummary'); sum.parentNode.insertBefore(box, sum);
  let texts = [];
  $o('oimpf').onchange = async () => { texts = []; for (const f of $o('oimpf').files) texts.push([f.name, await f.text(), f.lastModified]); $o('oimpgo').disabled = !texts.length; $o('oimps').textContent = texts.length + ' file(s) loaded.'; };
  function collect(o, path, out) {
    if (Array.isArray(o)) {
      if (o.length && o.every(x => x && typeof x === 'object' && ('item' in x || 'itemId' in x) && ('count' in x || 'quantity' in x))) out.push({ path, rows: o });
      else o.forEach((x, i) => collect(x, path + '[' + i + ']', out));
    } else if (o && typeof o === 'object') for (const k of Object.keys(o)) collect(o[k], path ? path + '.' + k : k, out);
  }
  $o('oimpgo').onclick = () => {
    const qid = /^W/.test(String(server)) ? null : String(+server - 10000), tot = new Map(), notes = [];
    const parsed = [];
    for (const [name, txt, lm] of texts) { try { parsed.push({ name, json: JSON.parse(txt), lastModified: lm }); } catch (e) { notes.push(name + ': not valid JSON'); } }
    let inputs = parsed;
    if (typeof mergeQuestlogOwned === 'function' && parsed.some(p => mergeQuestlogOwned.isTickets(p.json))) {
      const mq = mergeQuestlogOwned(parsed);
      inputs = [{ name: 'Questlog (tickets.json + storage.json)', json: mq.json }].concat(parsed.filter(p => !mergeQuestlogOwned.isTickets(p.json) && !mergeQuestlogOwned.isStorage(p.json)));
      notes.push('Questlog: server storage taken from ' + Object.entries(mq.info.from).map(([s, f]) => f + ' (server ' + s + ')').join(', ') + '; personal stacks per character: ' + mq.info.personal.join(', ') + '.');
      if (!parsed.some(p => mergeQuestlogOwned.isStorage(p.json))) notes.push('Tip: pick storage.json together with tickets.json if you also want items that are only in your server storage and not shown yet.');
    }
    for (const { name, json: j } of inputs) {
      const found = []; collect(j, '', found); let used = 0;
      for (const f of found) {
        const m = /(?:^|\.)servers\.(\d+)/.exec(f.path);
        if (m && m[1] !== qid) { notes.push(name + ': skipped ' + f.path + ' (not this server)'); continue; }
        used++; for (const r of f.rows) { const id = String(r.item ?? r.itemId), c = +(r.count ?? r.quantity) || 0; if (c > 0) tot.set(id, (tot.get(id) || 0) + c); }
      }
      if (!used) notes.push(name + ': nothing found for this server');
    }
    const inc = $o('oimpb').checked, byName = new Map(), unk = new Map(); let unknown = 0, skipped = 0, units = 0, bt = 0;
    for (const [id, c] of tot) {
      const n = idName(id); if (!n) { unknown++; unk.set(id, (unk.get(id) || 0) + c); continue; }
      if (!listable(n)) { if (!inc) { skipped++; continue; } bt++; }
      byName.set(n, (byName.get(n) || 0) + c); units += c;
    }
    const add = $o('oimpm').value === 'add';
    for (const [n, c] of byName) state.inv[n] = (add ? (state.inv[n] || 0) : 0) + c;
    save(); render(); window.renderOwned();
    $o('oimps').innerHTML = `Imported ${byName.size} item types (${fmt(units)} items), of which ${bt} are bound or not listable. Skipped: ${unknown} unknown item ID(s)${unknown ? ' (' + [...unk].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([i, c]) => i + ' x' + c).join(', ') + (unk.size > 12 ? ', ...' : '') + ')' : ''}${skipped ? ', ' + skipped + ' bound item type(s)' : ''}.` + (notes.length ? '<br>' + notes.map(esc).join('<br>') : '');
  };
  window.renderOwned();
})();

