"""Set APP_VERSION in src/.  Usage:  python tools/bump_version.py 15.9
(or run without an argument and type the version when asked)."""
import re, sys, pathlib

def rd(p): return pathlib.Path(p).read_bytes().decode("utf-8")
def wr(p, s): pathlib.Path(p).write_bytes(s.encode("utf-8"))

root = pathlib.Path(__file__).resolve().parent.parent
ver = (sys.argv[1] if len(sys.argv) > 1 else input("New version (e.g. 15.9): ")).strip().lstrip("vV")
if not re.fullmatch(r"\d+(\.\d+)+", ver):
    sys.exit(f"'{ver}' is not a valid version. Use numbers separated by dots, like 15.9")

pat = re.compile(r"""(APP_VERSION\s*[=:]\s*)(['"])([^'"]*)\2""")
files = [f for f in sorted((root / "src").rglob("*")) if f.is_file() and f.suffix in (".js", ".html")]
hits = [(f, rd(f)) for f in files]
hits = [(f, t) for f, t in hits if pat.search(t)]
total = sum(len(pat.findall(t)) for _, t in hits)

if total != 1:
    print(f"Expected exactly one APP_VERSION assignment, found {total}.")
    for f in files:
        for i, line in enumerate(rd(f).splitlines(), 1):
            if "APP_VERSION" in line:
                print(f"  {f.relative_to(root)}:{i}: {line.strip()[:120]}")
    sys.exit(1)

f, text = hits[0]
old = pat.search(text).group(3)
if old == ver:
    sys.exit(f"Already at {ver}; nothing changed.")
wr(f, pat.sub(lambda m: f"{m.group(1)}{m.group(2)}{ver}{m.group(2)}", text))
print(f"APP_VERSION: {old} -> {ver}  ({f.relative_to(root)})")
