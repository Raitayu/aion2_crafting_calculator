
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

  const oAS = window.applySnapshot;
  window.applySnapshot = function (items, wanted, sid) {
    const r = oAS.apply(this, arguments);
    try {
      const c = state.caches[sid] || {}, now = Date.now(), tab = (db.s[sid] ||= {});
      for (const n of Array.isArray(wanted) ? wanted : []) {
        const e = c[n];
        if (!e || !good(e.price) || /manual/i.test(String(e.label || ''))) continue;
        const arr = (tab[n] ||= []), last = arr[arr.length - 1];
        if (last && last[1] === +e.price) last[2] = now;
        else { arr.push([now, +e.price, now]); if (arr.length > MAXP) arr.splice(0, arr.length - MAXP); }
      }
      persist();
    } catch (e) { console.error(e); }
    return r;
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
  box.addEventListener('change', e => { if (e.target.id === 'phItem') { pick = e.target.value; render(); document.getElementById('phItem')?.focus(); } });
})();
