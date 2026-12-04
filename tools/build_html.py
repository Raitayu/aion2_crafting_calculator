"""Assemble calculator.html from src/page.html + src/scripts/*.js.
Run from anywhere:  python tools/build_html.py
A <script> block may hold several files:  <script>@@a.js@@ @@b.js@@</script>
They are joined in order with nothing added between them, so the result is the same as one big file.
# MULTI_FILE_BLOCKS"""
import re, sys, pathlib

def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")
def wr(p, s): pathlib.Path(p).write_bytes(s.encode("utf-8"))

root = pathlib.Path(__file__).resolve().parent.parent
page = rd(root / "src" / "page.html")
BLOCK = re.compile(r"<script>((?:\s*@@[A-Za-z0-9_\-.]+@@)+\s*)</script>")
TOKEN = re.compile(r"@@([A-Za-z0-9_\-.]+)@@")

def fill(m):
    out = []
    for name in TOKEN.findall(m.group(1)):
        f = root / "src" / "scripts" / name
        if not f.exists():
            sys.exit(f"Missing script file: {f}")
        out.append(rd(f))
    return "<script>" + "".join(out) + "</script>"

html = BLOCK.sub(fill, page)
wr(root / "calculator.html", html)
print(f"Built calculator.html ({len(html):,} characters)")
