"""Writes the failed-crafts rule of the planner straight into compute() and removes the text-patching from script 21.
Run from the repo root:  python tools/fold_planner_failure.py            (checks only)
                         python tools/fold_planner_failure.py --apply    (does it)
Numbers stay the same. Script 21 keeps supplying the mastery rules (window.__stageMult / window.__stageSc)."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; apply = "--apply" in sys.argv
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
fb, fg = S / "01b-planner-core.js", S / "21-gamedata.js"
for p in (fb, fg):
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
b, g = rd(fb), rd(fg)
if "failMult" in b: sys.exit("Already done.")
def once(s, needle, what):
    if s.count(needle) != 1: sys.exit("Expected exactly one %s (found %d). Nothing changed. Send me this message." % (what, s.count(needle)))
    return s.index(needle)
HEAD = "function compute(f,start,t,qty,model){"; h0 = once(b, HEAD, "compute in 01b"); h1 = once(b, "function fillStages(", "fillStages in 01b")
REPS = [("prevW=1,prevCombo=false", "prevW=1,prevCombo=false,prevSc=1"),
        ("chance*prevW", "chance*prevSc*prevW"),
        ("for(const [k,v] of r.inputs){const n=v*w*qty;", "const mm=failMult(r);for(const [k,v] of r.inputs){const n=v*w*mm*qty;"),
        ("rows.push({...r,w,", "rows.push({...r,w:w*mm,"),
        ("prevW=w;prevCombo=!!r.combo;", "prevW=w;prevCombo=!!r.combo;prevSc=failSc(r);")]
nb = b
for a, c in REPS:
    i = once(nb, a, "'%s' in 01b" % a)
    if not h0 < i < h1: sys.exit("'%s' is not inside compute. Nothing changed. Send me this message." % a)
    nb = nb.replace(a, c, 1); h1 += len(c) - len(a)
nl = "\r\n" if "\r\n" in b else "\n"
helper = ("/* Failed crafts: script 21 supplies the mastery rules (window.__stageMult = extra attempts per stage, window.__stageSc = combo success rate)." + nl +
          "   Without it every stage counts once. */" + nl +
          "const failMult=r=>window.__stageMult?window.__stageMult(r):1,failSc=r=>window.__stageSc?window.__stageSc(r):1;" + nl)
j = nb.index(HEAD); nb = nb[:j] + helper + nb[j:]
# ---- 21: remove the text patching
START = "if (typeof window.compute === 'function') {"; a = once(g, START, "the compute patch in 21")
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
    sys.exit("Unbalanced braces in 21. Nothing changed. Send me this message.")
e = match_brace(g, g.index("{", a)); seg = g[a:e]
if "__plannerFail" not in seg or "Planner failure model" not in seg or "window.compute = (0, eval)" not in seg: sys.exit("Unexpected content in the compute patch. Nothing changed. Send me this message.")
tail = re.match(r"[ \t]*(?:\r?\n)?", g[e:]).group(0)
ng = g[:a] + g[e + len(tail):]
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01b compute: the failed-crafts rule is now written into the function (5 small edits)")
print("  - 21: the code that rewrote compute's source text (and the __plannerFail marker) is removed")
if apply:
    fb.write_bytes(nb.encode("utf-8")); fg.write_bytes(ng.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test. In the planner, compare a stage range with 'Include failed crafts' on and off.")
