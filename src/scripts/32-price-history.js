
/*price-history-v1*/
(function () {
  if (window.priceHistoryV1) return;
  if (typeof applySnapshot !== 'function' || typeof state === 'undefined') { console.error('Price history patch NOT applied: applySnapshot or state not found'); window.priceHistoryV1 = 'missing'; return; }
  window.priceHistoryV1 = 1;

  const KEY = 'aion2v1pricehist', MAXP = 40;
  const good = p => p != null && Number.isFinite(+p) && +p > 0;
  const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = x => Math.round(x).toLocaleString();
  const sidNow = () => typeof server !== 'undefined' ? server : state.server;
  const when = t => new Date(t).toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }
  if (!db || typeof db !== 'object' || !db.s) db = { s: {} };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.error('Price history could not save: ' + e.message); } };

  // Called by applySnapshot (script 01i) after every price update. Saves a point for your server and for the World Market.
  window.__histRecord = function (items, wanted, sid) {
    try {
      const now = Date.now();
      const rec = id => {
        const c = state.caches[id] || {}, tab = (db.s[id] ||= {});
        for (const n of Array.isArray(wanted) ? wanted : []) {
          const e = c[n];
          if (!e || !good(e.price) || /manual/i.test(String(e.label || ''))) continue;
          const arr = (tab[n] ||= []), last = arr[arr.length - 1];
          if (last && last[1] === +e.price) last[2] = now;
          else { arr.push([now, +e.price, now]); if (arr.length > MAXP) arr.splice(0, arr.length - MAXP); }
        }
      };
      rec(sid);
      if (items && items.__world && items.__world.sid) rec(items.__world.sid);
      persist();
    } catch (e) { console.error(e); }
  };

  const css = document.createElement('style');
  css.textContent = '#phBtn{position:fixed;left:104px;bottom:12px;z-index:9998;background:#101925;color:#e8c577;border:1px solid #344155;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;opacity:.85}#phBtn:hover{opacity:1;border-color:#e8c577}' +
    '#phBox{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}#phBox[hidden]{display:none}' +
    '#phIn{background:#141d2a;color:#e5eaf2;border:1px solid #344155;border-radius:14px;width:min(760px,94vw);max-height:88vh;overflow:auto;padding:16px 20px}#phIn h3{margin:0 0 6px;color:#e8c577}#phIn h4{margin:14px 0 6px;color:#e8c577;font-size:14px}#phIn table{border-collapse:collapse;width:100%;font-size:12.5px}#phIn td,#phIn th{padding:3px 8px;border-bottom:1px solid #26344a;text-align:left}';
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.id = 'phBtn'; btn.type = 'button'; btn.textContent = 'Price history';
  const box = document.createElement('div');
  box.id = 'phBox'; box.hidden = true; box.innerHTML = '<div id="phIn"></div>';
  document.body.appendChild(btn); document.body.appendChild(box);

  let pick = '';
  function spark(arr) {
    if (arr.length < 2) return '<span class="muted">Needs at least two different prices.</span>';
    const W = 560, H = 80, t0 = arr[0][0], t1 = arr[arr.length - 1][2] || arr[arr.length - 1][0], ps = arr.map(a => a[1]);
    const lo = Math.min(...ps), hi = Math.max(...ps), sx = t => (t1 === t0 ? 0 : (t - t0) / (t1 - t0)) * (W - 8) + 4, sy = p => hi === lo ? H / 2 : H - 6 - (p - lo) / (hi - lo) * (H - 12);
    let d = '';
    arr.forEach((a, i) => { d += (i ? 'L' : 'M') + sx(a[0]).toFixed(1) + ' ' + sy(a[1]).toFixed(1) + ' L' + sx(i < arr.length - 1 ? arr[i + 1][0] : a[2] || a[0]).toFixed(1) + ' ' + sy(a[1]).toFixed(1) + ' '; });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:80px;background:#101925;border-radius:6px"><path d="' + d + '" fill="none" stroke="#e8c577" stroke-width="2"/></svg>';
  }
  function render() {
    const sid = sidNow(), tab = db.s[sid] || {}, names = Object.keys(tab).sort();
    if (!pick || !tab[pick]) pick = '';
    const movers = names.filter(n => tab[n].length >= 2).map(n => { const a = tab[n], p = a[a.length - 2][1], q = a[a.length - 1][1]; return { n, p, q, pct: (q - p) / p * 100 }; }).sort((a, b) => b.pct - a.pct);
    const row = m => '<tr><td>' + esc2(m.n) + '</td><td>' + num(m.p) + ' to ' + num(m.q) + '</td><td>' + (m.pct > 0 ? '+' : '') + m.pct.toFixed(1) + '%</td></tr>';
    let h = '<h3>Price history</h3><div class="muted">Server ' + esc2(sid) + ' · ' + names.length + ' items tracked · a point is saved each time a fetch finds a different price (up to ' + MAXP + ' per item)</div>';
    h += '<div class="muted" style="margin:8px 0">Good-deal marker: show <b>\u24d8 Deal</b> next to a price that is at least <input id="phDeal" type="number" min="0" max="90" step="1" value="' + dealPct() + '" style="width:60px"> % below the earlier prices of the last 7 days (0 turns it off).</div>';
    h += '<h4>Item</h4><input id="phItem" list="phList" placeholder="Type an item name" value="' + esc2(pick) + '" style="width:60%" autocomplete="off"><datalist id="phList">' + names.map(n => '<option value="' + esc2(n) + '">').join('') + '</datalist>';
    if (pick) {
      const a = tab[pick], ps = a.map(x => x[1]), avg = ps.reduce((s, x) => s + x, 0) / ps.length;
      h += '<p>' + spark(a) + '</p><p class="muted">Now ' + num(ps[ps.length - 1]) + ' · lowest ' + num(Math.min(...ps)) + ' · highest ' + num(Math.max(...ps)) + ' · average of saved prices ' + num(avg) + '</p>';
      h += '<table><tr><th>First seen</th><th>Price</th><th>Last confirmed</th></tr>' + a.slice().reverse().slice(0, 15).map(x => '<tr><td>' + esc2(when(x[0])) + '</td><td>' + num(x[1]) + '</td><td>' + esc2(when(x[2] || x[0])) + '</td></tr>').join('') + '</table>';
    }
    if (movers.length) {
      h += '<h4>Biggest rises since the previous price</h4><table>' + movers.slice(0, 8).filter(m => m.pct > 0).map(row).join('') + '</table>';
      h += '<h4>Biggest drops since the previous price</h4><table>' + movers.slice(-8).reverse().filter(m => m.pct < 0).map(row).join('') + '</table>';
    } else h += '<p class="muted">Nothing to compare yet. History builds up as you fetch prices over several days.</p>';
    h += '<div style="margin-top:14px"><button type="button" data-ph="clear">Clear history for this server</button> <button type="button" data-ph="close">Close</button></div>';
    box.firstChild.innerHTML = h;
  }
  btn.onclick = () => { render(); box.hidden = false; };
  box.addEventListener('click', e => {
    const t = e.target;
    if (t === box) { box.hidden = true; return; }
    const a = t && t.dataset && t.dataset.ph;
    if (a === 'close') box.hidden = true;
    else if (a === 'clear') { if (confirm('Delete the saved price history for this server?')) { delete db.s[sidNow()]; persist(); pick = ''; render(); } }
  });
  box.addEventListener('change', e => {
    if (e.target.id === 'phItem') { pick = e.target.value; render(); document.getElementById('phItem')?.focus(); }
    else if (e.target.id === 'phDeal') { db.deal.pct = Math.max(0, Math.min(90, +e.target.value || 0)); persist(); refreshViews(); render(); }
  });

  // ---- good-deal marker: the current price is well below the earlier prices of the last 7 days
  const DEAL_DAYS = 7, DEAL_MIN_COVER_DAYS = 1, DEAL_STALE_H = 24, DAY = 864e5;
  if (!db.deal || typeof db.deal !== 'object') db.deal = { pct: 20 };
  const dealPct = () => { const p = +db.deal.pct; return Number.isFinite(p) && p > 0 ? Math.min(90, p) : 0; };
  // arr: saved points [firstSeen, price, lastConfirmed]. The reference is the time-weighted average of the prices that came
  // before the current one, limited to the last 7 days. It needs at least one day of such history and a fetch in the last 24 hours.
  function dealCalc(arr, price, now, pct) {
    if (!pct || !arr || arr.length < 2 || !(price > 0)) return null;
    const cur = arr[arr.length - 1];
    if (Math.round(cur[1]) !== Math.round(price)) return null;
    const seen = cur[2] || cur[0];
    if (now - seen > DEAL_STALE_H * 3600e3) return null;
    const from = now - DEAL_DAYS * DAY;
    let sum = 0, span = 0;
    for (let i = 0; i < arr.length - 1; i++) {
      const a = Math.max(arr[i][0], from), b = Math.min(arr[i + 1][0], now);
      if (b > a) { sum += arr[i][1] * (b - a); span += b - a; }
    }
    if (span < DEAL_MIN_COVER_DAYS * DAY) return null;
    const avg = sum / span, drop = (avg - price) / avg * 100;
    return drop >= pct ? { avg, drop, days: span / DAY, seen } : null;
  }
  const agoTxt = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
  window.__dealInfo = function (name) {
    try {
      const pct = dealPct(); if (!pct) return null;
      const sid = String(sidNow()), e = (typeof cache === 'function' ? cache() : {})[name];
      if (!e || !(+e.price > 0) || /manual/i.test(String(e.label || ''))) return null;
      const wk = /^113\d\d$/.test(sid) ? 'W63' : /^123\d\d$/.test(sid) ? 'W73' : null, world = e.src === 'Global Market' && wk;
      const now = Date.now(), d = dealCalc((db.s[world ? wk : sid] || {})[name], +e.price, now, pct);
      if (!d) return null;
      return { pct: Math.round(d.drop), avg: d.avg, tip: 'Good deal right now: ' + num(+e.price) + (world ? ' on the World Market' : '') + ' is ' + Math.round(d.drop) + '% below ' + num(d.avg) + ', the average of the earlier prices in the last ' + DEAL_DAYS + ' days (' + d.days.toFixed(1) + ' days of saved prices). From your last fetch, ' + agoTxt(now - d.seen) + '.' };
    } catch (err) { return null; }
  };
  function refreshViews() {
    try { if (typeof window.render === 'function') window.render(); } catch (err) { console.error(err); }
    try { const pm = document.getElementById('pMat'); if (typeof window.renderMat === 'function' && pm && !pm.hidden) window.renderMat(); } catch (err) { console.error(err); }
  }
  const dcss = document.createElement('style');
  dcss.textContent = '.deal{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#1f3d2b;color:#8fd694;border:1px solid #4aa86a;font-size:11.5px;font-weight:700;cursor:help;white-space:nowrap}';
  document.head.appendChild(dcss);
  window.__dealCalc = dealCalc;
  window.__histGet = (id, name) => ((db.s[id] || {})[name] || []).map(p => p.slice());
  window.__histDrop = id => { delete db.s[id]; persist(); };
  setTimeout(refreshViews, 50);
})();
