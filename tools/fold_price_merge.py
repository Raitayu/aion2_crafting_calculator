"""Second step of the price fold: the World Market price merge moves into the scripts that own the data. Run from the repo root.
  python tools/fold_price_merge.py           -> checks everything, writes nothing
  python tools/fold_price_merge.py --apply   -> does it
Before: 18-questlog.js replaced cache() and readable(), wrapped renderOwned and doRender, and overrode renderCrafts (which
20-recipes.js replaces again, so that override never ran for long). After: 01b holds cache() (the cheaper of your server and
the World Market) and rawCache() (always your server) and the price-source label; 01c's Owned Materials uses rawCache();
the Shopping list shows the source itself. 18 keeps only the World Market screens (server menu, checkbox, comparison tab).
Run add_merge_tests.py first and make sure Self-test passes before you run this."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
FILES = ["01b-planner-core.js", "01c-materials-owned-cooking.js", "01i-price-refresh.js", "18-questlog.js"]
raw, T, NL = {}, {}, {}
for f in FILES:
    p = S / f
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
    raw[f] = p.read_bytes().decode("utf-8"); NL[f] = "\r\n" if "\r\n" in raw[f] else "\n"; T[f] = raw[f].replace("\r\n", "\n")
allx = {p.name: p.read_bytes().decode("utf-8").replace("\r\n", "\n") for p in S.glob("*.js")}
def die(msg): sys.exit(msg + " Nothing changed. Send me this message.")
if "function rawCache()" in T["01b-planner-core.js"]: sys.exit("Already done.")
if "function mrg(" not in allx.get("34-selftest.js", ""): die("Run add_merge_tests.py first (the tests are the safety net for this change).")
if "qlRetry" not in T["01i-price-refresh.js"]: die("Run fold_price_pipeline.py first.")
def once(t, pat, what, flags=0):
    m = list(re.finditer(pat, t, flags))
    if len(m) != 1: die("%s: expected exactly one match, found %d." % (what, len(m)))
    return m[0]
NEWNAMES = ["rawCache", "qlOwn", "qlMerge", "qlSell", "qlSellKey", "qlIsSell", "srcTag", "readablePlain", "worldCache"]
for nm in NEWNAMES:
    for other, tx in allx.items():
        if other != "18-questlog.js" and re.search(r"(?<![\w$.])%s(?![\w$])" % nm, tx): die("The name %s is already used in %s." % (nm, other))

# ---- 01i: the three small helpers move to 01b (they are needed as soon as cache() runs)
t01i = T["01i-price-refresh.js"]; helpers = []
for nm in ("isW", "qlId", "worldFor"):
    m = once(t01i, r"^const %s = [^\n]*\n" % nm, "01i: const " + nm, re.M); helpers.append(m.group(0).rstrip("\n")); t01i = t01i[:m.start()] + t01i[m.end():]
T["01i-price-refresh.js"] = t01i

# ---- 01b: cache(), rawCache(), the label text, the Shopping list source
t01b = T["01b-planner-core.js"]
BLOCK = """/* ---- World Market merge. cache() is what every BUYING calculation uses: for each item the cheaper of your server and the World Market,
   with src ('Server' or 'Global Market') and a label that starts with @SV|other price| or @GM|other price|. rawCache() is always your server. ---- */
@@HELPERS@@
function rawCache(){return state.caches[server]||(state.caches[server]={});}
const qlOwn=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
function qlMerge(s,w){const sp=s&&valid(s.price)?+s.price:null,wp=w&&valid(w.price)?+w.price:null;if(s&&/manual/i.test(String(s.label||'')))return s;if(sp==null&&wp==null)return s||w;const useS=sp!=null&&(wp==null||sp<=wp),pick=useS?s:w,other=useS?wp:sp;return{...pick,label:`@${useS?'SV':'GM'}|${other==null?'':other}|${pick.label||''}`,src:useS?'Server':'Global Market'};}
let qlSell=null,qlSellKey='';
function qlIsSell(k){const key=COOK.length+'|'+(COOK[0]&&COOK[0].name);if(!qlSell||qlSellKey!==key){qlSell=new Set(COOK.map(r=>r.name));qlSellKey=key;}return qlSell.has(k);}
function worldCache(){if(isW(server)||state.ui.useWorld===false)return null;const w=worldFor(server),wc=w&&state.caches[w.key];return wc&&Object.keys(wc).length?wc:null;}
function cache(){const raw=rawCache(),wc=worldCache();if(!wc)return raw;return new Proxy(raw,{get(t,k,r){if(typeof k!=='string'||!(qlOwn(t,k)||qlOwn(wc,k))||qlIsSell(k))return Reflect.get(t,k,r);return qlMerge(t[k],wc[k]);}});}
window.__qlMerged=function(){const raw=rawCache(),wc=worldCache();if(!wc)return raw;const out={};for(const k of new Set([...Object.keys(raw),...Object.keys(wc)]))out[k]=qlIsSell(k)?raw[k]:qlMerge(raw[k],wc[k]);return out;};
const srcTag=k=>{const e=cache()[k];return e&&e.src?`<span class="qsrc ${e.src==='Global Market'?'gm':'sv'}">${e.src}</span>`:'';};
""".replace("@@HELPERS@@", "\n".join(helpers))
m = once(t01b, r"function cache\(\)\{return state\.caches\[server\]\|\|\(state\.caches\[server\]=\{\}\);\}", "01b: cache()")
t01b = t01b[:m.start()] + BLOCK.rstrip("\n") + t01b[m.end():]
READ = """function readable(label){const m=/^@(SV|GM)\\|(\\d*)\\|([\\s\\S]*)$/.exec(String(label||''));if(!m)return readablePlain(label);const gm=m[1]==='GM',note=m[2]===''?' (only listed here)':` (${gm?'server':'Global Market'}: ${fmt(+m[2])})`;return (gm?'Global Market':'Server')+note+'\\n'+readablePlain(m[3]);}
function readablePlain(label){const s=String(label||'Missing'),"""
m = once(t01b, r"function readable\(label\)\{const s=String\(label\|\|'Missing'\),", "01b: readable()")
t01b = t01b[:m.start()] + READ + t01b[m.end():]
cands = ["fmt(v.price)+((state.farm&&k===E)?'':dealTag(k))}</td>", "<td>${v.price==null?'Missing':fmt(v.price)}</td>"]
hit = [c for c in cands if t01b.count(c) == 1]
if not hit: die("01b: the Unit Kina cell of the Shopping list was not found.")
c = hit[0]
t01b = t01b.replace(c, "fmt(v.price)+((state.farm&&k===E)?'':dealTag(k))+srcTag(k)}</td>" if c == cands[0] else "<td>${v.price==null?'Missing':fmt(v.price)+srcTag(k)}</td>", 1)
T["01b-planner-core.js"] = t01b

# ---- 01c: Owned Materials always shows your own server's price
t01c = T["01c-materials-owned-cooking.js"]
m = once(t01c, r"pr=valid\(cache\(\)\[k\]\?\.price\)\?\+cache\(\)\[k\]\.price:null,gross=", "01c: renderOwned price")
t01c = t01c[:m.start()] + "pr=valid(rawCache()[k]?.price)?+rawCache()[k].price:null,gross=" + t01c[m.end():]
T["01c-materials-owned-cooking.js"] = t01c

# ---- 18: only the World Market screens stay
t18 = T["18-questlog.js"]
a = once(t18, r"^  let rawMode = false;\n", "18: rawMode", re.M); b = once(t18, r"^  const css = document\.createElement\('style'\);\n", "18: css", re.M)
if not a.start() < b.start(): die("18: sections out of order.")
cut1 = t18[a.start():b.start()]
for need in ("function merge(", "window.cache = function", "window.__qlMerged = function", "window.readable = function", "window.renderOwned = function"):
    if cut1.count(need) != 1: die("18: '%s' not found once in the section I remove." % need)
t18 = t18[:a.start()] + t18[b.start():]
a = once(t18, r"^  function decorate\(\) \{\n", "18: decorate", re.M); b = once(t18, r"^  // ---------- Splendent Prices", "18: Splendent marker", re.M)
cut2 = t18[a.start():b.start()]
if cut2.count("window.doRender = function") != 1: die("18: the doRender wrapper is not what I expected.")
t18 = t18[:a.start()] + t18[b.start():]
a = once(t18, r"^  // ---------- Splendent Prices", "18: Splendent marker", re.M); b = once(t18, r"^  const lab = document\.createElement\('label'\); lab\.style\.marginLeft", "18: checkbox", re.M)
cut3 = t18[a.start():b.start()]
if cut3.count("window.renderCrafts = function") != 1: die("18: the renderCrafts override is not what I expected.")
t18 = t18[:a.start()] + t18[b.start():]
for left in ("rawMode", "isSellName", "sellNames", "origCache", "worldCache", "origReadable", "decorate", "origRC", "merge(", "origFS", "origAS"):
    if left in t18: die("18: '%s' is still used outside the sections I remove." % left)
T["18-questlog.js"] = t18

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for f in FILES: print("  - %s: %+d characters" % (f, len(T[f]) - len(raw[f].replace("\r\n", "\n"))))
if apply:
    for f in FILES: (S / f).write_bytes(T[f].replace("\n", NL[f]).encode("utf-8"))
    print("Done. Run bump_version.bat, start the program, click Self-test (all checks must pass), then check the Shopping list, Material Prices and Owned Materials with the World Market on and off.")
