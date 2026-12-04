"""Patch map: shows how the scripts in src/scripts depend on each other. Read-only for the app.
Run from the repo root:   python tools/patch_map.py
Writes docs/PATCH_MAP.md (commit it, so it can be read on GitHub)."""
import re, sys, bisect, pathlib, collections

root = pathlib.Path.cwd(); S = root / "src" / "scripts"; page = root / "src" / "page.html"
if not S.exists() or not page.exists(): sys.exit("Run this from the repo root (the folder that contains src/).")
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8", errors="replace")

WORD = re.compile(r"[A-Za-z_$][\w$]*")
WINASSIGN = re.compile(r"window\s*\.\s*([A-Za-z_$][\w$]*)\s*=(?![=>])")
REGEX_AFTER_WORDS = {"return", "typeof", "case", "in", "of", "delete", "void", "throw", "new", "else", "do", "instanceof"}

def scan(text):
    """Light JavaScript scanner. Returns events (pos, kind, name, depth, paren)."""
    n = len(text); i = 0; depth = 0; paren = 0; tpl = []; last = ""; lastword = ""; ev = []; pend = None

    def tpl_body(j):
        nonlocal depth
        while j < n:
            ch = text[j]
            if ch == "\\": j += 2; continue
            if ch == "`": return j + 1
            if ch == "$" and text[j + 1:j + 2] == "{": tpl.append(depth); depth += 1; return j + 2
            j += 1
        return n

    while i < n:
        c = text[i]
        if c in " \t\r\n": i += 1; continue
        if c == "/" and text[i + 1:i + 2] == "/":
            j = text.find("\n", i); i = n if j < 0 else j; continue
        if c == "/" and text[i + 1:i + 2] == "*":
            j = text.find("*/", i + 2); i = n if j < 0 else j + 2; continue
        if c in "\"'":
            j = i + 1
            while j < n and text[j] != c and text[j] != "\n":
                if text[j] == "\\": j += 1
                j += 1
            i = j + 1; last = "val"; pend = None; continue
        if c == "`":
            i = tpl_body(i + 1); last = "val"; pend = None; continue
        if c == "/":
            if last == "" or last in "(,=:[!&|?{};+-*%<>~^" or (last == "w" and lastword in REGEX_AFTER_WORDS):
                j = i + 1; cls = False; ok = False
                while j < n:
                    ch = text[j]
                    if ch == "\\": j += 2; continue
                    if ch == "\n": break
                    if ch == "[": cls = True
                    elif ch == "]": cls = False
                    elif ch == "/" and not cls: ok = True; break
                    j += 1
                if ok:
                    j += 1
                    while j < n and text[j].isalpha(): j += 1
                    i = j; last = "val"; continue
            i += 1; last = "/"; continue
        if c.isdigit():
            j = i
            while j < n and (text[j].isalnum() or text[j] in "._"): j += 1
            i = j; last = "val"; pend = None; continue
        m = WORD.match(text, i)
        if m:
            w = m.group(0)
            if pend in ("fn", "var"):
                ev.append((i, "decl", w, depth, paren)); pend = None
            elif w == "function": pend = "fn"
            elif w in ("const", "let", "var"): pend = "var"
            else: pend = None
            if w == "window":
                a = WINASSIGN.match(text, i)
                if a: ev.append((i, "assign", a.group(1), depth, paren))
            i = m.end(); last = "w"; lastword = w; continue
        if c == "{": depth += 1
        elif c == "}":
            depth -= 1
            if tpl and tpl[-1] == depth: tpl.pop(); i = tpl_body(i + 1); last = "val"; continue
        elif c == "(": paren += 1
        elif c == ")": paren -= 1
        i += 1; last = c; pend = None
    return ev

order = []
for m in re.finditer(r"@@([^@\r\n]+\.js)@@", rd(page)):
    if m.group(1) not in order: order.append(m.group(1))
files = sorted(p.name for p in S.glob("*.js"))
unloaded = [f for f in files if f not in order]
order = [f for f in order if (S / f).exists()]
texts = {f: rd(S / f) for f in order + unloaded}
allsrc = "\n".join(texts.values()) + "\n" + rd(page)

info = {}
for f, t in texts.items():
    starts = [0] + [m.end() for m in re.finditer("\n", t)]
    ev = scan(t)
    info[f] = {"ev": ev, "line": (lambda pos, st=starts: bisect.bisect_right(st, pos))}

declared = set()
for f in order:
    for pos, kind, name, d, p in info[f]["ev"]:
        if kind == "decl" and d == 0 and p == 0: declared.add(name)

touch = collections.defaultdict(list)
for f in order:
    t = texts[f]; seen = set()
    for pos, kind, name, d, p in info[f]["ev"]:
        ln = info[f]["line"](pos)
        if kind == "decl" and d == 0 and p == 0: touch[name].append((f, "declared", ln)); seen.add((name, ln))
        elif kind == "assign": touch[name].append((f, "set on window", ln)); seen.add((name, ln))
    for name in declared:
        for m in re.finditer(r"(?<![\w$.])" + re.escape(name) + r"\s*=\s*(?:async\s+)?function\b", t):
            ln = info[f]["line"](m.start())
            if (name, ln) not in seen and not (f, "declared", ln) in touch[name]: touch[name].append((f, "replaced", ln))

multi = {n: v for n, v in touch.items() if len({x[0] for x in v}) >= 2}
def short(f): return f.replace(".js", "")
out = ["# Patch map", "", "Made by `tools/patch_map.py`. Read-only overview of how the scripts in `src/scripts` depend on each other. Rebuild it any time with `python tools/patch_map.py`.", ""]
out += ["## Load order", "", "| # | Script | Size | Lines |", "|---|---|---|---|"]
for k, f in enumerate(order, 1): out.append("| %d | %s | %s KB | %d |" % (k, f, round(len(texts[f].encode()) / 1024, 1), texts[f].count("\n") + 1))
if unloaded: out += ["", "Not loaded by `page.html` (candidates to delete): " + ", ".join(unloaded)]
out += ["", "## Functions changed by more than one script", "", "Read each row left to right: the first entry is the original, the others replace or wrap it, in load order. The last one is what actually runs.", "", "| Function | Scripts, in load order |", "|---|---|"]
for name, v in sorted(multi.items(), key=lambda kv: (-len({x[0] for x in kv[1]}), kv[0])):
    v = sorted(v, key=lambda x: order.index(x[0]))
    out.append("| `%s` | %s |" % (name, " → ".join("%s (%s, line %d)" % (short(f), what, ln) for f, what, ln in v)))
if not multi: out.append("| none found | |")

f1 = "01-Other.js"
if f1 in texts:
    t = texts[f1]; lines = t.split("\n"); tops = sorted({(info[f1]["line"](pos), name) for pos, kind, name, d, p in info[f1]["ev"] if kind == "decl" and d == 0 and p == 0})
    long_lines = sum(1 for l in lines if len(l) > 1500)
    out += ["", "## 01-Other.js outline", "", "%d lines, %s KB, %d lines longer than 1,500 characters (hard to read on GitHub). Top-level functions and variables, in file order:" % (len(lines), round(len(t.encode()) / 1024), long_lines), "", "| Line | Name | Lines until next |", "|---|---|---|"]
    for k, (ln, name) in enumerate(tops):
        nxt = tops[k + 1][0] if k + 1 < len(tops) else len(lines) + 1
        out.append("| %d | `%s` | %d |" % (ln, name, nxt - ln))

cnt = lambda name: len(re.findall(r"(?<![\w$])" + re.escape(name) + r"(?![\w$])", allsrc))
dead = sorted(n for n in declared if cnt(n) == 1)
out += ["", "## Possibly unused", "", "Top-level names that appear exactly once in all scripts and `page.html`, which is the declaration itself. Check each before deleting; a name used only through a string such as `window['name']` would be missed here.", ""]
out += ["- `%s` (%s)" % (n, ", ".join(sorted({short(f) + " line " + str(ln) for f, k, ln in touch[n]}))) for n in dead] or ["- none found"]

d = root / "docs"; d.mkdir(exist_ok=True); (d / "PATCH_MAP.md").write_bytes(("\n".join(out) + "\n").encode("utf-8"))
print("Wrote docs/PATCH_MAP.md:", len(order), "scripts,", len(multi), "functions changed by 2+ scripts,", len(dead), "possibly unused,", len(unloaded), "not loaded")
