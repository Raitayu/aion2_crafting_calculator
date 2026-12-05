"""Moves the two big data tables out of 23-owned-import.js into 23a-owned-data.js. Run from the repo root.
  python tools/split_literals.py           -> checks everything, writes nothing
  python tools/split_literals.py --apply   -> does it
In 23 the tables are replaced by copies of the new constants, so the code behaves exactly as before."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"; apply = "--apply" in sys.argv
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
SRC, OUT = "23-owned-import.js", "23a-owned-data.js"
NAMES = [("OWNED_ID_NAMES", "{", "Object.assign({}, %s)"), ("OWNED_MARKET_ITEMS", "[", "%s.slice()")]
LIM = 3000
if (S / OUT).exists(): sys.exit("Already done.")
if not (S / SRC).exists() or not PAGE.exists(): sys.exit("%s or src/page.html not found. Run this from the repo root." % SRC)
t = rd(S / SRC); n = len(t); i = 0; stack = []; spans = []
while i < n:
    c = t[i]
    if c in "'\"`":
        q = c; i += 1
        while i < n and t[i] != q:
            if t[i] == "\\": i += 1
            i += 1
    elif c == "/" and t[i + 1:i + 2] == "/":
        j = t.find("\n", i); i = n if j < 0 else j; continue
    elif c == "/" and t[i + 1:i + 2] == "*":
        j = t.find("*/", i + 2); i = n if j < 0 else j + 2; continue
    elif c in "{[": stack.append(i)
    elif c in "}]" and stack:
        s = stack.pop()
        if i - s + 1 >= LIM: spans.append((s, i))
    i += 1
def bare(a, b):
    out = []; k = a
    while k <= b:
        ch = t[k]
        if ch in "'\"`":
            q = ch; k += 1
            while k <= b and t[k] != q:
                if t[k] == "\\": k += 1
                k += 1
            out.append('""')
        else: out.append(ch)
        k += 1
    return "".join(out)
data = [(a, b) for a, b in spans if not re.search(r"function|=>|;|\breturn\b|\b(if|for|while|switch)\s*\(", bare(a, b))]
data = sorted((a, b) for a, b in data if not any(a > x and b < y for x, y in data))
if len(data) != len(NAMES): sys.exit("Expected %d big data tables in %s, found %d. Nothing changed. Send me this message." % (len(NAMES), SRC, len(data)))
others = [p.name for p in S.glob("*.js") if p.name != SRC and any(re.search(r"(?<![\w$])%s(?![\w$])" % nm, rd(p)) for nm, _, _ in NAMES)]
if others: sys.exit("A name I want to use is already used in %s. Nothing changed. Send me this message." % ", ".join(others))
nl = "\r\n" if "\r\n" in t else "\n"
for (a, b), (nm, op, _) in zip(data, NAMES):
    if t[a] != op: sys.exit("A table does not start with '%s'. Nothing changed. Send me this message." % op)
    if not re.search(r"(?:=\s*|\()$", t[max(0, a - 12):a]): sys.exit("Unexpected code in front of a table. Nothing changed. Send me this message.")
new = t; parts = []
for (a, b), (nm, op, repl) in reversed(list(zip(data, NAMES))):
    parts.append((nm, t[a:b + 1])); new = new[:a] + (repl % nm) + new[b + 1:]
parts.reverse()
body = "/* Item tables for the owned-items import. Data only; the code that uses them is in %s. */%s" % (SRC, nl) + nl.join("const %s = %s;" % (nm, lit) for nm, lit in parts) + nl
page = rd(PAGE); tok = "@@" + SRC + "@@"
if page.count(tok) != 1: sys.exit("Expected exactly one %s in page.html. Nothing changed." % tok)
newpage = page.replace(tok, "@@" + OUT + "@@" + nl + tok, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - %s: %.1f KB of data moved to %s (%.1f KB of code stay)" % (SRC, sum(len(l) for _, l in parts) / 1024, OUT, len(new.encode()) / 1024))
if apply:
    (S / SRC).write_bytes(new.encode("utf-8")); (S / OUT).write_bytes(body.encode("utf-8")); PAGE.write_bytes(newpage.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test and open Owned Materials and the import.")
