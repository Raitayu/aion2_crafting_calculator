"""Compares two script files and says how much of one is a copy of the other. Read-only: it changes nothing.
  python tools/compare_scripts.py src/scripts/20-recipes.js src/scripts/21-gamedata.js
It cuts each file into pieces (one per line, and one per data record where records are written as },{ ) and counts the
pieces and bytes the two files share."""
import re, sys, hashlib, pathlib, collections
if len(sys.argv) != 3: sys.exit("Usage: python tools/compare_scripts.py FILE_A FILE_B")
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8", "replace")
A, B = rd(sys.argv[1]), rd(sys.argv[2])
def pieces(t): return [x for x in re.split(r"\r?\n|(?<=\}),(?=\{)|(?<=\]),(?=\[)", t) if x.strip()]
def shared(x, y):
    cy = collections.Counter(hashlib.sha1(p.encode()).hexdigest() for p in y); n = b = 0
    for p in x:
        h = hashlib.sha1(p.encode()).hexdigest()
        if cy[h] > 0 and len(p) > 40: cy[h] -= 1; n += 1; b += len(p.encode())
    return n, b
pa, pb = pieces(A), pieces(B)
na, ba = shared(pa, pb); nb, bb = shared(pb, pa)
print("File A: %s  %d bytes, %d pieces" % (sys.argv[1], len(A.encode()), len(pa)))
print("File B: %s  %d bytes, %d pieces" % (sys.argv[2], len(B.encode()), len(pb)))
print("Identical files: %s" % ("yes" if A == B else "no"))
print("Pieces of A that also appear in B: %d (%.1f%% of A's bytes, %.1f KB)" % (na, 100 * ba / max(1, len(A.encode())), ba / 1024))
print("Pieces of B that also appear in A: %d (%.1f%% of B's bytes, %.1f KB)" % (nb, 100 * bb / max(1, len(B.encode())), bb / 1024))
NAME = re.compile(r"(?m)^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)")
sa, sb = set(NAME.findall(A)), set(NAME.findall(B))
print("Top-level names in both: %s" % (", ".join(sorted(sa & sb)[:20]) or "none"))
print("Only in A: %s" % (", ".join(sorted(sa - sb)[:20]) or "none")); print("Only in B: %s" % (", ".join(sorted(sb - sa)[:20]) or "none"))
if max(ba / max(1, len(A.encode())), bb / max(1, len(B.encode()))) > 0.5: print("\nMore than half of one file is a copy of the other. Send me this output.")
