"""Stage 2 of the damage-model fold. Run from the repo root.
  python tools/fold_damage_stage2.py           -> checks everything, writes nothing
  python tools/fold_damage_stage2.py --apply   -> does it
Moves into 01f-damage-model.js: the sheet clean-up from script 05 and the passive-value layer from script 13.
Merges script 27 (flat Critical Attack) into the model function in script 25, then deletes script 27.
Behavior stays the same."""
import re, sys, pathlib
root = pathlib.Path.cwd(); apply = "--apply" in sys.argv; S = root / "src" / "scripts"; PAGE = root / "src" / "page.html"
rd = lambda p: pathlib.Path(p).read_bytes().decode("utf-8")
def find(prefix):
    h = sorted(p for p in S.glob(prefix + "*.js"))
    if len(h) != 1: sys.exit("Expected exactly one script starting with %s, found %d. Nothing changed." % (prefix, len(h)))
    return h[0]
F = {"model": S / "01f-damage-model.js", "p05": find("05-"), "p13": find("13-"), "p25": find("25-")}
f27 = S / "27-crit-attack-flat-v1.js"
for k, p in list(F.items()) + [("page", PAGE)]:
    if not p.exists(): sys.exit("%s not found. Run this from the repo root." % p)
T = {k: rd(p) for k, p in F.items()}
if "dmgPassiveNames" in T["model"]: sys.exit("Already done.")
if not f27.exists(): sys.exit("%s not found. Run this from the repo root." % f27)
def once(s, needle, what):
    if s.count(needle) != 1: sys.exit("Expected exactly one %s (found %d). Nothing changed. Send me this message." % (what, s.count(needle)))
    return s.index(needle)

# ---- safety scan of every other script
NAMES = r"(?:dmgSheet|dmgModel|dmgApply|dmgIsSkill|dmgModelBase|dmgApplyBase|dmgSkillFactor)"
checks = [(re.compile(r"window\." + NAMES + r"\s*=(?!=)"), "assigns a model function"), (re.compile(r"=\s*(?:window\.)?" + NAMES + r"\s*[;,)]"), "keeps a copy of a model function")]
bad = []
for p in sorted(S.glob("*.js")):
    t = rd(p); n = p.name
    if not (n.startswith(("01", "05-", "12-", "13-", "25-", "27-"))):
        for rx, why in checks:
            if rx.search(t): bad.append("%s %s" % (n, why))
    if not n.startswith("01") and re.search(r"DMG_SKILL_LIST\s*\.\s*(?:push|splice|unshift)|DMG_SKILL_LIST\s*=(?!=)", t): bad.append("%s changes DMG_SKILL_LIST" % n)
    if not n.startswith("05-") and re.search(r"\bsk\._[abc]\b", t): bad.append("%s uses sk._a/_b/_c" % n)
    if not n.startswith("27-") and "critAttackFlatV1" in t: bad.append("%s mentions critAttackFlatV1" % n)
if bad: sys.exit("Found things this step does not expect. Nothing changed. Send me this list:\n  " + "\n  ".join(bad))

nl = "\r\n" if "\r\n" in T["model"] else "\n"
# ---- 01f: sheet, model, apply, isSkill
m = T["model"]
a1 = "for(const sk of DMG_SKILL_LIST)s[sk.k+'_l0']=s[sk.k+'_lv'];return s;}"
a2 = "function dmgModel(s){return dmgModelBase(s)*dmgSkillFactor(s);}"
a3 = "function dmgApply(s,name,v){const ps="
a4 = "function dmgIsSkill(n){return !!(dmgSkillByName(n)||DMG_PASSIVE_BY[String(n).replace(/ rank$/,'')]);}"
for a, w in ((a1, "end of dmgSheet"), (a2, "dmgModel"), (a3, "start of dmgApply"), (a4, "dmgIsSkill")): once(m, a, w + " in 01f")
n1 = ("for(const sk of DMG_SKILL_LIST)s[sk.k+'_l0']=s[sk.k+'_lv'];" + nl +
 " /* only the loaded class's skills belong on the sheet */" + nl +
 " const cls=state&&state.char&&state.char.profile&&state.char.profile.className;" + nl +
 " if(cls&&DMG_SKILL_LIST.some(sk=>sk.cls===cls)){for(const sk of DMG_SKILL_LIST)if(sk.cls!==cls){delete s[sk.k+'_lv'];delete s[sk.k+'_sh'];delete s[sk.k+'_l0'];}}" + nl +
 " /* values typed for passives: damage change in % for +1 rank */" + nl +
 " const pv=state.ui&&state.ui.dmg&&state.ui.dmg.pv;" + nl +
 " if(pv){const o={};let n=0;for(const k of Object.keys(pv)){const v=+pv[k];if(pv[k]!==''&&pv[k]!==null&&Number.isFinite(v)){o[k]=v;n++;}}if(n)s.pv=o;}" + nl +
 " return s;}")
n2 = "function dmgModel(s){const m=dmgModelBase(s)*dmgSkillFactor(s);return s.pvMul?m*s.pvMul:m;}"
n3 = ("function dmgApply(s,name,v){" + nl +
 " /* +1 rank of a passive with a typed value multiplies damage by (1 + value%) */" + nl +
 " const pv=s.pv;if(pv){const n=String(name).replace(/ rank$/,''),p=pv[n];if(p!==undefined&&Number.isFinite(p)){const t={...s};t.pvMul=(s.pvMul||1)*Math.pow(1+p/100,v);return t;}}" + nl +
 " const ps=")
n4 = ("function dmgIsSkill(n){return !!(dmgSkillByName(n)||DMG_PASSIVE_BY[String(n).replace(/ rank$/,'')])||dmgPassiveNames().has(String(n).replace(/ rank$/,''));}" + nl +
 "/* the passives of the loaded character's class (the soulbind lines that read \"Lv. +1\") */" + nl +
 "let dmgPassiveMemo={key:'',at:0,set:new Set()};" + nl +
 "function dmgPassiveNames(){const cls=state.char&&state.char.profile&&state.char.profile.className,now=Date.now();" + nl +
 " if(dmgPassiveMemo.key===cls&&now-dmgPassiveMemo.at<3000)return dmgPassiveMemo.set;" + nl +
 " const set=new Set();" + nl +
 " try{const pools=soulPools(),classes=['Gladiator'].concat(typeof SOUL_CLASSES!=='undefined'?Object.keys(SOUL_CLASSES):[]),c=classes.includes(cls)?cls:'Gladiator';" + nl +
 "  for(const [sn,slot] of CHAR_SLOTS){if(!slot||!pools[slot]||soulSkillKind(slot)!=='Passives')continue;for(const e of soulPoolFor(pools[slot],slot,c))if(soulIsSkill(e[2]))set.add(e[0]);}}catch(e){console.error(e);}" + nl +
 " dmgPassiveMemo={key:cls,at:now,set};return set;}")
newm = m.replace(a1, n1, 1).replace(a2, n2, 1).replace(a3, n3, 1).replace(a4, n4, 1)

# ---- 05: remove the sheet wrapper and the key loop
p05 = T["p05"]
l0 = once(p05, "for(const sk of DMG_SKILL_LIST){sk._a=sk.k+'_lv';sk._b=sk.k+'_sh';sk._c=sk.k+'_l0';}", "key loop in 05")
w0 = once(p05, "const oS=window.dmgSheet;", "dmgSheet wrapper in 05"); w1 = once(p05, "window.dmgRollout=function", "dmgRollout in 05")
if not l0 < w0 < w1 or "window.dmgSheet=function" not in p05[w0:w1] or p05[w0:w1].count("window.") != 2: sys.exit("Unexpected content in 05. Nothing changed. Send me this message.")
lend = l0 + len("for(const sk of DMG_SKILL_LIST){sk._a=sk.k+'_lv';sk._b=sk.k+'_sh';sk._c=sk.k+'_l0';}")
rest = p05[lend:w0]
if rest.strip(): sys.exit("Unexpected content between the key loop and the sheet wrapper in 05. Nothing changed. Send me this message.")
new05 = p05[:l0] + p05[w1:]

# ---- 13: remove memo/passiveNames and wrappers 1-3 (they now live in 01f)
p13 = T["p13"]
q0 = once(p13, "  let memo = { key: '', at: 0, set: new Set() };", "memo line in 13"); q1 = once(p13, "  // 4. editable rows in", "section 4 marker in 13")
if not q0 < q1: sys.exit("Unexpected order in 13. Nothing changed. Send me this message.")
seg = p13[q0:q1]
for need in ("function passiveNames()", "window.dmgSheet = function", "window.dmgApply = function", "window.dmgModel = function", "window.dmgIsSkill = function"):
    if seg.count(need) != 1: sys.exit("Unexpected content in 13 (%s). Nothing changed. Send me this message." % need)
new13 = p13[:q0] + "  const passiveNames = () => dmgPassiveNames();" + nl + nl + p13[q1:]

# ---- 25 + 27: one model function
p25 = T["p25"]
r0 = once(p25, "  const oBase = window.dmgModelBase;", "oBase line in 25"); r1 = once(p25, "  window.dmgSkillFactor = function (s) {", "dmgSkillFactor in 25")
if not r0 < r1 or p25[r0:r1].count("window.dmgModelBase = function") != 1: sys.exit("Unexpected content in 25. Nothing changed. Send me this message.")
t27 = rd(f27)
if "r + (g + (1 - g) * c) * ca" not in t27: sys.exit("Script 27 is not the version I read. Nothing changed. Send me this message.")
blk = [
"  const oBase = window.dmgModelBase;",
"  // Critical Attack is flat damage: it is left out of the buffed model and added at the end,",
"  // weighted by the crit chance (always 1 for the Guaranteed Crit share of your damage).",
"  window.dmgModelBase = function (s) {",
"    const b = buffed(Object.assign({}, s, { critAtk: 0 }));",
"    let f = 1;",
"    if (s.side !== 'back') {",
"      const short = Math.max(0, (s.accReq || 0) - accTotal(s)), pc = Math.min(0.8, short / 100 * (s.parry || 0) / 100);",
"      f = 1 - pc * Math.min(100, Math.max(0, s.parryDmg || 0)) / 100;",
"    }",
"    let gf = 1;",
"    if (s.gcG > 0) gf = (1 - s.gcG) + s.gcG * critRatio(b) / s.gcR0;",
"    const g = Math.min(1, Math.max(0, Number(s.gcG) || 0)), ca = Number(s.critAtk) || 0;",
"    return oBase(b) * f * gf + (g + (1 - g) * window.dmgCritChance(s)) * ca;",
"  };", ""]
new25 = p25[:r0] + nl.join(blk) + nl + p25[r1:]

# ---- page.html: drop script 27
page = rd(PAGE); tok = "@@" + f27.name + "@@"
if page.count(tok) != 1: sys.exit("Expected exactly one %s in page.html. Nothing changed." % tok)
newpage = re.sub(r"[ \t]*" + re.escape(tok) + r"[ \t]*(?:\r?\n)?", "", page, count=1)

print(("APPLYING" if apply else "CHECKED (nothing written yet, add --apply)") + ":")
print("  - 01f-damage-model: sheet clean-up (05) and passive values (13) are now part of dmgSheet, dmgModel, dmgApply, dmgIsSkill")
print("  - 05: the dmgSheet wrapper and key loop removed")
print("  - 13: the model wrappers removed, the editable-rows UI stays")
print("  - 25: the model function now includes flat Critical Attack; script 27 removed from page.html and deleted")
if apply:
    F["model"].write_bytes(newm.encode("utf-8")); F["p05"].write_bytes(new05.encode("utf-8")); F["p13"].write_bytes(new13.encode("utf-8")); F["p25"].write_bytes(new25.encode("utf-8"))
    PAGE.write_bytes(newpage.encode("utf-8")); f27.unlink()
    print("Done. Run build_html.bat, python tools/check_html.py, then Self-test. Also run python tools/patch_map.py.")
