
/*soulbind-tracker-v1*/
(function () {
  if (window.soulTrackerV1) return;
  if (typeof state === 'undefined' || typeof renderSoul !== 'function') { console.error('Soulbind tracker NOT applied: state or renderSoul not found'); window.soulTrackerV1 = 'missing'; return; }
  window.soulTrackerV1 = 1;

  const KEY = 'aion2v1soultrack';
  const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = x => Math.round(x).toLocaleString();
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }
  if (!db || typeof db !== 'object' || !db.slots) db = { slots: {}, cost: 0 };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.error('Reroll tracker could not save: ' + e.message); } };
  const rec = slot => (db.slots[slot] ||= { name: '', cur: [], past: [] });

  const lineLabel = i => (typeof SOUL_LINES !== 'undefined' && SOUL_LINES[i]) ? SOUL_LINES[i] : 'Line ' + (i + 1);
  const statLabel = n => { try { return typeof soulLabel === 'function' ? soulLabel(state.soul.slot, n) : n; } catch (e) { return n; } };
  const when = t => { const d = new Date(t); return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };

  function fillPending() {
    const r = rec(state.soul.slot), last = r.cur[r.cur.length - 1];
    if (!last || last.to !== undefined) return;
    const now = state.soul.lines[last.pos];
    if (now && now !== last.from) { last.to = now; persist(); }
  }

  function render() {
    const out = document.getElementById('sresult');
    if (!out) return;
    let p = document.getElementById('soul-tracker');
    if (!p) { p = document.createElement('details'); p.id = 'soul-tracker'; p.open = true; out.before(p); }
    const slot = state.soul.slot, r = rec(slot), n = r.cur.length;
    const life = n + r.past.reduce((a, x) => a + x.n, 0), cost = Number(db.cost) || 0;
    const pos = +state.soul.reroll, from = pos >= 0 ? state.soul.lines[pos] : '';
    const last = r.cur[n - 1], pending = last && last.to === undefined;
    const rows = r.cur.slice(-10).reverse().map((e, i) => '<tr><td>' + (n - i) + '</td><td>' + esc2(when(e.t)) + '</td><td>' + esc2(lineLabel(e.pos)) + '</td><td>' + esc2(statLabel(e.from)) + '</td><td>' + (e.to === undefined ? '<span class="muted">waiting</span>' : e.to === '?' ? '<span class="muted">not recorded</span>' : esc2(statLabel(e.to))) + '</td></tr>').join('');
    const past = r.past.slice().reverse().map(x => '<tr><td>' + esc2(x.name || '(unnamed)') + '</td><td>' + x.n + '</td><td>' + esc2(when(x.t)) + '</td></tr>').join('');
    p.innerHTML =
      '<summary>Reroll tracker: ' + esc2(slot) + ' (' + n + ' on this item)</summary>' +
      '<div class="char-form"><label>Item name (optional) <input id="sttk-name" value="' + esc2(r.name) + '" style="width:200px" autocomplete="off"></label>' +
      '<label>Cost per reroll, kina (optional) <input id="sttk-cost" type="number" min="0" step="1" value="' + (cost || '') + '" style="width:110px"></label></div>' +
      '<p><span class="big">' + n + '</span> rerolls on this item · ' + life + ' on this slot across ' + (r.past.length + 1) + ' item' + (r.past.length ? 's' : '') + (cost ? ' · spent ' + num(n * cost) + ' kina on this item' : '') + '</p>' +
      '<p><button type="button" data-sttk="log"' + (from ? '' : ' disabled') + '>Log reroll' + (from ? ' of ' + esc2(lineLabel(pos)) + ' (' + esc2(statLabel(from)) + ')' : '') + '</button> ' +
      '<button type="button" data-sttk="undo"' + (n ? '' : ' disabled') + '>Undo last</button> ' +
      '<button type="button" data-sttk="new"' + (n ? '' : ' disabled') + '>Item finished, start a new one</button> ' +
      '<button type="button" data-sttk="reset">Clear this slot</button></p>' +
      (pending ? '<p class="warn">Waiting for the new stat on ' + esc2(lineLabel(last.pos)) + '. Set it in the lines above and it is recorded automatically.</p>' : '') +
      '<p class="muted">Press Log reroll when you reroll in the game. The line to reroll is the one chosen in the calculator. The calculator does not see the game, so a reroll you forget to log is not counted.</p>' +
      (rows ? '<div class="scroll"><table><tr><th>#</th><th>When</th><th>Line</th><th>Was</th><th>Became</th></tr>' + rows + '</table></div>' : '') +
      (past ? '<h4>Finished items on this slot</h4><div class="scroll"><table><tr><th>Item</th><th>Rerolls</th><th>Finished</th></tr>' + past + '</table></div>' : '');
  }

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-sttk]');
    if (!b || b.disabled) return;
    const a = b.dataset.sttk, slot = state.soul.slot, r = rec(slot);
    if (a === 'log') {
      const pos = +state.soul.reroll, from = pos >= 0 ? state.soul.lines[pos] : '';
      if (!from) { alert('Choose a line to reroll first.'); return; }
      const last = r.cur[r.cur.length - 1];
      if (last && last.to === undefined) last.to = '?';
      r.cur.push({ t: Date.now(), pos, from });
    } else if (a === 'undo') {
      r.cur.pop();
    } else if (a === 'new') {
      const nm = prompt('Name of the item you just finished (optional):', r.name || '');
      if (nm === null) return;
      r.past.push({ name: nm.trim(), n: r.cur.length, t: Date.now(), log: r.cur });
      r.cur = []; r.name = '';
    } else if (a === 'reset') {
      if (!confirm('Delete all tracked rerolls for ' + slot + '? This cannot be undone.')) return;
      delete db.slots[slot];
    }
    persist(); render();
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === 'sttk-name') { rec(state.soul.slot).name = t.value.trim(); persist(); }
    else if (t.id === 'sttk-cost') { db.cost = Math.max(0, Number(t.value) || 0); persist(); render(); }
  });

  const oRender = renderSoul;
  window.renderSoul = function () {
    const r = oRender.apply(this, arguments);
    try { fillPending(); render(); } catch (err) { console.error(err); }
    return r;
  };
  try { render(); } catch (err) { console.error(err); }
})();
