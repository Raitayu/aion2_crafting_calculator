"""Moves the item list string (about 113 KB) out of 08-char-json-full.js into 08a-char-items-data.js. Run from the repo root.
  python tools/split_string.py           -> checks everything, writes nothing
  python tools/split_string.py --apply   -> does it
In 08 the string is replaced by the new constant CHAR_ITEMS_RAW, so the code behaves exactly as before."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"; apply = "--apply" in sys.argv
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
SRC, OUT, NAME = "08-char-json-full.js", "08a-char-items-data.js", "CHAR_ITEMS_RAW"
if (S / OUT).exists(): sys.exit("Already done.")
if not (S / SRC).exists() or not PAGE.exists(): sys.exit("%s or src/page.html not found. Run this from the repo root." % SRC)
t = rd(S / SRC)
if t.count("RAW = ") != 1: sys.exit("Expected exactly one 'RAW = ' in %s (found %d). Nothing changed. Send me this message." % (SRC, t.count("RAW = ")))
a = t.index("RAW = ") + len("RAW = "); q = t[a]
if q not in "\"'": sys.exit("RAW is not a plain string. Nothing changed. Send me this message.")
i = a + 1
while i < len(t) and t[i] != q:
    if t[i] == "\\": i += 1
    i += 1
if i >= len(t): sys.exit("The string does not end. Nothing changed. Send me this message.")
e = i + 1; lit = t[a:e]
if len(lit) < 20000: sys.exit("The RAW string is only %d characters. Nothing changed. Send me this message." % len(lit))
if "\n" in lit.replace("\\n", "") : sys.exit("The string spans real line breaks. Nothing changed. Send me this message.")
if not re.match(r"\s*[,;]", t[e:e + 5]): sys.exit("Unexpected code after the string. Nothing changed. Send me this message.")
others = [p.name for p in S.glob("*.js") if p.name != SRC and re.search(r"(?<![\w$])%s(?![\w$])" % NAME, rd(p))]
if others: sys.exit("The name %s is already used in %s. Nothing changed. Send me this message." % (NAME, ", ".join(others)))
nl = "\r\n" if "\r\n" in t else "\n"
new = t[:a] + NAME + t[e:]
body = "/* Item list for the characters.json import: one line per item (id,grade,name). Data only; the code that uses it is in %s. */%sconst %s = %s;%s" % (SRC, nl, NAME, lit, nl)
page = rd(PAGE); tok = "@@" + SRC + "@@"
if page.count(tok) != 1: sys.exit("Expected exactly one %s in page.html. Nothing changed." % tok)
newpage = page.replace(tok, "@@" + OUT + "@@" + nl + tok, 1)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - %s: %.1f KB string moved to %s (%.1f KB of code stay)" % (SRC, len(lit) / 1024, OUT, len(new.encode()) / 1024))
if apply:
    (S / SRC).write_bytes(new.encode("utf-8")); (S / OUT).write_bytes(body.encode("utf-8")); PAGE.write_bytes(newpage.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test and load a characters.json file.")
