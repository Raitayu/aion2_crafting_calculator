"""Folds the price pipeline into one place. Run from the repo root.
  python tools/fold_price_pipeline.py           -> checks everything, writes nothing
  python tools/fold_price_pipeline.py --apply   -> does it
Before: fetchSnapshot and applySnapshot were replaced or wrapped by 09, 18, 31 and 32 (a stub in 01i did nothing).
After: 01i holds the Questlog fetch (with retry) and ONE applySnapshot (prices, previous price, last known price, World
Market, Amplify Stone names). 32 keeps the history and hands it points through window.__histRecord. 09, 18 and 31 keep
only their own features. Run add_pipeline_tests.py first and make sure Self-test passes before you run this."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
FILES = ["01i-price-refresh.js", "09-upgrades-tab.js", "18-questlog.js", "31-price-robust.js", "32-price-history.js"]
raw, T, NL = {}, {}, {}
for f in FILES:
    p = S / f
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
    raw[f] = p.read_bytes().decode("utf-8"); NL[f] = "\r\n" if "\r\n" in raw[f] else "\n"; T[f] = raw[f].replace("\r\n", "\n")
allx = {p.name: p.read_bytes().decode("utf-8").replace("\r\n", "\n") for p in S.glob("*.js")}
def die(msg): sys.exit(msg + " Nothing changed. Send me this message.")
if "qlRetry" in T["01i-price-refresh.js"]: sys.exit("Already done.")
NEWNAMES = ["applyPrices", "qlLoadItems", "qlGetListings", "qlBuildRows", "qlRetry", "qlRetryable", "qlSleep", "QL_TRIES", "QL_WAIT", "QL_ITEMS_KEY", "QL_ITEMS_TTL"]
for nm in NEWNAMES:
    for other, tx in allx.items():
        if re.search(r"(?<![\w$])%s(?![\w$])" % nm, tx): sys.exit("The name %s is already used in %s. Nothing changed. Send me this message." % (nm, other))
if "__histGet" not in T["32-price-history.js"]: die("Run add_pipeline_tests.py first (the tests are the safety net for this change).")
def once(t, pat, what, flags=0):
    m = list(re.finditer(pat, t, flags))
    if len(m) != 1: die("%s: expected exactly one match, found %d." % (what, len(m)))
    return m[0]

# ---- 18-questlog.js: take out the helpers, the fetch code and the two wrappers
t18 = T["18-questlog.js"]
helpers = []
for nm in ("isW", "qlId", "worldFor"):
    m = once(t18, r"^  const %s = [^\n]*\n" % nm, "18: const " + nm, re.M)
    helpers.append(m.group(0).strip().replace("const ", "const ", 1)); t18 = t18[:m.start()] + t18[m.end():]
for nm in ("isW", "qlId", "worldFor"):
    for other, tx in allx.items():
        if other != "18-questlog.js" and re.search(r"^(?:async\s+)?(?:const|let|var|function)\s+%s\b" % nm, tx, re.M): die("%s is already declared at the top level of %s." % (nm, other))
a = once(t18, r"^  // ---------- fetching ----------\n", "18: fetching marker", re.M)
b = once(t18, r"^  const origFS = window\.fetchSnapshot;\n", "18: origFS", re.M)
c = once(t18, r"^  // ---------- cheapest of server and Global Market", "18: cheapest marker", re.M)
if not (a.start() < b.start() < c.start()): die("18: the sections are not in the expected order.")
fnregion = t18[a.end():b.start()]
for need in ("async function loadItems(", "async function getListings(", "function buildRows("):
    if fnregion.count(need) != 1: die("18: %s not found once in the fetching section." % need)
cut = t18[b.start():c.start()]
if cut.count("window.fetchSnapshot = async function") != 1 or cut.count("window.applySnapshot = function") != 1: die("18: the two wrappers are not what I expected.")
t18 = t18[:a.start()] + t18[c.start():]
m = once(t18, r", ITEMS_KEY = 'ql_items_v2', ITEMS_TTL = 24 \* 3600e3;", "18: ITEMS_KEY constants")
t18 = t18[:m.start()] + ";" + t18[m.end():]
t18 = re.sub(r"\bITEMS_KEY\b", "QL_ITEMS_KEY", t18)
for left in ("ITEMS_TTL", "loadItems", "getListings", "buildRows", "origFS", "origAS"):
    if re.search(r"\b%s\b" % left, t18): die("18: %s is still used outside the section I remove." % left)
fn = fnregion
for old, new in (("loadItems", "qlLoadItems"), ("getListings", "qlGetListings"), ("buildRows", "qlBuildRows"), ("ITEMS_KEY", "QL_ITEMS_KEY"), ("ITEMS_TTL", "QL_ITEMS_TTL")): fn = re.sub(r"\b%s\b" % old, new, fn)
fn = "\n".join(l[2:] if l.startswith("  ") else l for l in fn.split("\n")).strip("\n")
helpers = [h for h in helpers]
T["18-questlog.js"] = t18

# ---- 09-upgrades-tab.js: the Amplify Stone wrapper
t09 = T["09-upgrades-tab.js"]
m = once(t09, r"[ \t]*const origApply = window\.applySnapshot;.*?return origApply\.call\(this, items, wanted, sid\);\s*\};[ \t]*\n", "09: Amplify Stone wrapper", re.S)
t09 = t09[:m.start()] + t09[m.end():]
if "origApply" in t09: die("09: origApply is still used.")
T["09-upgrades-tab.js"] = t09

# ---- 31-price-robust.js: retry and the seen / last-known wrappers
t31 = T["31-price-robust.js"]
a = once(t31, r"^  const oFS = window\.fetchSnapshot;\n", "31: oFS", re.M); z = once(t31, r"^  function decorate\(\) \{", "31: decorate", re.M)
if t31[a.start():z.start()].count("window.applySnapshot = function") != 1: die("31: the wrappers are not what I expected.")
t31 = t31[:a.start()] + t31[z.start():]
m = once(t31, r"  const TRIES = 4, WAIT = 800, STALE_H = 24, OLD_H = 72;\n", "31: constants"); t31 = t31[:m.start()] + "  const STALE_H = 24, OLD_H = 72;\n" + t31[m.end():]
m = once(t31, r"^  const sleep = [^\n]*\n", "31: sleep", re.M); t31 = t31[:m.start()] + t31[m.end():]
m = once(t31, r"^  const retryable = e => \{\n.*?\n  \};\n", "31: retryable", re.M | re.S); t31 = t31[:m.start()] + t31[m.end():]
for left in ("TRIES", "WAIT", "sleep", "retryable", "oFS", "oAS"):
    if re.search(r"\b%s\b" % left, t31): die("31: %s is still used." % left)
T["31-price-robust.js"] = t31

# ---- 32-price-history.js: history keeps its data, applySnapshot calls it
t32 = T["32-price-history.js"]
m = once(t32, r"^  const oAS = window\.applySnapshot;\n  window\.applySnapshot = function \(items, wanted, sid\) \{\n    const r = oAS\.apply\(this, arguments\);\n    try \{\n.*?\n    \} catch \(e\) \{ console\.error\(e\); \}\n    return r;\n  \};\n", "32: history wrapper", re.M | re.S)
NEW32 = """  // Called by applySnapshot (script 01i) after every price update. Saves a point for your server and for the World Market.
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
"""
t32 = t32[:m.start()] + NEW32 + t32[m.end():]
if re.search(r"\boAS\b", t32): die("32: oAS is still used.")
T["32-price-history.js"] = t32

# ---- 01i-price-refresh.js: the real fetch and the one applySnapshot
t01 = T["01i-price-refresh.js"]
m = once(t01, r"async function fetchSnapshot\(sid,request,progress\)\{let offset=0.*?return all;\}", "01i: stub fetchSnapshot", re.S)
NEWCODE = """/* ---- Price pipeline: the Questlog fetch (server and World Market, with retry) and ONE applySnapshot. ----
   Script 32 supplies window.__histRecord (price history); without it nothing is saved there. */
@@HELPERS@@
const QL_ITEMS_KEY='ql_items_v2',QL_ITEMS_TTL=24*3600e3;
@@FNREGION@@
const QL_TRIES=4,QL_WAIT=800,qlSleep=ms=>new Promise(r=>setTimeout(r,ms)),qlRetryable=e=>{const m=String(e&&e.message||e),n=e&&e.name;return n==='TimeoutError'||n==='AbortError'||n==='TypeError'||/^HTTP (5\\d\\d|429|408)/.test(m)||/failed to fetch|network|timeout|timed out|load failed/i.test(m);};
function qlRetry(request){return async function(){let last;for(let a=0;a<QL_TRIES;a++){try{return await request.apply(this,arguments);}catch(e){last=e;if(!qlRetryable(e)||a===QL_TRIES-1)break;console.warn('Price request failed ('+(e&&e.message||e)+'), retry '+(a+1)+' of '+(QL_TRIES-1));await qlSleep(QL_WAIT*Math.pow(2,a));}}throw last;};}
async function fetchSnapshot(sid,request,progress){
  const q=qlId(sid);
  if(q==null)throw Error('Only the EU servers and World Markets are supported (prices come from Questlog)');
  const req=qlRetry(request);
  progress(0);
  const names=await qlLoadItems(req);
  const out=qlBuildRows(names,await qlGetListings(req,q));
  out.__ql=true;
  const w=worldFor(sid);
  if(w){try{out.__world={sid:w.key,items:qlBuildRows(names,await qlGetListings(req,w.q))};}catch(e){out.__worldErr=e.message;}}
  return out;
}
function applySnapshot(items,wanted,sid){
  const asked=Array.isArray(wanted)?wanted:[],okp=p=>p!=null&&Number.isFinite(+p)&&+p>0;
  const before=state.caches[sid]||{},old={};
  for(const n of asked){const e=before[n];if(e)old[n]={price:e.price,seen:e.seen,lastPrice:e.lastPrice,lastSeen:e.lastSeen,manual:/manual/i.test(String(e.label||''))};}
  /* A Questlog snapshot covers every item, so every item is stored. Amplify Stone prices are always stored too. */
  let names=items&&items.__ql?items.map(i=>i.name):wanted;
  try{const extra=items.filter(i=>i&&/^Amplify Stone/i.test(i.name||'')&&!/Bound|Fragment/i.test(i.name)).map(i=>i.name);names=Array.from(new Set([].concat(names||[],extra)));}catch(e){}
  const r=applyPrices(items,names,sid),now=new Date().toISOString(),after=state.caches[sid]||{};
  const prevOk=state.refresh&&state.refresh[sid]&&state.refresh[sid].lastSuccess||null;
  for(const n of asked){const e=after[n],o=old[n];if(!e)continue;if(okp(e.price)){e.seen=now;delete e.lastPrice;delete e.lastSeen;}else if(o){if(okp(o.price)&&!o.manual){e.lastPrice=+o.price;e.lastSeen=o.seen||prevOk;}else if(okp(o.lastPrice)){e.lastPrice=+o.lastPrice;e.lastSeen=o.lastSeen;}}}
  if(items&&items.__world){try{applyPrices(items.__world.items,items.__world.items.map(i=>i.name),items.__world.sid);window.__qlWorldErr=null;}catch(e){window.__qlWorldErr=e.message;}}else if(items&&items.__worldErr)window.__qlWorldErr=items.__worldErr;
  try{if(window.__histRecord)window.__histRecord(items,asked,sid);}catch(e){console.error(e);}
  return r;
}"""
NEWCODE = NEWCODE.replace("@@HELPERS@@", "\n".join(h.replace("  const ", "const ", 1) for h in helpers)).replace("@@FNREGION@@", fn)
t01 = t01[:m.start()] + NEWCODE + t01[m.end():]
m = once(t01, r"function applySnapshot\(items,wanted,sid\)\{const byKey=", "01i: base applySnapshot")
t01 = t01[:m.start()] + "function applyPrices(items,wanted,sid){const byKey=" + t01[m.end():]
T["01i-price-refresh.js"] = t01

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for f in FILES: print("  - %s: %+d characters" % (f, len(T[f]) - len(raw[f].replace("\r\n", "\n"))))
if apply:
    for f in FILES: (S / f).write_bytes(T[f].replace("\n", NL[f]).encode("utf-8"))
    print("Done. Run bump_version.bat, start the program, click Self-test (all checks must pass), then Fetch Prices on your server and compare with before.")
