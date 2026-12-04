/*apply-stale-v1*/
(function () {
  if (window.__applyStaleV1) return;
  if (typeof state === 'undefined' || typeof dmgSheet !== 'function' || typeof dmgRank !== 'function' || typeof window.showTab !== 'function') {
    console.error('Apply/stale NOT applied: base calculator not found');
    window.__applyStaleV1 = 'missing';
    return;
  }
  window.__applyStaleV1 = 1;

  const KEY = 'aion2v12rank';
  let cur = null, lastSaved = null, rankChar = '';

  function charKey() {
    const c = state.char;
    if (!c) return '';
    const i = c.ids;
    if (i && i.characterId != null) return String(i.characterId) + ':' + String(i.serverId);
    return c.profile && c.profile.characterName ? 'n:' + c.profile.characterName : '';
  }
  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + ':' + s.length;
  }
  function sigNow() {
    try {
      const c = state.char || {}, ui = state.ui || {};
      const parts = [charKey(), c.profile && c.profile.className, JSON.stringify(dmgSheet()), JSON.stringify(c.equipment || [])];
      for (const k of Object.keys(ui).sort()) if (k !== 'upg' && /soul|lock|dmg/i.test(k)) parts.push(k + JSON.stringify(ui[k]));
      return hash(parts.join('|'));
    } catch (e) { return ''; }
  }
  window.__applyStaleSig = sigNow;

  function persist(r) {
    try {
      const rec = { char: charKey(), sig: sigNow(), ts: Date.now(), rank: r };
      const s = JSON.stringify(rec);
      if (s.length > 3e6) return;
      localStorage.setItem(KEY, s);
      lastSaved = r; rankChar = rec.char; cur = { sig: rec.sig, ts: rec.ts };
    } catch (e) { console.warn('Could not save the reroll ranking', e); }
  }
  function tryRestore() {
    if (window.__v12Apply || !state.char) return false;
    const ck = charKey();
    if (rankChar && rankChar !== ck) { window.__v12LastRank = []; cur = null; rankChar = ''; }
    if (Array.isArray(window.__v12LastRank) && window.__v12LastRank.length) return false;
    try {
      const rec = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (rec && rec.char && rec.char === ck && Array.isArray(rec.rank) && rec.rank.length) {
        window.__v12LastRank = rec.rank; lastSaved = rec.rank; rankChar = rec.char; cur = { sig: rec.sig, ts: rec.ts };
        return true;
      }
    } catch (e) { }
    return false;
  }

  const oRank = window.dmgRank;
  window.dmgRank = function () {
    const r = oRank.apply(this, arguments);
    if (window.__v12Apply && Array.isArray(r) && r.length && r !== lastSaved) persist(r);
    return r;
  };
  const oShow = window.showTab;
  window.showTab = function (n) {
    if (n === 'U') tryRestore();
    return oShow.apply(this, arguments);
  };
  tryRestore();
  // first paint: show the saved ranking (and refresh the Upgrades tab when it is open); this replaces the redraw script 00 used to trigger
  if (state.char) {
    const first = () => setTimeout(() => {
      try { if (typeof renderChar === 'function') renderChar(); } catch (e) { console.error(e); }
      try { const pg = document.getElementById('pUpg'); if (pg && !pg.hidden && window.__upg && window.__upg.render) window.__upg.render(); } catch (e) { }
    }, 30);
    if (document.readyState !== 'loading') first(); else document.addEventListener('DOMContentLoaded', first, { once: true });
  }

  function ago(ms) {
    const m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60);
    return h < 48 ? h + ' h ago' : Math.round(h / 24) + ' days ago';
  }
  function applyNow(btn) {
    if (typeof renderChar !== 'function') return;
    if (btn) { btn.disabled = true; btn.textContent = 'Applying…'; }
    window.__v12Apply = true;
    try { renderChar(); } catch (err) { console.error(err); }
    try { if (window.upg && window.upg.render) window.upg.render(); } catch (err) { console.error(err); }
    window.__v12Apply = false;
    setTimeout(() => { const b = document.getElementById('uprecalc'); if (b) b.click(); }, 800);
  }
  const STY = {
    ok: 'border:1px solid #4aa86a;background:#14261b',
    old: 'border:1px solid #ffc77a;background:#2b2416',
    none: 'border:1px solid #52617a;background:#101925'
  };
  function bar() {
    const pg = document.getElementById('pUpg'), out = document.getElementById('upout');
    if (!pg || !out || pg.hidden || !state.char || !out.children.length) return;
    if (tryRestore()) { const b = document.getElementById('uprecalc'); if (b) b.click(); }
    const have = Array.isArray(window.__v12LastRank) && window.__v12LastRank.length;
    let st, html;
    if (!have || !cur) { st = 'none'; html = '<b>Soulbind ranking:</b> not applied yet for this character.'; }
    else if (cur.sig !== sigNow()) { st = 'old'; html = '<b>Soulbind ranking is out of date.</b> Your stats, gear or skills changed since you applied it (' + ago(cur.ts) + '), so the Soulbind rows may be wrong.'; }
    else { st = 'ok'; html = '<b>Soulbind ranking:</b> applied ' + ago(cur.ts) + ', build unchanged.'; }
    let el = document.getElementById('upstale');
    const k = st + '|' + html;
    if (el && el.parentNode === out && el.dataset.k === k) return;
    if (!el) { el = document.createElement('div'); el.id = 'upstale'; }
    el.dataset.k = k;
    el.style.cssText = 'margin:10px 0;padding:10px 14px;border-radius:10px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;' + STY[st];
    el.innerHTML = '<span>' + html + '</span><button type="button" class="u-btn" id="upapplynow">Apply build and recalculate</button>';
    out.insertBefore(el, out.firstChild);
  }

  let timer = null, lastRun = 0;
  function run() { timer = null; lastRun = Date.now(); try { bar(); } catch (e) { console.warn(e); } }
  new MutationObserver(() => {
    if (timer) return;
    timer = setTimeout(run, Math.max(50, 300 - (Date.now() - lastRun)));
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', e => {
    const t = e.target;
    if (t && t.id === 'upapplynow') applyNow(t);
  });
})();
