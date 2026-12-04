"""Lists code that looks unused. Read-only: it changes nothing. Run from the repo root:
  python tools/find_unused.py
1. Top-level functions and constants that are defined but never mentioned anywhere else (scripts, page.html).
2. window.something flags that are set but never read.
The search is by name, so a name used only inside a string counts as used (safe side). Check each hit before deleting."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"
if not S.is_dir(): sys.exit("src/scripts not found. Run this from the repo root.")
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8", "replace")
texts = {p.name: rd(p) for p in sorted(S.glob("*.js"))}
if PAGE.exists(): texts["page.html"] = rd(PAGE)
big = "\n".join(texts.values())
count = lambda n: len(re.findall(r"(?<![\w$])" + re.escape(n) + r"(?![\w$])", big))
DECL = re.compile(r"(?m)^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)")
rows = []
for n, t in texts.items():
    if n == "page.html": continue
    for m in DECL.finditer(t):
        name = m.group(1) or m.group(2)
        if count(name) == 1: rows.append((n, t.count("\n", 0, m.start()) + 1, name, "function" if m.group(1) else "constant"))
print("== Defined but never mentioned again (%d) ==" % len(rows))
for n, ln, name, kind in rows: print("  %s:%d  %s %s" % (n, ln, kind, name))
flags = []
for n, t in texts.items():
    for m in re.finditer(r"window\.([A-Za-z_$][\w$]*)\s*=(?!=)", t):
        name = m.group(1)
        if count(name) == 1: flags.append((n, t.count("\n", 0, m.start()) + 1, name))
print("\n== window.* values that are set but never read (%d) ==" % len(flags))
for n, ln, name in sorted(set(flags)): print("  %s:%d  window.%s" % (n, ln, name))
