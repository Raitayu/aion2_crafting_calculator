"""Makes the reroll simulation in script 05 use the same-kind redistribution rule, like the Soulbind Odds tab.
Run from the repo root:   python tools/fix_rollout.py            (shows what it would do)
                          python tools/fix_rollout.py --apply    (does it)
Safe to run twice."""
import sys, pathlib
apply = "--apply" in sys.argv
f = pathlib.Path.cwd() / "src" / "scripts" / "05-speed-v8.js"
if not f.exists(): sys.exit("src/scripts/05-speed-v8.js not found. Run this from the repo root.")
t = f.read_bytes().decode("utf-8")
if "SOUL_V9.eff" in t: sys.exit("Already done.")
nl = "\r\n" if "\r\n" in t else "\n"
a1 = " const init=lines.map(l=>({name:l.name,v:dmgLineVal(pool,l.name,l.value)}));"
a2 = "   let tot=0;const av=[];for(const p of pool){let on=false;for(let i=0;i<cur.length;i++)if(cur[i].name===p[0]){on=true;break;}if(!on){av.push(p);tot+=+p[1];}}if(!tot)break;"
a3 = "   let x=rnd()*tot,pick=av[av.length-1];for(const p of av){x-=+p[1];if(x<0){pick=p;break;}}"
for a in (a1, a2, a3):
    if t.count(a) != 1: sys.exit("Expected line not found exactly once. Nothing changed. Send me this message.\n" + a[:80])
n1 = a1 + nl + " const wArr=pool.map(p=>+p[1]),catArr=SOUL_V9.catsOf(pool),eArr=new Float64Array(pool.length),used=new Uint8Array(pool.length),idxOf=new Map(pool.map((p,i)=>[p[0],i]));"
n2 = ("   used.fill(0);for(let i=0;i<cur.length;i++){const j=idxOf.get(cur[i].name);if(j!==undefined)used[j]=1;}" + nl +
      "   const tot=SOUL_V9.eff(wArr,catArr,used,eArr);if(!(tot>0))break;")
n3 = "   let x=rnd()*tot,pi=-1,li=-1;for(let i=0;i<wArr.length;i++){if(used[i])continue;li=i;x-=eArr[i];if(x<0){pi=i;break;}}const pick=pool[pi<0?li:pi];"
print("APPLIED:" if apply else "WOULD DO (add --apply to do it):")
print("  - 05: the reroll simulation now redistributes the chance of lines already on the item (same rule as Soulbind Odds)")
if apply: f.write_bytes(t.replace(a1, n1).replace(a2, n2).replace(a3, n3).encode("utf-8"))
