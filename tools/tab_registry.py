"""Replaces the chain of showTab wrappers by one tab registry in 01j. Run from the repo root.
  python tools/tab_registry.py           -> checks everything, writes nothing
  python tools/tab_registry.py --apply   -> does it
Each tab becomes one registerTab({key, panel, button, onShow}) line. showTab() in 01j hides every panel, highlights one button,
remembers built-in tabs for the next visit, and calls the tab's onShow. Scripts 09, 14, 17, 18 and 28 lose their wrappers."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv; S = root / "src" / "scripts"
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
NAMES = {"shell": "01j-app-shell.js", "upg": "09-upgrades-tab.js", "arc": "14-arcana-tab.js", "ody": "17-odyle.js", "ql": "18-questlog.js", "stale": "28-apply-stale.js"}
for n in NAMES.values():
    if not (S / n).exists(): sys.exit("%s not found. Run this from the repo root." % (S / n))
T = {k: rd(S / n) for k, n in NAMES.items()}
if "function registerTab" in T["shell"]: sys.exit("Already done.")
def once(s, needle, what):
    if s.count(needle) != 1: sys.exit("Expected exactly one %s (found %d). Nothing changed. Send me this message." % (what, s.count(needle)))
    return s.index(needle)
# ---- nobody else may touch showTab or use these names
bad = []
for p in sorted(S.glob("*.js")):
    t = rd(p)
    if p.name not in NAMES.values() and re.search(r"window\.showTab\s*=(?!=)|=\s*(?:window\.)?showTab\s*[;,)]", t): bad.append(p.name + " wraps or copies showTab")
    if p.name != NAMES["shell"] and re.search(r"\b(?:const|let|var|function)\s+(?:TABS|registerTab)\b", t): bad.append(p.name + " already defines TABS or registerTab")
if bad: sys.exit("Found things this step does not expect. Nothing changed. Send me this list:\n  " + "\n  ".join(bad))
def match_brace(t, i):
    d = 0; n = len(t)
    while i < n:
        c = t[i]
        if c in "'\"`":
            q = c; i += 1
            while i < n and t[i] != q:
                if t[i] == "\\": i += 1
                i += 1
        elif c == "/" and t[i + 1:i + 2] == "/":
            i = t.find("\n", i); i = n if i < 0 else i; continue
        elif c == "/" and t[i + 1:i + 2] == "*":
            i = t.find("*/", i + 2); i = n if i < 0 else i + 2; continue
        elif c == "{": d += 1
        elif c == "}":
            d -= 1
            if d == 0: return i + 1
        i += 1
    sys.exit("Unbalanced braces. Nothing changed. Send me this message.")
def wrapper_end(t, start, must):
    k = t.find("window.showTab = function", start)
    if k < 0: sys.exit("Could not find the showTab wrapper. Nothing changed. Send me this message.")
    b = t.index("{", k); e = match_brace(t, b)
    if t[e:e + 1] == ";": e += 1
    for m in must:
        if m not in t[start:e]: sys.exit("The showTab wrapper is not the one I expected (missing %s). Nothing changed. Send me this message." % m)
    return e
def cut(t, a_marker, must, replacement, wrapped_by_if=False):
    a = once(t, a_marker, "'%s'" % a_marker); e = wrapper_end(t, a, must)
    return t[:a] + replacement + t[e:]
new = {}
# ---- 01j
sh = T["shell"]; nl = "\r\n" if "\r\n" in sh else "\n"
m = re.search(r"function showTab\(n\)\{[^\r\n]*if\(n==='H'\)renderChar\(\);\}", sh)
if not m or len(re.findall(r"function showTab\(n\)\{", sh)) != 1: sys.exit("Could not find showTab in 01j. Nothing changed. Send me this message.")
reg = nl.join([
"/* Tabs: one entry per tab. A script that adds a tab calls registerTab() once and showTab() does the rest.",
"   persist: remembered for the next visit.  before: runs before the switch.  onShow: runs after it. */",
"const TABS=[",
" {key:'P',panel:'pPlanner',button:'tabP',persist:true},",
" {key:'M',panel:'pMat',button:'tabM',persist:true,onShow:()=>renderMat()},",
" {key:'O',panel:'pOwned',button:'tabO',persist:true,onShow:()=>renderOwned()},",
" {key:'K',panel:'pCook',button:'tabK',persist:true,onShow:()=>renderCook()},",
" {key:'S',panel:'pSoul',button:'tabS',persist:true,onShow:()=>renderSoul()},",
" {key:'L',panel:'pPools',button:'tabL',persist:true,onShow:()=>{if(!poolDirty)syncSoulEditor();}},",
" {key:'C',panel:'pCraft',button:'tabC',persist:true,onShow:()=>renderCrafts()},",
" {key:'H',panel:'pChar',button:'tabH',persist:true,onShow:()=>renderChar()}];",
"function registerTab(t){TABS.push({persist:false,...t});}",
"function showTab(n){const tab=TABS.find(t=>t.key===n)||TABS[0];",
" if(tab.before)tab.before();",
" for(const t of TABS){const p=document.getElementById(t.panel),b=document.getElementById(t.button);if(p)p.hidden=t!==tab;if(b)b.classList.toggle('on',t===tab);}",
" if(tab.persist){state.ui.tab=tab.key;save();}",
" if(tab.onShow)tab.onShow();}"])
new["shell"] = sh[:m.start()] + reg + sh[m.end():]
# ---- 09, 14, 28: a wrapper that returns early for its own tab
def nlof(t): return "\r\n" if "\r\n" in t else "\n"
new["upg"] = cut(T["upg"], "const origShow = window.showTab;", ["n === 'U'", "origShow.apply(this, arguments)"], "registerTab({ key: 'U', panel: 'pUpg', button: 'tabU', onShow: render });")
new["arc"] = cut(T["arc"], "const prev = window.showTab;", ["n === 'A'", "prev.apply(this, arguments)"], "registerTab({ key: 'A', panel: 'pArc', button: 'tabA', onShow: render });")
new["stale"] = cut(T["stale"], "const oShow = window.showTab;", ["n === 'U'", "tryRestore()", "oShow.apply(this, arguments)"], "{ const t = TABS.find(x => x.key === 'U'); if (t) t.before = tryRestore; }")
# ---- 17, 18: own click handler + a second hide handler + wrapper
def own_tab(t, first, key, panel, button, onshow):
    a = once(t, first, "'%s'" % first); k = t.index("const orig = window.showTab;", a); e = wrapper_end(t, k, ["orig.apply(this, arguments)"])
    seg = t[a:e]
    for need in ("function showMine", "btn.onclick = showMine", "bar.addEventListener('click'"):
        if need not in seg: sys.exit("Unexpected content in the %s tab code (missing %s). Nothing changed. Send me this message." % (button, need))
    n = nlof(t)
    return t[:a] + ("btn.onclick = () => showTab('%s');" % key) + n + ("  registerTab({ key: '%s', panel: '%s', button: '%s', onShow: %s });" % (key, panel, button, onshow)) + t[e:]
new["ody"] = own_tab(T["ody"], "const panels = () =>", "D", "pOdyle", "tabD", "render")
new["ql"] = own_tab(T["ql"], "function showMine() {", "Q", "pQlCmp", "tabQ", "renderCmp")
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01j: showTab now works from one table of tabs (registerTab adds a tab)")
print("  - 09 (Upgrades), 14 (Arcana), 17 (Odyle), 18 (Server vs World Market): each registers its tab; their own hide/show code is removed")
print("  - 28: sets the 'before' step of the Upgrades tab instead of wrapping showTab")
if apply:
    for k, n in NAMES.items(): (S / n).write_bytes(new[k].encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test and click through every tab.")
