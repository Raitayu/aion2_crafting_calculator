"""Adds the "good deal" marker: a small green badge (i-in-a-circle, Deal, percent) next to a price that is at least
N% (default 20) below the average of its earlier prices in the last 7 days. Run from the repo root.
  python tools/add_deal_marker.py           -> checks everything, writes nothing
  python tools/add_deal_marker.py --apply   -> does it
Changes: 32-price-history.js (the calculation, a setting in the Price history window, the badge style),
01b-planner-core.js (a helper, the Prices table and the Shopping list), 01c-materials-owned-cooking.js (Material Prices
table and its summary line) and README.md (one sentence). Nothing else is touched."""
import sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
need = [S / "32-price-history.js", S / "01b-planner-core.js", S / "01c-materials-owned-cooking.js"]
for p in need:
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
T = {p.name: rd(p) for p in need}
if "__dealInfo" in T["32-price-history.js"] or "dealTag" in T["01b-planner-core.js"]: sys.exit("Already done.")
def nlof(t): return "\r\n" if "\r\n" in t else "\n"

HELPER = ("/* Good-deal marker: script 32 (price history) supplies window.__dealInfo(name). Without it nothing is shown. */\n"
 "const dealInfo=k=>{try{return window.__dealInfo?window.__dealInfo(k):null}catch(e){return null}},dealTag=k=>{const d=dealInfo(k);return d?` <span class=\"deal\" title=\"${esc(d.tip)}\">\u24d8 Deal \u2212${d.pct}%</span>`:''};")

ENGINE = r"""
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
  setTimeout(refreshViews, 50);
"""

EDITS = {
 "32-price-history.js": [
  ("    h += '<h4>Item</h4>",
   "    h += '<div class=\"muted\" style=\"margin:8px 0\">Good-deal marker: show <b>\\u24d8 Deal</b> next to a price that is at least <input id=\"phDeal\" type=\"number\" min=\"0\" max=\"90\" step=\"1\" value=\"' + dealPct() + '\" style=\"width:60px\"> % below the earlier prices of the last 7 days (0 turns it off).</div>';\n    h += '<h4>Item</h4>"),
  ("  box.addEventListener('change', e => { if (e.target.id === 'phItem') { pick = e.target.value; render(); document.getElementById('phItem')?.focus(); } });",
   "  box.addEventListener('change', e => {\n    if (e.target.id === 'phItem') { pick = e.target.value; render(); document.getElementById('phItem')?.focus(); }\n    else if (e.target.id === 'phDeal') { db.deal.pct = Math.max(0, Math.min(90, +e.target.value || 0)); persist(); refreshViews(); render(); }\n  });"),
 ],
 "01b-planner-core.js": [
  ("const failMult=r=>window.__stageMult?window.__stageMult(r):1,failSc=r=>window.__stageSc?window.__stageSc(r):1;",
   "const failMult=r=>window.__stageMult?window.__stageMult(r):1,failSc=r=>window.__stageSc?window.__stageSc(r):1;\n" + HELPER),
  ("data-price=\"${i}\" value=\"${cache()[k]?.price??''}\"></td>",
   "data-price=\"${i}\" value=\"${cache()[k]?.price??''}\">${dealTag(k)}</td>"),
  ("<td>${v.price==null?'Missing':fmt(v.price)}</td>",
   "<td>${v.price==null?'Missing':fmt(v.price)+((state.farm&&k===E)?'':dealTag(k))}</td>"),
 ],
 "01c-materials-owned-cooking.js": [
  ("${r.pr==null?'\u2013':fmt(r.pr)}${matChg(r)}</td>",
   "${r.pr==null?'\u2013':fmt(r.pr)}${matChg(r)}${r.pr==null?'':dealTag(r.k)}</td>"),
  ("' and shared items';",
   "' and shared items'+(()=>{const n=all.filter(r=>r.pr!=null&&dealInfo(r.k)).length;return n?' \u00b7 '+n+' good deal'+(n===1?'':'s')+' now':'';})();"),
 ],
}
new = dict(T)
for fname, edits in EDITS.items():
    t = new[fname]; nl = nlof(t)
    for old, rep in edits:
        if t.count(old) != 1: sys.exit("In %s I expected exactly one place matching:\n  %s\nbut found %d. Nothing changed. Send me this message." % (fname, old[:90], t.count(old)))
        t = t.replace(old, rep.replace("\n", nl), 1)
    new[fname] = t
t = new["32-price-history.js"]; nl = nlof(t); k = t.rstrip().rfind("})();")
if k < 0 or t.count("})();") != 1: sys.exit("The end of 32-price-history.js is not what I expected. Nothing changed. Send me this message.")
new["32-price-history.js"] = t[:k].rstrip("\r\n ") + nl + ENGINE.replace("\n", nl).rstrip() + nl + t[k:]
RM = root / "README.md"; rm = rd(RM) if RM.exists() else ""
OLD = "Open it from the **Price history** button at the bottom of the page."
rm_new = rm.replace(OLD, OLD + " A green **\u24d8 Deal** badge appears next to a price in Crafting Prices (Prices table and Shopping list) and Material Prices when it is at least 20% below the average of its earlier prices in the last 7 days. It needs a day of saved history and a fetch in the last 24 hours. Change the percentage, or turn the badge off with 0, in the Price history window.", 1) if rm.count(OLD) == 1 else rm
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for n in new: print("  - %s: %+d characters" % (n, len(new[n]) - len(T[n])))
print("  - README.md: " + ("sentence added" if rm_new != rm else "anchor not found, skipped (add the sentence by hand)"))
if apply:
    for n in new: (S / n).write_bytes(new[n].encode("utf-8"))
    if rm_new != rm: RM.write_bytes(rm_new.encode("utf-8"))
    print("Done. Run bump_version.bat 16.1, then Self-test. Open Crafting Prices and Material Prices, and the Price history window.")
