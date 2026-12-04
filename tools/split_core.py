"""ONE-TIME: split src/scripts/01-Other.js into readable parts. Run from the repo root.
  python tools/split_core.py           -> checks everything, writes nothing
  python tools/split_core.py --apply   -> does it
Behavior does not change: the parts joined together are byte-for-byte the old file, and the tool
proves that calculator.html would come out identical before it writes anything."""
import re, sys, hashlib, pathlib

root = pathlib.Path.cwd(); apply = "--apply" in sys.argv
S = root / "src" / "scripts"; page_f = root / "src" / "page.html"; src_f = S / "01-Other.js"
if not src_f.exists() or not page_f.exists(): sys.exit("01-Other.js or src/page.html not found. Run this from the repo root (already split? then nothing to do).")
bh = root / "tools" / "build_html.py"
if not bh.exists() or "MULTI_FILE_BLOCKS" not in bh.read_bytes().decode("utf-8"):
    sys.exit("tools/build_html.py is the old version. Unzip the kit into the repo folder first.")
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")

PARTS = [("01a-data-constants.js", None), ("01b-planner-core.js", "cookingNames"), ("01c-materials-owned-cooking.js", "allMaterials"),
         ("01d-soulbind-engine.js", "soulPools"), ("01e-character-lookup.js", "CHAR_SLOTS"), ("01f-damage-model.js", "DMG_DEFAULT"),
         ("01g-damage-ui-character.js", "dmgHtml"), ("01h-soulbind-ui.js", "renderSoulComparison"), ("01i-price-refresh.js", "renderRefresh"),
         ("01j-app-shell.js", "verParts")]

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

text = rd(src_f); page = rd(page_f)
pieces = [l + "\n" for l in text.split("\n")[:-1]] + [text.split("\n")[-1]]
starts = [0]
for p in pieces: starts.append(starts[-1] + len(p))
import bisect
decl, _, _, _ = scan(text); first = {}
for pos, name in decl: first.setdefault(name, pos)

cuts = [0]
for fname, anchor in PARTS[1:]:
    if anchor not in first: sys.exit("Could not find the top-level name '%s' in 01-Other.js. Nothing changed. Send me this message." % anchor)
    pos = first[anchor]; ln = bisect.bisect_right(starts, pos) - 1
    prefix = text[starts[ln]:pos]
    if not re.fullmatch(r"[ \t]*(?:async[ \t]+)?(?:function[ \t]*\*?[ \t]+|(?:const|let|var)[ \t]+)", prefix):
        sys.exit("'%s' does not start its own line (line %d begins with: %r). Nothing changed. Send me this message." % (anchor, ln + 1, text[starts[ln]:starts[ln] + 80]))
    if ln <= cuts[-1]: sys.exit("'%s' is not after the previous part. Nothing changed. Send me this message." % anchor)
    cuts.append(ln)
cuts.append(len(pieces))
parts = ["".join(pieces[cuts[k]:cuts[k + 1]]) for k in range(len(PARTS))]

if "".join(parts) != text: sys.exit("Parts do not rebuild the original. Nothing changed. Send me this message.")
for (fname, _), body in zip(PARTS, parts):
    _, d, p, t = scan(body)
    if d or p or t: sys.exit("%s would end in the middle of a statement (open braces %d, parentheses %d). Nothing changed. Send me this message." % (fname, d, p))

OLD = re.compile(r"<script>@@([A-Za-z0-9_\-.]+)@@</script>")
BLOCK = re.compile(r"<script>((?:\s*@@[A-Za-z0-9_\-.]+@@)+\s*)</script>"); TOKEN = re.compile(r"@@([A-Za-z0-9_\-.]+)@@")
tag = "<script>@@01-Other.js@@</script>"
if page.count(tag) != 1: sys.exit("Expected exactly one '%s' in page.html. Nothing changed." % tag)
newpage = page.replace(tag, "<script>" + "\r\n".join("@@%s@@" % f for f, _ in PARTS) + "</script>")
body_of = dict((f, b) for (f, _), b in zip(PARTS, parts))
def rf(name): return body_of[name] if name in body_of else rd(S / name)
before = OLD.sub(lambda m: "<script>" + rd(S / m.group(1)) + "</script>", page)
after = BLOCK.sub(lambda m: "<script>" + "".join(rf(n) for n in TOKEN.findall(m.group(1))) + "</script>", newpage)
if before != after: sys.exit("The built page would change. Nothing changed. Send me this message.")
h = hashlib.sha256(before.encode()).hexdigest()[:12]
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ": calculator.html would be identical (sha %s)" % h)
for (fname, _), body in zip(PARTS, parts): print("  %-34s %6.1f KB  %4d lines" % (fname, len(body.encode()) / 1024, body.count("\n") + 1))
if apply:
    for (fname, _), body in zip(PARTS, parts): (S / fname).write_bytes(body.encode("utf-8"))
    page_f.write_bytes(newpage.encode("utf-8")); src_f.unlink()
    print("Done. Now run build_html.bat; calculator.html should show no changes in git.")
