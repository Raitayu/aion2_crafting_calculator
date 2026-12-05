"""Lists the big data literals (objects and arrays longer than 3,000 characters) in a script. Read-only.
  python tools/outline_big.py src/scripts/08-char-json-full.js [minimum size in characters]
If there are none, it lists the longest lines and the longest strings instead."""
import re, sys, pathlib
if len(sys.argv) < 2: sys.exit("Usage: python tools/outline_big.py FILE [minimum size]")
t = pathlib.Path(sys.argv[1]).read_bytes().decode("utf-8", "replace"); lim = int(sys.argv[2]) if len(sys.argv) > 2 else 3000
n = len(t); i = 0; stack = []; spans = []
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
        if i - s + 1 >= lim: spans.append((s, i))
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
def datalike(a, b): return not re.search(r"function|=>|;|\breturn\b|\b(if|for|while|switch)\s*\(", bare(a, b))
spans = [(a, b) for a, b in spans if datalike(a, b)]
spans = sorted((a, b) for a, b in spans if not any(a > x and b < y for x, y in spans))
print("%s: %d characters, %d lines" % (sys.argv[1], n, t.count("\n") + 1))
tot = 0
for a, b in spans:
    pre = re.sub(r"\s+", " ", t[max(0, a - 70):a]).strip(); tot += b - a + 1
    print("  line %-5d %7.1f KB  after: ...%s  starts: %s" % (t.count("\n", 0, a) + 1, (b - a + 1) / 1024, pre[-60:], re.sub(r"\s+", " ", t[a:a + 50])))
print("Big literals: %d, %.1f KB of %.1f KB (%.0f%%)" % (len(spans), tot / 1024, n / 1024, 100 * tot / max(1, n)))
if not spans:
    lines = t.split("\n"); big = sorted(((len(l), k + 1) for k, l in enumerate(lines)), reverse=True)[:8]
    print("No big data literals. Longest lines:")
    for L, k in big: print("  line %-5d %7.1f KB  starts: %s" % (k, L / 1024, re.sub(r"\s+", " ", lines[k - 1].strip()[:110])))
    strs = list(re.finditer(r"'(?:[^'\\\n]|\\.){2000,}'|\"(?:[^\"\\\n]|\\.){2000,}\"|`(?:[^`\\]|\\.){2000,}`", t))
    print("Long strings (over 2,000 characters): %d" % len(strs))
    for m in strs[:10]: print("  line %-5d %7.1f KB  starts: %s" % (t.count("\n", 0, m.start()) + 1, len(m.group(0)) / 1024, re.sub(r"\s+", " ", m.group(0)[:90])))
