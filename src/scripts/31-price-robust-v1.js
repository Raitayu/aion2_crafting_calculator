
/*price-robust-v1*/
(function () {
  if (window.priceRobustV1) return;
  if (typeof fetchSnapshot !== 'function' || typeof applySnapshot !== 'function' || typeof state === 'undefined') { console.error('Price robustness patch NOT applied: fetchSnapshot, applySnapshot or state not found'); window.priceRobustV1 = 'missing'; return; }
  window.priceRobustV1 = 1;

  const TRIES = 4, WAIT = 800, STALE_H = 24, OLD_H = 72;
  const good = p => p != null && Number.isFinite(+p) && +p > 0;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = x => Math.round(x).toLocaleString();
  const sidNow = () => typeof server !== 'undefined' ? server : state.server;
  const ago = h => h < 1 ? 'under 1 hour' : h < 48 ? Math.round(h) + ' hours' : Math.round(h / 24) + ' days';
  const retryable = e => {
    const m = String(e && e.message || e), n = e && e.name;
    return n === 'TimeoutError' || n === 'AbortError' || n === 'TypeError' || /^HTTP (5\d\d|429|408)/.test(m) || /failed to fetch|network|timeout|timed out|load failed/i.test(m);
  };

  const oFS = window.fetchSnapshot;
  window.fetchSnapshot = function (sid, request, progress) {
    const req = async function () {
      let last;
      for (let a = 0; a < TRIES; a++) {
        try { return await request.apply(this, arguments); }
        catch (e) {
          last = e;
          if (!retryable(e) || a === TRIES - 1) break;
          console.warn('Price request failed (' + (e && e.message || e) + '), retry ' + (a + 1) + ' of ' + (TRIES - 1));
          await sleep(WAIT * Math.pow(2, a));
        }
      }
      throw last;
    };
    return oFS.call(this, sid, req, progress);
  };

  const oAS = window.applySnapshot;
  window.applySnapshot = function (items, wanted, sid) {
    const names = Array.isArray(wanted) ? wanted : [];
    const before = state.caches[sid] || {}, old = {};
    for (const n of names) {
      const e = before[n];
      if (e) old[n] = { price: e.price, seen: e.seen, lastPrice: e.lastPrice, lastSeen: e.lastSeen, manual: /manual/i.test(String(e.label || '')) };
    }
    const r = oAS.apply(this, arguments);
    const now = new Date().toISOString(), after = state.caches[sid] || {};
    const prevOk = state.refresh && state.refresh[sid] && state.refresh[sid].lastSuccess || null;
    for (const n of names) {
      const e = after[n], o = old[n];
      if (!e) continue;
      if (good(e.price)) { e.seen = now; delete e.lastPrice; delete e.lastSeen; }
      else if (o) {
        if (good(o.price) && !o.manual) { e.lastPrice = +o.price; e.lastSeen = o.seen || prevOk; }
        else if (good(o.lastPrice)) { e.lastPrice = +o.lastPrice; e.lastSeen = o.lastSeen; }
      }
    }
    return r;
  };

  function decorate() {
    const sid = sidNow(), rf = state.refresh && state.refresh[sid];
    if (!rf || rf.pending) return;
    const parts = [];
    if (rf.lastSuccess) {
      const h = (Date.now() - Date.parse(rf.lastSuccess)) / 36e5;
      if (h >= STALE_H) parts.push('<span class="' + (h >= OLD_H ? 'bad' : 'warn') + '">Prices are ' + ago(h) + ' old. Fetch again before relying on totals.</span>');
    }
    const c = state.caches[sid] || {};
    const kept = Object.keys(c).filter(n => c[n] && !good(c[n].price) && good(c[n].lastPrice));
    if (kept.length) {
      parts.push('<span class="muted">' + kept.length + ' item' + (kept.length > 1 ? 's have' : ' has') + ' no current listing. Last known price (not used in totals): ' +
        kept.slice(0, 8).map(n => esc2(n) + ' ' + num(c[n].lastPrice) + (c[n].lastSeen ? ' (' + ago((Date.now() - Date.parse(c[n].lastSeen)) / 36e5) + ' ago)' : '')).join(', ') +
        (kept.length > 8 ? ' and ' + (kept.length - 8) + ' more' : '') + '.</span>');
    }
    if (!parts.length) return;
    for (const id of ['refresh', 'krefresh', 'mrefresh']) {
      const el = document.getElementById(id);
      if (el) el.insertAdjacentHTML('beforeend', '<div class="pr-extra" style="margin-top:4px">' + parts.join('<br>') + '</div>');
    }
  }
  if (typeof renderRefresh === 'function') {
    const oRR = renderRefresh;
    window.renderRefresh = function () {
      const r = oRR.apply(this, arguments);
      try { decorate(); } catch (e) { console.error(e); }
      return r;
    };
    try { window.renderRefresh(); } catch (e) { }
  }
})();
