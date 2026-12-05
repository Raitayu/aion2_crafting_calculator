"""Clean-up of dead code and one small patch layer. Run from the repo root.
  python tools/cleanup_dead_code.py           -> checks everything, writes nothing
  python tools/cleanup_dead_code.py --apply   -> does it
What it does:
  01i  The old Splendent table (renderCrafts) and the old "Fetch crafting costs" handler never ran after 20-recipes.js loads: removed.
       renderRefresh now also shows the "prices are old" and "last known price" notes (script 31 did that by wrapping it).
  01c  The old Cooking table (renderCook) is replaced by 21-gamedata.js at load: removed. allMaterials now lists owned items
       that are in no recipe (script 23 did that by wrapping it).
  23   The allMaterials wrapper is removed.
  31   Nothing is left in it: the file and its line in page.html are removed.
renderCrafts and renderCook stay as empty placeholders until 20-recipes.js and 21-gamedata.js install the real ones, because the
app shell draws the saved tab once while it loads. Run add_cleanup_tests.py first and make sure Self-test passes."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"; apply = "--apply" in sys.argv
FILES = ["01i-price-refresh.js", "01c-materials-owned-cooking.js", "23-owned-import.js"]
raw, T, NL = {}, {}, {}
for f in FILES:
    p = S / f
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
    raw[f] = p.read_bytes().decode("utf-8"); NL[f] = "\r\n" if "\r\n" in raw[f] else "\n"; T[f] = raw[f].replace("\r\n", "\n")
def die(msg): sys.exit(msg + " Nothing changed. Send me this message.")
if not PAGE.exists(): die("src/page.html not found.")
if not (S / "31-price-robust.js").exists(): sys.exit("Already done.")
if "function rr(" not in (S / "34-selftest.js").read_bytes().decode("utf-8"): die("Run add_cleanup_tests.py first (the tests are the safety net for this change).")
def once(t, pat, what, flags=0):
    m = list(re.finditer(pat, t, flags))
    if len(m) != 1: die("%s: expected exactly one match, found %d." % (what, len(m)))
    return m[0]
def cut(t, m, new=""): return t[:m.start()] + new + t[m.end():]

# ---- 01i
t = T["01i-price-refresh.js"]
t = cut(t, once(t, r"function renderCrafts\(\)\{const el=\$\('ctable'\).*?el\.innerHTML=html\+'</table>';\}\n", "01i: old renderCrafts", re.S),
        "function renderCrafts(){}/* placeholder: 20-recipes.js installs the real one */\n")
t = cut(t, once(t, r"\$\('cfetch'\)\.onclick=async\(\)=>\{.*?finally\{b\.disabled=false;\}\};\n?", "01i: old cfetch handler", re.S))
NOTES = r"""function refreshNotes(){const rf=state.refresh&&state.refresh[server];if(!rf||rf.pending)return'';
const e2=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),okp=p=>p!=null&&Number.isFinite(+p)&&+p>0,ago=h=>h<1?'under 1 hour':h<48?Math.round(h)+' hours':Math.round(h/24)+' days',parts=[];
if(rf.lastSuccess){const h=(Date.now()-Date.parse(rf.lastSuccess))/36e5;if(h>=24)parts.push(`<span class="${h>=72?'bad':'warn'}">Prices are ${ago(h)} old. Fetch again before relying on totals.</span>`);}
const c=state.caches[server]||{},kept=Object.keys(c).filter(n=>c[n]&&!okp(c[n].price)&&okp(c[n].lastPrice));
if(kept.length)parts.push('<span class="muted">'+kept.length+' item'+(kept.length>1?'s have':' has')+' no current listing. Last known price (not used in totals): '+kept.slice(0,8).map(n=>e2(n)+' '+Math.round(c[n].lastPrice).toLocaleString()+(c[n].lastSeen?' ('+ago((Date.now()-Date.parse(c[n].lastSeen))/36e5)+' ago)':'')).join(', ')+(kept.length>8?' and '+(kept.length-8)+' more':'')+'.</span>');
return parts.length?'<div class="pr-extra" style="margin-top:4px">'+parts.join('<br>')+'</div>':'';}
"""
m = once(t, r"\$\('refresh'\)\.innerHTML=h;\$\('krefresh'\)\.innerHTML=h;if\(\$\('mrefresh'\)\)\$\('mrefresh'\)\.innerHTML=h;\}\n", "01i: end of renderRefresh")
t = cut(t, m, "const x=refreshNotes();$('refresh').innerHTML=h+x;$('krefresh').innerHTML=h+x;if($('mrefresh'))$('mrefresh').innerHTML=h+x;}\n" + NOTES)
T["01i-price-refresh.js"] = t

# ---- 01c
t = T["01c-materials-owned-cooking.js"]
t = cut(t, once(t, r"function renderCook\(\)\{const ui=state\.ui,keep=.*?save\(\);renderCook\(\);\}\);\}", "01c: old renderCook", re.S),
        "function renderCook(){}/* placeholder: 21-gamedata.js installs the real one */")
m = once(t, r"m\.set\(k,\(info\(k\)\|\|k===E\)\?'Balaur':'Other'\);return m;\}", "01c: allMaterials")
t = cut(t, m, "m.set(k,(info(k)||k===E)?'Balaur':'Other');for(const k of Object.keys(state.inv||{}))if(!m.has(k))m.set(k,'Other');return m;}")
T["01c-materials-owned-cooking.js"] = t

# ---- 23
t = T["23-owned-import.js"]
t = cut(t, once(t, r"[ \t]*const origAM = window\.allMaterials;\n[ \t]*window\.allMaterials = function \(\) \{[^\n]*\n", "23: allMaterials wrapper"))
if "origAM" in t: die("23: origAM is still used.")
T["23-owned-import.js"] = t

# ---- page.html and script 31
ph_raw = PAGE.read_bytes().decode("utf-8"); ph_nl = "\r\n" if "\r\n" in ph_raw else "\n"; ph = ph_raw.replace("\r\n", "\n")
ph = cut(ph, once(ph, r"<script>@@31-price-robust\.js@@</script>\n?", "page.html: script 31 line"))
others = []
for base in (root / "src", root / "tools"):
    for q in base.rglob("*"):
        if q.is_file() and q.suffix in (".js", ".py", ".html", ".bat", ".md") and q.name not in ("31-price-robust.js", "page.html", "cleanup_dead_code.py"):
            try:
                if "31-price-robust" in q.read_text(encoding="utf-8", errors="ignore"): others.append(str(q.relative_to(root)))
            except OSError: pass

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for f in FILES: print("  - %s: %+d characters" % (f, len(T[f]) - len(raw[f].replace("\r\n", "\n"))))
print("  - src/page.html: line for 31-price-robust.js removed; src/scripts/31-price-robust.js deleted")
if others: print("  NOTE: these files still mention 31-price-robust, please look: " + ", ".join(others))
if apply:
    for f in FILES: (S / f).write_bytes(T[f].replace("\n", NL[f]).encode("utf-8"))
    PAGE.write_bytes(ph.replace("\n", ph_nl).encode("utf-8")); (S / "31-price-robust.js").unlink()
    print("Done. Run bump_version.bat, start the program, click Self-test (all checks must pass), then fetch prices and open the Splendent, Cooking and Owned tabs.")
