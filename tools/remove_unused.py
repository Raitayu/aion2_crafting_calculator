"""Removes code that find_unused.py reported and that is confirmed unused. Run from the repo root.
  python tools/remove_unused.py           -> shows what it would remove
  python tools/remove_unused.py --apply   -> removes it
Each name is counted across all scripts and page.html first; anything that is mentioned more than once is skipped."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"; apply = "--apply" in sys.argv
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
TARGETS = [("01e-character-lookup.js", "const", "CHAR_GRADE"), ("01f-damage-model.js", "function", "dmgMid"), ("18-questlog.js", "window", "__qlSrc")]
if not S.is_dir(): sys.exit("src/scripts not found. Run this from the repo root.")
texts = {p.name: rd(p) for p in sorted(S.glob("*.js"))}
big = "\n".join(list(texts.values()) + ([rd(PAGE)] if PAGE.exists() else []))
count = lambda n: len(re.findall(r"(?<![\w$])" + re.escape(n) + r"(?![\w$])", big))
def skip_str(t, i):
    q = t[i]; i += 1
    while i < len(t) and t[i] != q:
        if t[i] == "\\": i += 1
        i += 1
    return i
def stmt_end(t, i, brace_fn=False):
    d = 0
    while i < len(t):
        c = t[i]
        if c in "'\"`": i = skip_str(t, i)
        elif c in "([{": d += 1
        elif c in ")]}":
            d -= 1
            if brace_fn and d == 0 and c == "}": return i + 1
        elif c == ";" and d == 0 and not brace_fn: return i + 1
        i += 1
    return None
new = {}; done = 0
for fname, kind, name in TARGETS:
    if fname not in texts: print("  skip %s: %s not found" % (name, fname)); continue
    if count(name) != 1: print("  skip %s: it is mentioned %d times, not only once" % (name, count(name))); continue
    t = new.get(fname, texts[fname])
    pat = {"const": r"(?m)(?:^|(?<=[;\s]))(?:const|let|var)\s+%s\b", "function": r"(?m)(?:^|(?<=[;\s]))function\s+%s\b", "window": r"(?:^|(?<=[;\s]))window\.%s\s*="}[kind] % re.escape(name)
    m = re.search(pat, t)
    if not m: print("  skip %s: declaration not found in the expected form" % name); continue
    a = m.start(); e = stmt_end(t, a, brace_fn=(kind == "function"))
    if e is None: print("  skip %s: could not find the end of the statement" % name); continue
    if kind == "function" and t[a:e].count("{") == 0: print("  skip %s: not a normal function" % name); continue
    ls = t.rfind("\n", 0, a) + 1; le = t.find("\n", e); le = len(t) if le < 0 else le
    if t[ls:a].strip() == "" and t[e:le].strip() == "": cut = (ls, min(len(t), le + 1))
    else: cut = (a, e)
    print("  remove %s %s from %s (%d characters)" % (kind, name, fname, cut[1] - cut[0]))
    new[fname] = t[:cut[0]] + t[cut[1]:]; done += 1
print(("APPLYING" if apply else "WOULD REMOVE (add --apply)") + ": %d item(s)" % done)
if apply:
    for f, t in new.items(): (S / f).write_bytes(t.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test.")
