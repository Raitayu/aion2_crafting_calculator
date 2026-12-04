"""Searches all scripts for a pattern and prints short snippets, so you can paste the result into the chat.
Read-only: it changes nothing.
  python tools/find_in_scripts.py "showTab"            (snippets of about 160 characters on each side)
  python tools/find_in_scripts.py "showTab" 300        (wider snippets)
The pattern is a regular expression. At most 80 matches are printed."""
import re, sys, pathlib
if len(sys.argv) < 2: sys.exit('Usage: python tools/find_in_scripts.py "pattern" [characters of context]')
S = pathlib.Path.cwd() / "src" / "scripts"
if not S.is_dir(): sys.exit("src/scripts not found. Run this from the repo root.")
rx = re.compile(sys.argv[1]); ctx = int(sys.argv[2]) if len(sys.argv) > 2 else 160; shown = total = 0
for p in sorted(S.glob("*.js")):
    t = p.read_bytes().decode("utf-8", "replace")
    for m in rx.finditer(t):
        total += 1
        if shown >= 80: continue
        a, b = max(0, m.start() - ctx), min(len(t), m.end() + ctx)
        line = t.count("\n", 0, m.start()) + 1
        print("%s:%d: ...%s..." % (p.name, line, re.sub(r"\s+", " ", t[a:b])))
        shown += 1
print("\n%d matches, %d printed" % (total, shown))
