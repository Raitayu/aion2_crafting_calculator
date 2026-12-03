"""ONE-TIME: split calculator.html into src/page.html + src/scripts/*.js.
Run from the repo root:  python tools/split_html.py
Refuses to write anything unless re-assembling gives back the exact same file."""
import re, sys, pathlib

def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")
def wr(p, s): pathlib.Path(p).write_bytes(s.encode("utf-8"))

root = pathlib.Path.cwd()
if (root / "src").exists():
    sys.exit("src/ already exists - the split was already done. Delete src/ first to redo it.")
src = rd(root / "calculator.html")

parts, scripts, last = [], {}, 0
for i, m in enumerate(re.finditer(r"<script>(.*?)</script>", src, re.S)):
    body = m.group(1)
    lab = re.search(r"/\*\s*([A-Za-z0-9_\-]+)", body)
    label = re.sub(r"[^A-Za-z0-9_\-]", "", lab.group(1))[:40] if lab else "script"
    name = f"{i:02d}-{label}.js"
    scripts[name] = body
    parts += [src[last:m.start()], f"<script>@@{name}@@</script>"]
    last = m.end()
parts.append(src[last:])
page = "".join(parts)

rebuilt = re.sub(r"<script>@@([A-Za-z0-9_\-.]+)@@</script>",
                 lambda m: "<script>" + scripts[m.group(1)] + "</script>", page)
if rebuilt != src:
    sys.exit("Round-trip mismatch - nothing written. Send me this message.")

(root / "src" / "scripts").mkdir(parents=True)
wr(root / "src" / "page.html", page)
for name, body in scripts.items():
    wr(root / "src" / "scripts" / name, body)
print(f"Split OK: {len(scripts)} script blocks written to src/scripts/, page in src/page.html")
