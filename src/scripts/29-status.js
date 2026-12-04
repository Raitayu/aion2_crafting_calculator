/*status-v1*/
(function () {
  if (window.__statusV1) return;
  if (typeof state === 'undefined') { console.error('Status panel NOT applied: state not found'); window.__statusV1 = 'missing'; return; }
  window.__statusV1 = 1;

  const RANK_KEY = 'aion2v12rank';
  const errs = [];
  const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const push = (kind, msg) => { errs.push({ t: Date.now(), kind, msg: String(msg).slice(0, 400) }); if (errs.length > 30) errs.shift(); dot(); };

  window.addEventListener('error', e => push('error', e.message + (e.filename ? ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')' : '')));
  window.addEventListener('unhandledrejection', e => push('promise', e.reason && e.reason.message ? e.reason.message : e.reason));
  const oErr = console.error;
  console.error = function () {
    try { push('console', Array.from(arguments).map(a => a && a.message ? a.message : typeof a === 'object' ? JSON.stringify(a) : a).join(' ')); } catch (e) { }
    return oErr.apply(this, arguments);
  };

  function patches() {
    const out = [];
    for (const k of Object.getOwnPropertyNames(window)) {
      if (!/V\d+$/.test(k)) continue;
      let v; try { v = window[k]; } catch (e) { continue; }
      if (v === 1 || v === true) out.push({ k, ok: true });
      else if (typeof v === 'string') out.push({ k, ok: false, msg: v });
    }
    return out.sort((a, b) => a.k.localeCompare(b.k));
  }
  function storage() {
    const rows = []; let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), n = (k.length + (localStorage.getItem(k) || '').length) * 2;
      rows.push({ k, n }); total += n;
    }
    return { rows: rows.sort((a, b) => b.n - a.n), total };
  }
  const kb = n => (n / 1024).toFixed(n > 10240 ? 0 : 1) + ' KB';
  function ago(ms) {
    const m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60);
    return h < 48 ? h + ' h ago' : Math.round(h / 24) + ' days ago';
  }
  function rankInfo() {
    let rec = null; try { rec = JSON.parse(localStorage.getItem(RANK_KEY) || 'null'); } catch (e) { }
    if (!rec) return 'No saved ranking.';
    let same = '';
    try { if (typeof window.__applyStaleSig === 'function') same = rec.sig === window.__applyStaleSig() ? ', matches your current build' : ', <b style="color:#ffc77a">build has changed since</b>'; } catch (e) { }
    return 'Saved ' + ago(rec.ts) + ', ' + (rec.rank ? rec.rank.length : 0) + ' items' + same + '.';
  }

  const css = document.createElement('style');
  css.textContent = '#stBtn{position:fixed;left:12px;bottom:12px;z-index:9998;background:#101925;color:#e8c577;border:1px solid #344155;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;opacity:.85}#stBtn:hover{opacity:1;border-color:#e8c577}' +
    '#stDot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:#4aa86a}#stDot.bad{background:#ff6a5f}' +
    '#stBox{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}#stBox[hidden]{display:none}' +
    '#stIn{background:#141d2a;color:#e5eaf2;border:1px solid #344155;border-radius:14px;width:min(760px,94vw);max-height:88vh;overflow:auto;padding:16px 20px}' +
    '#stIn h3{margin:0 0 6px;color:#e8c577}#stIn h4{margin:16px 0 6px;color:#e8c577;font-size:14px}#stIn table{border-collapse:collapse;width:100%;font-size:12.5px}#stIn td,#stIn th{padding:3px 8px;border-bottom:1px solid #26344a;text-align:left}' +
    '#stIn .ok{color:#8fd694}#stIn .no{color:#ff8a80;font-weight:700}#stIn .m{color:#aab6c9;font-size:12px}#stIn button{background:#26344a;color:#e8c577;border:1px solid #52617a;border-radius:8px;padding:6px 12px;font-weight:700;cursor:pointer;margin:2px 6px 2px 0}';
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.id = 'stBtn'; btn.type = 'button'; btn.innerHTML = '<span id="stDot"></span>Status';
  const box = document.createElement('div');
  box.id = 'stBox'; box.hidden = true; box.innerHTML = '<div id="stIn"></div>';
  document.body.appendChild(btn); document.body.appendChild(box);

  function dot() {
    const d = document.getElementById('stDot');
    if (d) d.className = errs.length || patches().some(p => !p.ok) ? 'bad' : '';
  }
  function render() {
    const p = patches(), s = storage(), ver = typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?';
    const bad = p.filter(x => !x.ok).length;
    box.firstChild.innerHTML =
      '<h3>Planner status</h3><div class="m">Version <b>' + esc2(ver) + '</b> · address <b>' + esc2(location.origin) + '</b> · saved data belongs to this address only</div>' +
      '<h4>Patches (' + p.length + ' found' + (bad ? ', <span class="no">' + bad + ' failed</span>' : ', all applied') + ')</h4>' +
      '<table>' + p.map(x => '<tr><td>' + esc2(x.k) + '</td><td class="' + (x.ok ? 'ok' : 'no') + '">' + (x.ok ? 'applied' : esc2(x.msg)) + '</td></tr>').join('') + '</table>' +
      '<h4>Saved reroll ranking</h4><div class="m">' + rankInfo() + '</div><button type="button" data-st="clrank">Clear saved ranking</button>' +
      '<h4>Browser storage (' + kb(s.total) + ' of about 5,000 KB' + (s.total > 4e6 ? ', <span class="no">nearly full</span>' : '') + ')</h4>' +
      '<table>' + s.rows.slice(0, 12).map(r => '<tr><td>' + esc2(r.k) + '</td><td>' + kb(r.n) + '</td></tr>').join('') + '</table>' +
      '<h4>Recent errors (' + errs.length + ')</h4>' +
      (errs.length ? '<table>' + errs.slice().reverse().map(e => '<tr><td>' + new Date(e.t).toLocaleTimeString() + '</td><td>' + esc2(e.kind) + '</td><td>' + esc2(e.msg) + '</td></tr>').join('') + '</table><button type="button" data-st="clerr">Clear list</button>' : '<div class="m">None since the page loaded. Errors raised while the page was still loading are not captured; those show up as failed patches above.</div>') +
      '<h4>Backup</h4><div class="m">Saves every setting in this browser address to one file. Restore it after clearing the browser or moving to a new address.</div>' +
      '<button type="button" data-st="backup">Download backup</button><button type="button" data-st="restore">Restore from backup</button><input type="file" id="stFile" accept=".json" hidden>' +
      '<div style="margin-top:14px;text-align:right"><button type="button" data-st="close">Close</button></div>';
  }
  function backup() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); data[k] = localStorage.getItem(k); }
    const blob = new Blob([JSON.stringify({ app: 'aion2-planner', version: typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?', origin: location.origin, saved: new Date().toISOString(), data })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'aion2-planner-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function restore(file) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const j = JSON.parse(fr.result);
        if (!j || j.app !== 'aion2-planner' || !j.data) throw new Error('This is not a planner backup file.');
        const n = Object.keys(j.data).length;
        if (!confirm('Replace ' + n + ' saved items with the backup from ' + String(j.saved || '').slice(0, 10) + ' (version ' + j.version + ')? The page reloads afterwards.')) return;
        if (typeof window.save === 'function') window.save = function () { };
        for (const k of Object.keys(j.data)) localStorage.setItem(k, j.data[k]);
        location.reload();
      } catch (e) { alert('Restore failed: ' + e.message); }
    };
    fr.readAsText(file);
  }
  btn.onclick = () => { render(); box.hidden = false; };
  box.addEventListener('click', e => {
    const t = e.target;
    if (t === box) { box.hidden = true; return; }
    const a = t && t.dataset && t.dataset.st;
    if (!a) return;
    if (a === 'close') box.hidden = true;
    else if (a === 'clrank') { localStorage.removeItem(RANK_KEY); window.__v12LastRank = []; render(); }
    else if (a === 'clerr') { errs.length = 0; dot(); render(); }
    else if (a === 'backup') backup();
    else if (a === 'restore') document.getElementById('stFile').click();
  });
  box.addEventListener('change', e => { if (e.target.id === 'stFile' && e.target.files[0]) restore(e.target.files[0]); });
  setTimeout(dot, 500);
})();
