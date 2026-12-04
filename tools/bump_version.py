"""Set APP_VERSION in src/ and the version in the page <title>.
Usage:  python tools/bump_version.py 15.12     (or run without an argument to be asked)
        python tools/bump_version.py --sync     (only copy the current version into the <title>)
Refuses a version that is not higher than the current one. Add --force to allow it."""
import re, sys, pathlib

def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")
def wr(p, s): pathlib.Path(p).write_bytes(s.encode("utf-8"))
def parts(v): return tuple(int(x) for x in v.split("."))

root = pathlib.Path(__file__).resolve().parent.parent
pat = re.compile(r"""((?:\b(?:const|let|var)\s+|\bwindow\.)APP_VERSION\s*=\s*)(['"])([^'"]*)\2""")
tpat = re.compile(r"(<title>[^<]*?)(\d+(?:\.\d+)+)([^<]*</title>)")
files = [f for f in sorted((root / "src").rglob("*")) if f.is_file() and f.suffix in (".js", ".html")]
hits = [(f, rd(f)) for f in files]
hits = [(f, t) for f, t in hits if pat.search(t)]
total = sum(len(pat.findall(t)) for _, t in hits)

if total != 1:
    print(f"Expected exactly one APP_VERSION declaration, found {total}.")
    for f, t in hits:
        for i, line in enumerate(t.splitlines(), 1):
            if pat.search(line):
                print(f"  {f.relative_to(root)}:{i}: {line.strip()[:120]}")
    sys.exit(1)

def set_title(ver):
    page = root / "src" / "page.html"
    if not page.exists():
        print("Warning: src/page.html not found, title not updated."); return
    t = rd(page)
    m = tpat.search(t)
    if not m:
        print("Warning: no version number found inside <title> in src/page.html, title not updated."); return
    if m.group(2) == ver:
        print(f"Title already shows {ver}."); return
    wr(page, tpat.sub(lambda x: x.group(1) + ver + x.group(3), t, count=1))
    print(f"<title>: {m.group(2)} -> {ver}  (src/page.html)")

f, text = hits[0]
old = pat.search(text).group(3)
argv = sys.argv[1:]
print(f"Current version: {old}")
if "--sync" in argv:
    set_title(old); sys.exit(0)
args = [a for a in argv if a != "--force"]
force = "--force" in argv
ver = (args[0] if args else input("New version (higher than " + old + "): ")).strip().lstrip("vV")

if not re.fullmatch(r"\d+(\.\d+)+", ver):
    sys.exit(f"'{ver}' is not a valid version. Use numbers separated by dots, like 15.12")
if re.fullmatch(r"\d+(\.\d+)+", old):
    a, b = parts(ver), parts(old)
    n = max(len(a), len(b))
    a, b = a + (0,) * (n - len(a)), b + (0,) * (n - len(b))
    if a == b:
        sys.exit(f"{ver} is the same as the current version. Nothing changed.")
    if a < b and not force:
        sys.exit(f"{ver} is lower than the current version {old}. Nothing changed. (Add --force to allow it.)")

wr(f, pat.sub(lambda m: f"{m.group(1)}{m.group(2)}{ver}{m.group(2)}", text))
print(f"APP_VERSION: {old} -> {ver}  ({f.relative_to(root)})")
set_title(ver)
