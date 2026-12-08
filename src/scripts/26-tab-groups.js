
/*tab-groups-v1*/
(function () {
  if (window.tabGroupsV1) return;
  const bar = document.querySelector('.main-tabs');
  if (!bar) { console.error('Tab groups NOT applied: tab bar not found'); window.tabGroupsV1 = 0; return; }
  window.tabGroupsV1 = 1;
  const GROUPS = [
  { key: 'craft', label: 'Crafting & Market', ids: ['tabP', 'tabC', 'tabM', 'tabO', 'tabK', 'tabD', 'tabQ'] },
  { key: 'upg', label: 'Upgrades', ids: ['tabU', 'tabS', 'tabL', 'tabA', 'tabG'] },
  { key: 'char', label: 'Character', ids: ['tabH', 'tabMS'] }
];
  const TOP = [];
  const KNOWN = new Set([].concat(TOP, ...GROUPS.map(g => g.ids)));
  const css = document.createElement('style');
  css.textContent = '.tabgrp{position:relative;display:inline-block}.tabgrp>.tab{display:inline-flex;align-items:center;gap:6px}.tabgrp .caret{font-size:11px;opacity:.8}.tabgrp .cur{font-size:12px;color:#aab6c9;font-weight:400}.tabgrp.on>.tab{background:#344155;border-color:#e8c577}.tabmenu{position:absolute;left:0;top:calc(100% + 4px);min-width:230px;z-index:50;background:#1b2431;border:1px solid #52617a;border-radius:10px;padding:6px;box-shadow:0 10px 26px rgba(0,0,0,.45);display:none}.tabgrp.open .tabmenu{display:block}.tabmenu button{display:block;width:100%;text-align:left;background:transparent;border:0;border-radius:7px;padding:9px 12px;font-size:15px;color:#e5eaf2}.tabmenu button:hover,.tabmenu button:focus-visible{background:#2a3a52;outline:none}.tabmenu button.on{background:#344155;color:#e8c577;font-weight:700}.tabmenu button.on::before{content:"\\2713  "}.main-tabs>.tab.tg-hide,.main-tabs>.tab-divider.tg-hide{display:none!important}';
  document.head.appendChild(css);
  const groupEls = {};
  function orig(id) { const b = document.getElementById(id); return b && !b.closest('.tabgrp') ? b : null; }
  function mkGroup(g) {
    const wrap = document.createElement('span');
    wrap.className = 'tabgrp'; wrap.dataset.grp = g.key;
    wrap.innerHTML = '<button type="button" class="tab" aria-haspopup="true" aria-expanded="false"><span class="lbl"></span><span class="cur"></span><span class="caret">\u25BE</span></button><div class="tabmenu" role="menu"></div>';
    wrap.querySelector('.lbl').textContent = g.label;
    wrap.firstChild.addEventListener('click', e => {
      e.stopPropagation();
      const open = !wrap.classList.contains('open');
      closeAll();
      if (open) { wrap.classList.add('open'); wrap.firstChild.setAttribute('aria-expanded', 'true'); }
    });
    groupEls[g.key] = wrap;
    return wrap;
  }
  function closeAll() {
    Object.values(groupEls).forEach(w => { w.classList.remove('open'); w.firstChild.setAttribute('aria-expanded', 'false'); });
  }
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.tabgrp')) closeAll(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  let busy = false, queued = false;
  function sync() {
    queued = false; busy = true;
    try {
      const firstTop = orig('tabH');
      GROUPS.forEach(g => {
        let w = groupEls[g.key];
        if (!w) { w = mkGroup(g); }
        if (!w.isConnected) { const anchor = firstTop || bar.firstChild; bar.insertBefore(w, anchor); }
        const menu = w.querySelector('.tabmenu');
        let curLabel = '', any = false;
        g.ids.forEach(id => {
          const o = orig(id);
          let it = menu.querySelector('[data-for="' + id + '"]');
          if (!o) { if (it) it.remove(); return; }
          const label = (o.dataset.tgLabel || o.textContent).trim();
          if (!o.dataset.tgLabel) o.dataset.tgLabel = label;
          if (!it) {
            it = document.createElement('button'); it.type = 'button'; it.dataset.for = id; it.setAttribute('role', 'menuitem');
            it.addEventListener('click', e => { e.stopPropagation(); const t = orig(id); closeAll(); if (t) t.click(); });
            menu.appendChild(it);
          }
          if (it.textContent !== label) it.textContent = label;
          const on = o.classList.contains('on');
          if (it.classList.contains('on') !== on) it.classList.toggle('on', on);
          if (on) { curLabel = label; any = true; }
          o.classList.add('tg-hide');
        });
        w.classList.toggle('on', any);
        const cur = w.querySelector('.cur'); const txt = curLabel ? '\u00B7 ' + curLabel : '';
        if (cur.textContent !== txt) cur.textContent = txt;
        w.style.display = menu.children.length ? '' : 'none';
      });
      bar.querySelectorAll(':scope > .tab').forEach(b => { if (!b.id || !KNOWN.has(b.id)) { if (!b.closest('.tabgrp')) {/* unknown tab stays visible */} } else if (!TOP.includes(b.id)) b.classList.add('tg-hide'); });
      bar.querySelectorAll(':scope > .tab-divider').forEach(d => d.classList.add('tg-hide'));
    } finally { busy = false; }
  }
  function schedule() { if (queued || busy) return; queued = true; requestAnimationFrame(sync); }
  new MutationObserver(muts => {
    if (busy) return;
    if (muts.every(m => m.target.closest && m.target.closest('.tabgrp'))) return;
    schedule();
  }).observe(bar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  sync();
  setTimeout(sync, 800); setTimeout(sync, 2500);
})();

