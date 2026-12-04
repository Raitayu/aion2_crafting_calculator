"""Moves the big data tables out of 21-gamedata.js and 20-recipes.js into their own files. Run from the repo root.
  python tools/split_data.py           -> checks everything, writes nothing
  python tools/split_data.py --apply   -> does it
New files: 21a-gamedata-tables.js (const GD) and 20a-recipes-data.js (const RD). Each loads right before the script that uses it.
Only pure data is moved; the tool refuses to move anything that touches the page, the state or other code."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"; apply = "--apply" in sys.argv
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
for p in (S, PAGE):
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
JOBS = [dict(src="21-gamedata.js", out="21a-gamedata-tables.js", name="GD", start="const GD = ", until="const PROFS", title="Game data tables (enhance and amplify costs, fodder items, success rates, stage mastery, NPC prices, dishes)."),
        dict(src="20-recipes.js", out="20a-recipes-data.js", name="RD", start="const RD = ", until=None, title="Recipe data for the Splendent Prices tab.")]
if (S / JOBS[0]["out"]).exists() or (S / JOBS[1]["out"]).exists(): sys.exit("Already done.")
def strip_strings(t):
    out = []; i = 0; n = len(t)
    while i < n:
        c = t[i]
        if c in "'\"`":
            q = c; i += 1
            while i < n and t[i] != q:
                if t[i] == "\\": i += 1
                i += 1
            i += 1; out.append('""'); continue
        out.append(c); i += 1
    return "".join(out)
def match_brace(t, i):
    d = 0; n = len(t)
    while i < n:
        c = t[i]
        if c in "'\"`":
            q = c; i += 1
            while i < n and t[i] != q:
                if t[i] == "\\": i += 1
                i += 1
        elif c == "{": d += 1
        elif c == "}":
            d -= 1
            if d == 0: return i + 1
        i += 1
    sys.exit("Unbalanced braces. Nothing changed. Send me this message.")
page = rd(PAGE); newpage = page; results = []
alltexts = {p.name: rd(p) for p in S.glob("*.js")}
for j in JOBS:
    t = alltexts.get(j["src"])
    if t is None: sys.exit("%s not found." % j["src"])
    if t.count(j["start"]) != 1: sys.exit("Expected exactly one '%s' in %s (found %d). Nothing changed. Send me this message." % (j["start"], j["src"], t.count(j["start"])))
    a = t.index(j["start"]); a = t.rfind("\n", 0, a) + 1
    if j["until"]:
        if t.count(j["until"]) != 1: sys.exit("Expected exactly one '%s' in %s. Nothing changed. Send me this message." % (j["until"], j["src"]))
        e = t.index(j["until"]); ls = t.rfind("\n", 0, e) + 1
        if t[ls:e].strip() == "": e = ls
    else:
        e = match_brace(t, t.index("{", t.index(j["start"])))
        m = re.match(r"\s*;[ \t]*(?:\r?\n)?", t[e:]); e += m.end() if m else 0
    seg = t[a:e]
    if not seg.rstrip().endswith((";", "}")): sys.exit("The data section in %s does not end cleanly. Nothing changed. Send me this message." % j["src"])
    bare = strip_strings(seg)
    if bare.count("{") != bare.count("}") or bare.count("[") != bare.count("]") or bare.count("(") != bare.count(")"): sys.exit("The data section in %s is not balanced. Nothing changed. Send me this message." % j["src"])
    hit = re.findall(r"\b(state|document|window|typeof|server|cache|save|render\w*|fetch\w*|localStorage|store|this)\b", bare)
    if hit: sys.exit("The data section in %s touches other code (%s). Nothing changed. Send me this message." % (j["src"], ", ".join(sorted(set(hit)))))
    others = [n for n, x in alltexts.items() if n != j["src"] and re.search(r"(?<![\w$])%s(?![\w$])" % j["name"], x)]
    if others: sys.exit("The name %s is also used in %s. Nothing changed. Send me this message." % (j["name"], ", ".join(others)))
    tok = "@@" + j["src"] + "@@"
    if newpage.count(tok) != 1: sys.exit("Expected exactly one %s in page.html. Nothing changed." % tok)
    nl = "\r\n" if "\r\n" in page else "\n"
    newpage = newpage.replace(tok, "@@" + j["out"] + "@@" + nl + tok, 1)
    body = "/* " + j["title"] + " Data only; the code that uses it is in " + j["src"] + ". */" + nl + seg.lstrip() .rstrip() + nl
    results.append((j, t[:a] + t[e:], body, len(seg)))
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
for j, rest, body, n in results: print("  - %s: %.1f KB of data moved to %s (%.1f KB of code stay)" % (j["src"], n / 1024, j["out"], len(rest.encode()) / 1024))
if apply:
    for j, rest, body, n in results:
        (S / j["src"]).write_bytes(rest.encode("utf-8")); (S / j["out"]).write_bytes(body.encode("utf-8"))
    PAGE.write_bytes(newpage.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test and open the Planner, Splendent Prices, Cooking and Upgrades tabs.")
