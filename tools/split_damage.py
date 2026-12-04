"""Splits 01f-damage-model.js into three files: defaults, skill data, model logic. Run from the repo root.
  python tools/split_damage.py           -> checks everything, writes nothing
  python tools/split_damage.py --apply   -> does it
Behavior does not change: the parts joined are byte-for-byte the old file, and the tool proves that
calculator.html would come out identical before it writes anything."""
import re, sys, hashlib, bisect, pathlib

root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
S = root / "src" / "scripts"; page_f = root / "src" / "page.html"; SRC = "01f-damage-model.js"
PARTS = [("01f-damage-defaults.js", None), ("01f-skill-data.js", "DMG_SKILL_LIST"), ("01f-damage-model.js", "DMG_PASSIVES")]
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
if not (S / SRC).exists() or not page_f.exists(): sys.exit("%s or src/page.html not found. Run this from the repo root." % SRC)
if (S / "01f-skill-data.js").exists(): sys.exit("Already split.")

WORD = re.compile(r"[A-Za-z_$][\w$]*"); REGEX_AFTER = {"return", "typeof", "case", "in", "of", "delete", "void", "throw", "new", "else", "do", "instanceof"}
def scan(text):
    n = len(text); i = 0; depth = 0; paren = 0; tpl = []; last = ""; lastword = ""; decl = []; pend = None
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
        if c == "`": i = tpl_body(i + 1); last = "val"; pend = None; continue
        if c == "/":
            if last == "" or last in "(,=:[!&|?{};+-*%<>~^" or (last == "w" and lastword in REGEX_AFTER):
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
                if depth == 0 and paren == 0: decl.append((i, w))
                pend = None
            elif w == "function": pend = "fn"
            elif w in ("const", "let", "var"): pend = "var"
            else: pend = None
            i = m.end(); last = "w"; lastword = w; continue
        if c == "{": depth += 1
        elif c == "}":
            depth -= 1
            if tpl and tpl[-1] == depth: tpl.pop(); i = tpl_body(i + 1); last = "val"; continue
        elif c == "(": paren += 1
        elif c == ")": paren -= 1
        i += 1; last = c; pend = None
    return decl, depth, paren, len(tpl)

text = rd(S / SRC); page = rd(page_f)
lines = text.split("\n"); pieces = [l + "\n" for l in lines[:-1]] + [lines[-1]]
starts = [0]
for p in pieces: starts.append(starts[-1] + len(p))
decl, _, _, _ = scan(text); first = {}
for pos, name in decl: first.setdefault(name, pos)

cuts = [0]
for fname, anchor in PARTS[1:]:
    if anchor not in first: sys.exit("Could not find the top-level name '%s' in %s. Nothing changed. Send me this message." % (anchor, SRC))
    pos = first[anchor]; ln = bisect.bisect_right(starts, pos) - 1
    if not re.fullmatch(r"[ \t]*(?:async[ \t]+)?(?:function[ \t]*\*?[ \t]+|(?:const|let|var)[ \t]+)", text[starts[ln]:pos]):
        sys.exit("'%s' does not start its own line (line %d). Nothing changed. Send me this message." % (anchor, ln + 1))
    while ln - 1 > cuts[-1] and pieces[ln - 1].lstrip().startswith("//"): ln -= 1
    if ln <= cuts[-1]: sys.exit("'%s' is not after the previous part. Nothing changed. Send me this message." % anchor)
    cuts.append(ln)
cuts.append(len(pieces))
parts = ["".join(pieces[cuts[k]:cuts[k + 1]]) for k in range(len(PARTS))]
if "".join(parts) != text: sys.exit("Parts do not rebuild the original. Nothing changed. Send me this message.")
for (fname, _), body in zip(PARTS, parts):
    _, d, p, t = scan(body)
    if d or p or t: sys.exit("%s would end in the middle of a statement. Nothing changed. Send me this message." % fname)

BLOCK = re.compile(r"<script>((?:\s*@@[A-Za-z0-9_\-.]+@@)+\s*)</script>"); TOKEN = re.compile(r"@@([A-Za-z0-9_\-.]+)@@")
tok = "@@%s@@" % SRC
if page.count(tok) != 1: sys.exit("Expected exactly one %s in page.html. Nothing changed." % tok)
newpage = page.replace(tok, "\r\n".join("@@%s@@" % f for f, _ in PARTS))
body_of = dict((f, b) for (f, _), b in zip(PARTS, parts))
def build(pg, over):
    return BLOCK.sub(lambda m: "<script>" + "".join(over[n] if n in over else rd(S / n) for n in TOKEN.findall(m.group(1))) + "</script>", pg)
before = build(page, {}); after = build(newpage, body_of)
if before != after: sys.exit("The built page would change. Nothing changed. Send me this message.")
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": calculator.html would be identical (sha %s)" % hashlib.sha256(before.encode()).hexdigest()[:12])
for (fname, _), body in zip(PARTS, parts): print("  %-26s %6.1f KB  %4d lines" % (fname, len(body.encode()) / 1024, body.count("\n") + 1))
if apply:
    for (fname, _), body in zip(PARTS, parts): (S / fname).write_bytes(body.encode("utf-8"))
    page_f.write_bytes(newpage.encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, then Self-test. calculator.html should show no changes in git.")
