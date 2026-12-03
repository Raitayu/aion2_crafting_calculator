
/*upgrades-open-soulbind-v1*/
(function () {
  if (window.__upOpenSoulV1) return;
  window.__upOpenSoulV1 = 1;
  const ARROW = /^Reroll\s+(.+?)\s*(?:\u2192|->)\s*(.+)$/;

function decorate() {
  const out = document.getElementById('upout');
  if (!out) return;
  for (const table of out.querySelectorAll('table.u')) {
    const rows = [...table.querySelectorAll('tbody tr')].filter(tr => tr.querySelectorAll('td').length >= 3);
    const isSoul = tr => {
      const ch = tr.querySelectorAll('td')[2].querySelector('.chip');
      return !!ch && ch.textContent.trim() === 'Soulbind';
    };
    if (!rows.some(isSoul)) continue;

    const headRow = table.querySelector('thead tr');
    if (headRow && !headRow.querySelector('[data-upcol]')) {
      const th = document.createElement('th');
      th.dataset.upcol = '1';
      headRow.appendChild(th);
    }

    for (const tr of rows) {
      if (tr.querySelector('[data-upcell]')) continue;
      const tds = tr.querySelectorAll('td');
      const cell = document.createElement('td');
      cell.dataset.upcell = '1';
      cell.style.cssText = 'text-align:center;white-space:nowrap';
      tr.appendChild(cell);
      if (!isSoul(tr)) continue;

      const act = tds[2].querySelector('div');
      const m = act && ARROW.exec(act.textContent.trim());
      const nm = tds[1].querySelector('.u-name'), sl = tds[1].querySelector('.u-slot');
      if (!m || !nm || !sl) continue;

      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'u-btn';
      b.textContent = 'Open in Soulbind Odds';
      b.style.cssText = 'padding:4px 10px;font-size:12px';
      b.dataset.upsoul = '1';
      b.dataset.item = nm.textContent.trim();
      b.dataset.slot = sl.textContent.trim();
      b.dataset.from = m[1];
      b.dataset.to = m[2];
      cell.appendChild(b);
    }
  }
}

  function openInSoulbind(d) {
    const c = state.char;
    if (!c) throw new Error('No character loaded');
    const eq = c.equipment.find(e => {
      const r = CHAR_SLOTS.find(x => x[0] === e.slotPosName);
      return r && r[2] === d.slot && e.name === d.item;
    });
    if (!eq) throw new Error('Could not match the item "' + d.item + '" (' + d.slot + ')');
    const it = c.items[eq.slotPos];
    if (!it || it.error) throw new Error('No item data for ' + d.item);
    const slot = CHAR_SLOTS.find(x => x[0] === eq.slotPosName)[1];
    const pools = soulPools();
    if (!slot || !pools[slot]) throw new Error('No Soulbind pool for ' + d.slot);
    const classes = ['Gladiator'].concat(typeof SOUL_CLASSES !== 'undefined' ? Object.keys(SOUL_CLASSES) : []);
    const cls = c.profile && c.profile.className;
    state.soul.slot = slot;
    if (classes.includes(cls)) state.soul.className = cls;
    const names = new Set(soulPoolFor(pools[slot], slot, state.soul.className).map(p => p[0]));
    const lines = dmgLines(it, eq).map(l => l.name).filter(n => names.has(n)).slice(0, 6);
    state.soul.lines = lines.concat(Array(6 - lines.length).fill(''));
    state.soul.target = names.has(d.to) ? d.to : '';
    state.soul.reroll = lines.indexOf(d.from);
    state.soulLocks = state.soulLocks || Object.create(null);
    state.soulLocks[slot] = [];
    if (state.soulUpgrades) state.soulUpgrades.wanted = [];
    save();
    window.showTab('S');
    renderSoul();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-upsoul]');
    if (!b) return;
    e.preventDefault();
    try { openInSoulbind(b.dataset); }
    catch (err) { console.error(err); alert('Could not open Soulbind Odds: ' + err.message); }
  });

  let queued = false;
  new MutationObserver(() => {
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; decorate(); }); }
  }).observe(document.body, { childList: true, subtree: true });
})();
