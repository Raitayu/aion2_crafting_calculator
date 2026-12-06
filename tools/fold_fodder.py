"""Folds script 19 (fodder prices from server and World Market) into 01d-soulbind-engine.js. Run from the repo root.
  python tools/fold_fodder.py           -> checks everything, writes nothing
  python tools/fold_fodder.py --apply   -> does it
Before: 01d's fodderGroups gave your server's prices and 19 replaced it with a version that also counts the World Market.
After: 01d holds both steps (fodderGroupsServer, fodderWorldStats, fodderGroups) and the two fodder/amplify notes the Upgrades tab shows.
Script 19 and its line in page.html are removed. Run add_fodder_tests.py first and make sure Self-test passes."""
import re, sys, pathlib
root = pathlib.Path.cwd(); S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"; apply = "--apply" in sys.argv
P01, P19 = S / "01d-soulbind-engine.js", S / "19-upgrades.js"
for p in (P01, PAGE): 
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
if not P19.exists(): sys.exit("Already done.")
r01 = P01.read_bytes().decode("utf-8"); nl01 = "\r\n" if "\r\n" in r01 else "\n"; t01 = r01.replace("\r\n", "\n")
t19 = P19.read_bytes().decode("utf-8").replace("\r\n", "\n")
allx = {p.name: p.read_bytes().decode("utf-8").replace("\r\n", "\n") for p in S.glob("*.js")}
def die(msg): sys.exit(msg + " Nothing changed. Send me this message.")
if "function fod(" not in allx.get("34-selftest.js", ""): die("Run add_fodder_tests.py first (the tests are the safety net for this change).")
for nm in ("fodderGroupsServer", "fodderWorldStats"):
    for other, tx in allx.items():
        if re.search(r"(?<![\w$.])%s(?![\w$])" % nm, tx): die("The name %s is already used in %s." % (nm, other))
def swap(t, old, new, what):
    if t.count(old) != 1: die("%s: expected exactly one match, found %d." % (what, t.count(old)))
    return t.replace(old, new, 1)
a = re.search(r"^  const origFG = window\.fodderGroups;\n", t19, re.M); z = re.search(r"^\}\)\(\);\s*$", t19, re.M)
if not a or not z or len(re.findall(r"^\}\)\(\);\s*$", t19, re.M)) != 1 or a.end() > z.start(): die("19: the file is not shaped as expected.")
B = t19[a.end():z.start()]
B = swap(B, "  function worldStats() {", "  function fodderWorldStats() {", "19: worldStats")
B = swap(B, "const w = worldKey(), f = w && state.fodder && state.fodder[w];", "const w = /^113/.test(String(server)) ? 'W63' : /^123/.test(String(server)) ? 'W73' : null, f = w && state.fodder && state.fodder[w];", "19: worldKey")
B = swap(B, "const base = origFG.apply(this, arguments), wg = worldStats();", "const base = fodderGroupsServer(), wg = fodderWorldStats();", "19: base call")
B = swap(B, "  window.fodderGroups = function () {", "  function fodderGroups() {", "19: fodderGroups")
B = swap(B, "    return out;\n  };\n  window.__qlFodderNote", "    return out;\n  }\n  window.__qlFodderNote", "19: end of fodderGroups")
for left in ("origFG", "worldStats", "worldKey"):
    if re.search(r"\b%s\b" % left, B): die("19: %s is still used." % left)
B = "\n".join(l[2:] if l.startswith("  ") else l for l in B.split("\n")).strip("\n") + "\n"
m = re.search(r"^function fodderGroups\(\)\{[^\n]*\n", t01, re.M)
if not m or len(re.findall(r"^function fodderGroups\(\)\{", t01, re.M)) != 1: die("01d: fodderGroups not found exactly once.")
line = m.group(0).replace("function fodderGroups(){", "function fodderGroupsServer(){", 1)
t01 = t01[:m.start()] + line + "/* Server and World Market fodder prices together (script 19 used to do this by replacing fodderGroups). */\n" + B + t01[m.end():]
ph_raw = PAGE.read_bytes().decode("utf-8"); ph_nl = "\r\n" if "\r\n" in ph_raw else "\n"; ph = ph_raw.replace("\r\n", "\n")
ph = swap(ph, "<script>@@19-upgrades.js@@</script>\n", "", "page.html: script 19 line") if ph.count("<script>@@19-upgrades.js@@</script>\n") == 1 else swap(ph, "<script>@@19-upgrades.js@@</script>", "", "page.html: script 19 line")
others = []
for base in (root / "src", root / "tools"):
    for q in base.rglob("*"):
        if q.is_file() and q.suffix in (".js", ".py", ".html", ".bat", ".md") and q.name not in ("19-upgrades.js", "page.html", "fold_fodder.py"):
            try:
                if "19-upgrades" in q.read_text(encoding="utf-8", errors="ignore"): others.append(str(q.relative_to(root)))
            except OSError: pass
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01d-soulbind-engine.js: %+d characters" % (len(t01) - len(r01.replace("\r\n", "\n"))))
print("  - src/page.html: line for 19-upgrades.js removed; src/scripts/19-upgrades.js deleted")
if others: print("  NOTE: these files still mention 19-upgrades, please look: " + ", ".join(others))
if apply:
    P01.write_bytes(t01.replace("\n", nl01).encode("utf-8")); PAGE.write_bytes(ph.replace("\n", ph_nl).encode("utf-8")); P19.unlink()
    print("Done. Run bump_version.bat, start the program, click Self-test (all checks must PASS), then open the Soulbind Odds tab (Reroll cost) and the Upgrades tab.")
