"""Removes the background warm-up from the speed scripts. Run from the repo root.
  python tools/remove_warmup.py           -> checks everything, writes nothing
  python tools/remove_warmup.py --apply   -> does it
What changes
  - 01f-damage-model.js: dmgRank itself now waits for "Apply and calculate" (the rule script 25b added on top of it)
  - 25b: its dmgRank wrapper is removed
  - 00 and 05 are deleted; 12 keeps only the saved reroll cache and becomes 12-roll-cache.js
  - 28 draws the saved ranking once after the page has loaded (script 00 used to trigger that redraw)"""
import re, sys, os, shutil, subprocess, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv; S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
N = dict(p00="00-speed-pre.js", p05="05-speed.js", p12="12-speed.js", p25b="25b-build-apply.js", p28="28-apply-stale.js", m="01f-damage-model.js")
if not (S / N["p00"]).exists() and (S / "12-roll-cache.js").exists(): sys.exit("Already done.")
for k, n in N.items():
    if not (S / n).exists(): sys.exit("%s not found. Run this from the repo root (after tidy_names)." % (S / n))
if not PAGE.exists(): sys.exit("src/page.html not found.")
T = {k: rd(S / n) for k, n in N.items()}
def once(s, needle, what):
    if s.count(needle) != 1: sys.exit("Expected exactly one %s (found %d). Nothing changed. Send me this message." % (what, s.count(needle)))
    return s.index(needle)
# ---- nobody else may use the warm-up flags
bad = []
for p in sorted(S.glob("*.js")):
    if p.name in (N["p00"], N["p05"], N["p12"], N["m"]): continue
    t = rd(p)
    if re.search(r"__dmgWarm|__dmgDefer|__speedV8|__speedV9|speedV9", t): bad.append(p.name + " uses the warm-up flags")
    if p.name not in (N["p25b"], N["p28"]) and re.search(r"window\.dmgRank\s*=(?!=)|=\s*(?:window\.)?dmgRank\s*[;,)]", t): bad.append(p.name + " wraps or copies dmgRank")
if bad: sys.exit("Found things this step does not expect. Nothing changed. Send me this list:\n  " + "\n  ".join(bad))
nl = "\r\n" if "\r\n" in T["m"] else "\n"
# ---- 01f
HEAD = "function dmgRank(){if(!window.__dmgWarm&&window.__dmgDefer)return window.__dmgDefer();"; once(T["m"], HEAD, "start of dmgRank in 01f")
newm = T["m"].replace(HEAD, ("function dmgRank(){" + nl + " /* the ranking is calculated only after \"Apply and calculate\"; until then the last ranking is shown */" + nl +
    " if(!window.__v12Apply)return window.__v12LastRank||[];" + nl + " const r=dmgRankCompute();window.__v12LastRank=r;return r;}" + nl + "function dmgRankCompute(){"), 1)
# ---- 25b
a0 = once(T["p25b"], "const oRank12 = window.dmgRank;", "dmgRank wrapper in 25b"); a1 = once(T["p25b"], "function v12Inp(", "v12Inp in 25b")
seg = T["p25b"][a0:a1]
if not a0 < a1 or seg.count("window.dmgRank = function") != 1 or not seg.rstrip().endswith("};"): sys.exit("Unexpected content in 25b. Nothing changed. Send me this message.")
new25b = T["p25b"][:a0] + T["p25b"][a1:]
# ---- 12: keep only the cache
t12 = T["p12"]
MISS = "const miss = ['DMG_ROLL_CACHE', 'CHAR_SLOTS', 'dmgRank', 'renderChar', 'soulPools', 'dmgSheet', 'dmgLines', 'dmgModelBase', 'dmgApplyBase', 'dmgRollout', 'dmgSkillFactor', 'dmgApply', 'dmgModel']"
once(t12, MISS, "requirement list in 12")
b0 = once(t12, "  // ---- 2 and 3.", "warm-up section in 12"); b1 = once(t12, "  window.__speedV9info = () =>", "end of warm-up section in 12"); b1 = t12.index("\n", b1) + 1
if not b0 < b1 or "window.__dmgDefer = function" not in t12[b0:b1]: sys.exit("Unexpected content in 12. Nothing changed. Send me this message.")
new12 = t12[:b0].rstrip("\r\n") + nl + t12[b1:]
new12 = new12.replace(MISS, "const miss = ['DMG_ROLL_CACHE', 'soulPools', 'dmgModelBase', 'dmgApplyBase', 'dmgRollout', 'dmgSkillFactor', 'dmgApply', 'dmgModel']", 1)
# ---- 28: one redraw after load
m28 = re.search(r"(\r?\n)  tryRestore\(\);(\r?\n)(\r?\n)  function ago\(ms\)", T["p28"])
if not m28 or len(re.findall(r"\n  tryRestore\(\);", T["p28"])) != 1: sys.exit("Could not find the tryRestore() call in 28. Nothing changed. Send me this message.")
n28 = m28.group(1)
snip = n28.join(["  tryRestore();",
 "  // first paint: show the saved ranking (and refresh the Upgrades tab when it is open); this replaces the redraw script 00 used to trigger",
 "  if (state.char) {",
 "    const first = () => setTimeout(() => {",
 "      try { if (typeof renderChar === 'function') renderChar(); } catch (e) { console.error(e); }",
 "      try { const pg = document.getElementById('pUpg'); if (pg && !pg.hidden && window.__upg && window.__upg.render) window.__upg.render(); } catch (e) { }",
 "    }, 30);",
 "    if (document.readyState !== 'loading') first(); else document.addEventListener('DOMContentLoaded', first, { once: true });",
 "  }", ""])
new28 = T["p28"][:m28.start()] + n28 + snip + m28.group(3) + "  function ago(ms)" + T["p28"][m28.end():]
# ---- page.html
page = rd(PAGE)
def drop(pg, name):
    tok = "@@" + name + "@@"
    if pg.count(tok) != 1: sys.exit("Expected exactly one %s in page.html. Nothing changed." % tok)
    r1 = re.compile(r"<script>\s*" + re.escape(tok) + r"\s*</script>[ \t]*(?:\r?\n)?")
    if r1.search(pg): return r1.sub("", pg, count=1)
    return re.sub(r"[ \t]*" + re.escape(tok) + r"[ \t]*(?:\r?\n)?", "", pg, count=1)
newpage = drop(drop(page, N["p00"]), N["p05"])
if newpage.count("@@" + N["p12"] + "@@") != 1: sys.exit("Expected exactly one %s token. Nothing changed." % N["p12"])
newpage = newpage.replace("@@" + N["p12"] + "@@", "@@12-roll-cache.js@@", 1)
if (S / "12-roll-cache.js").exists(): sys.exit("12-roll-cache.js already exists. Nothing changed.")
# ---- mentions elsewhere (reported, 12 renamed in text files)
SKIP = {".git", "node_modules", "__pycache__"}; EXT = {".py", ".bat", ".cmd", ".sh", ".md", ".txt", ".yml", ".yaml", ".json", ".toml"}
rename_refs, gone_refs = [], []
for p in root.rglob("*"):
    if not p.is_file() or any(x in SKIP for x in p.parts) or p.suffix.lower() not in EXT or p.resolve() == pathlib.Path(__file__).resolve(): continue
    try: t = rd(p)
    except Exception: continue
    if N["p12"] in t: rename_refs.append(p)
    if N["p00"] in t or N["p05"] in t: gone_refs.append(p)
print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01f dmgRank: waits for Apply (rule moved from 25b); old calculation is now dmgRankCompute")
print("  - 25b: dmgRank wrapper removed;  28: one redraw after load")
print("  - deleted: %s, %s;  %s -> 12-roll-cache.js (saved reroll cache only)" % (N["p00"], N["p05"], N["p12"]))
for p in gone_refs: print("  note: %s still mentions a deleted script (left as is; make_architecture.py rewrites docs/ARCHITECTURE.md)" % p.relative_to(root))
if apply:
    (S / N["m"]).write_bytes(newm.encode("utf-8")); (S / N["p25b"]).write_bytes(new25b.encode("utf-8")); (S / N["p28"]).write_bytes(new28.encode("utf-8")); (S / N["p12"]).write_bytes(new12.encode("utf-8"))
    git = shutil.which("git") if (root / ".git").exists() else None
    for n in (N["p00"], N["p05"]): (S / n).unlink()
    ok = False
    if git:
        try: ok = subprocess.run([git, "mv", str(S / N["p12"]), str(S / "12-roll-cache.js")], cwd=root, capture_output=True, text=True).returncode == 0
        except OSError: ok = False
    if not ok: os.rename(S / N["p12"], S / "12-roll-cache.js")
    PAGE.write_bytes(newpage.encode("utf-8"))
    for p in rename_refs:
        p.write_bytes(rd(p).replace(N["p12"], "12-roll-cache.js").encode("utf-8"))
    print("Done. Run build_html.bat, python tools/check_html.py, bump the version, then Self-test.")
