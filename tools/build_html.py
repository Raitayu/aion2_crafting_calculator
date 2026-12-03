"""Assemble calculator.html from src/page.html + src/scripts/*.js.
Run from anywhere:  python tools/build_html.py"""
import re, sys, pathlib

def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")
def wr(p, s): pathlib.Path(p).write_bytes(s.encode("utf-8"))

root = pathlib.Path(__file__).resolve().parent.parent
page = rd(root / "src" / "page.html")

def fill(m):
    f = root / "src" / "scripts" / m.group(1)
    if not f.exists():
        sys.exit(f"Missing script file: {f}")
    return "<script>" + rd(f) + "</script>"

html = re.sub(r"<script>@@([A-Za-z0-9_\-.]+)@@</script>", fill, page)
wr(root / "calculator.html", html)
print(f"Built calculator.html ({len(html):,} characters)")
