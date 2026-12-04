
/*speed-v8*/
(function(){
if(window.__speedV8)return;
if(typeof dmgRollout!=='function'||typeof dmgSkillFactor!=='function'||typeof dmgRank!=='function'||typeof DMG_SKILL_LIST==='undefined'){console.error('Speed patch: damage model functions not found');return;}
window.__speedV8=1;
for(const sk of DMG_SKILL_LIST){sk._a=sk.k+'_lv';sk._b=sk.k+'_sh';sk._c=sk.k+'_l0';}
let actC=null,actK=null;
const act=()=>{const cls=state&&state.char&&state.char.profile&&state.char.profile.className;if(!actC||actK!==cls){actK=cls;const l=DMG_SKILL_LIST.filter(sk=>sk.cls===cls);actC=l.length?l:DMG_SKILL_LIST;}return actC;};
window.dmgSkillFactor=function(s){let f=1;for(const sk of act()){const lv=s[sk._a];if(lv===s[sk._c])continue;const sh=Math.max(0,Math.min(100,s[sk._b]||0))/100;if(!sh)continue;f+=sh*(dmgSkillHit(sk,lv,s.atk)/dmgSkillHit(sk,s[sk._c],s.atk)-1);}return f;};
const oS=window.dmgSheet;
window.dmgSheet=function(){const s=oS.apply(this,arguments);const cls=state&&state.char&&state.char.profile&&state.char.profile.className;
 if(cls&&DMG_SKILL_LIST.some(sk=>sk.cls===cls)){for(const sk of DMG_SKILL_LIST)if(sk.cls!==cls){delete s[sk._a];delete s[sk._b];delete s[sk._c];}}return s;};
window.dmgRollout=function(pool,lines,first,K,runs,s0){
 const d0=dmgModel(s0),W=new Map(pool.map(p=>[p[0],+p[1]]));
 const maxOf=new Map(pool.map(p=>[p[0],dmgMax(p[2])])),isSk=new Map(pool.map(p=>[p[0],dmgIsSkill(p[0])]));
 const init=lines.map(l=>({name:l.name,v:dmgLineVal(pool,l.name,l.value)}));
 const wArr=pool.map(p=>+p[1]),catArr=SOUL_V9.catsOf(pool),eArr=new Float64Array(pool.length),used=new Uint8Array(pool.length),idxOf=new Map(pool.map((p,i)=>[p[0],i]));
 let sumG=0,up=0;
 for(let r=0;r<runs;r++){const rnd=dmgRng(7919*(r+1));
  const cur=init.map(l=>({name:l.name,v:l.v}));let s=s0;
  for(let k=0;k<K;k++){
   let idx;
   if(k===0)idx=first;else{let best=1e9,bw=1e9;idx=0;const dn=dmgModel(s);
    for(let i=0;i<cur.length;i++){const l=cur[i];if(dmgLocked(s,l.name))continue;const without=Number.isFinite(l.v)?dmgApply(s,l.name,-l.v):s,worth=dn/dmgModel(without)-1,w=W.get(l.name)??0;if(worth<best-1e-9||(Math.abs(worth-best)<=1e-9&&w<bw)){best=worth;bw=w;idx=i;}}if(best>=1e9)break;}
   used.fill(0);for(let i=0;i<cur.length;i++){const j=idxOf.get(cur[i].name);if(j!==undefined)used[j]=1;}
   const tot=SOUL_V9.eff(wArr,catArr,used,eArr);if(!(tot>0))break;
   let x=rnd()*tot,pi=-1,li=-1;for(let i=0;i<wArr.length;i++){if(used[i])continue;li=i;x-=eArr[i];if(x<0){pi=i;break;}}const pick=pool[pi<0?li:pi];
   const old=cur[idx];if(Number.isFinite(old.v))s=dmgApply(s,old.name,-old.v);
   const m=isSk.get(pick[0])?1:maxOf.get(pick[0]);cur[idx]={name:pick[0],v:Number.isFinite(m)?m:NaN};if(Number.isFinite(m))s=dmgApply(s,pick[0],m);}
  const g=dmgModel(s)/d0-1;sumG+=g;if(g>1e-9)up++;}
 return{mean:sumG/runs,pUp:up/runs};};
const oH=window.dmgHtml;
window.dmgHtml=function(){let h=oH();if(h&&!window.__dmgWarm)h=h.replace('No equipped items with soulbind lines.','Calculating the best next reroll\u2026');return h;};
})();

