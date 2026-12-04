"""Moves the Character-page clean-up from script 03 into 01g-damage-ui-character.js.
Script 03 built the Attributes and Equipment sections in renderChar and then deleted them again; this removes both steps.
Run from the repo root:  python tools/fold_char_render.py                       (checks only)
                         python tools/fold_char_render.py --apply               (does it)
                         python tools/fold_char_render.py --apply --fix-text    (also corrects one sentence in the damage-model note)"""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv; fix_text = "--fix-text" in sys.argv; S = root / "src" / "scripts"
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
f1, f3 = S / "01g-damage-ui-character.js", S / "03-ui-layout-v5.js"
for p in (f1, f3):
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
a, b = rd(f1), rd(f3)
if "const oR=window.renderChar;" not in b: sys.exit("Already done (script 03 no longer wraps renderChar).")
def once(s, needle, what):
    if s.count(needle) != 1: sys.exit("Expected exactly one %s (found %d). Nothing changed. Send me this message." % (what, s.count(needle)))
    return s.index(needle)
bad = [p.name for p in sorted(S.glob("*.js")) if not p.name.startswith(("01g", "03-")) and re.search(r"data-copen(?!2)|Equipment and soulbind|summary>Attributes", rd(p))]
if bad: sys.exit("These scripts mention the Equipment or Attributes sections that would be removed. Nothing changed. Send me this list: " + ", ".join(bad))
# ---- 01g
r0 = once(a, "function renderChar(){", "renderChar in 01g")
head, rc = a[:r0], a[r0:]
m1 = re.search(r" const p=c\.profile\|\|\{\},pools=soulPools\(\),cls=p\.className,classes=\[[^\r\n]*\];\r?\n const odds=[^\r\n]*\r?\n", rc)
if not m1: sys.exit("Could not find the odds helper in renderChar. Nothing changed. Send me this message.")
nl = "\r\n" if "\r\n" in a else "\n"
rc = rc[:m1.start()] + " const p=c.profile||{};" + nl + rc[m1.end():]
s0 = once(rc, " const attrs=(c.attrs||[])", "attrs line"); s1 = once(rc, " box.innerHTML=card+dmgHtml()+`", "box.innerHTML line")
seg = rc[s0:s1]
if not s0 < s1 or "const rows=CHAR_SLOTS.map" not in seg or "box.innerHTML" in seg: sys.exit("Unexpected content between attrs and box.innerHTML. Nothing changed. Send me this message.")
rc = rc[:s0] + rc[s1:]
m2 = re.search(r"box\.innerHTML=card\+dmgHtml\(\)\+`.*?`;(?=\r?\n const img=)", rc, re.S)
if not m2 or "Equipment and soulbind" not in m2.group(0): sys.exit("Could not find the page template in renderChar. Nothing changed. Send me this message.")
rc = rc[:m2.start()] + "box.innerHTML=card+dmgHtml();" + rc[m2.end():]
cp = "box.querySelectorAll('[data-copen]').forEach(b=>b.onclick=()=>charOpenInSoulbind(b.dataset.copen));"
once(rc, cp, "data-copen wiring"); rc = rc.replace(cp, "", 1)
new1 = head + rc
if fix_text:
    old = "ignores Boss Defense, Power Shard and Attack Bonus."; once(new1, old, "model note sentence"); new1 = new1.replace(old, "ignores Boss Defense and Power Shard.", 1)
# ---- 03
w0 = once(b, "const oR=window.renderChar;", "renderChar wrapper in 03"); w1 = once(b, "if(state&&state.char)try{renderChar();}catch(e){}", "final render in 03")
if not w0 < w1 or b[w0:w1].count("window.") != 2 or "window.renderChar=function" not in b[w0:w1]: sys.exit("Unexpected content in 03. Nothing changed. Send me this message.")
new3 = b[:w0] + b[w1:]
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01g: renderChar no longer builds the Attributes and Equipment sections")
print("  - 03: the wrapper that deleted them again is removed (the layout parts of 03 stay)")
if fix_text: print("  - 01g: note now says the model ignores Boss Defense and Power Shard (Attack Bonus is modeled)")
if apply:
    f1.write_bytes(new1.encode("utf-8")); f3.write_bytes(new3.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test.")
