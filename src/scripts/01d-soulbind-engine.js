const soulPools=()=>({...SOUL_BUILTIN,...state.soulPools});
const pct=x=>(x*100).toLocaleString('en-US',{maximumFractionDigits:x<0.1?3:2})+'%';
function soulSimPlain(w,start,t,policy,fixedPos,runs,allowed){const m=w.length,W=w.reduce((a,b)=>a+b,0),res=new Array(runs);for(let r=0;r<runs;r++){const cur=start.slice(),used=new Uint8Array(m);cur.forEach(i=>used[i]=1);let excl=cur.reduce((s,i)=>s+w[i],0),att=0;while(att<50000){att++;let li=fixedPos;if(policy==='low'){li=allowed[0];for(const k of allowed)if(w[cur[k]]<w[cur[li]]-1e-12)li=k;}let x=-1,rr=Math.random()*(W-excl),last=-1;for(let i=0;i<m;i++){if(used[i])continue;last=i;rr-=w[i];if(rr<0){x=i;break;}}if(x<0)x=last;if(x===t)break;used[cur[li]]=0;used[x]=1;excl+=w[x]-w[cur[li]];cur[li]=x;}res[r]=att;}
res.sort((a,b)=>a-b);const q=f=>res[Math.min(runs-1,Math.floor(f*runs))];return{mean:res.reduce((a,b)=>a+b,0)/runs,median:q(0.5),p90:q(0.9),p99:q(0.99)};}
const soulKey=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^crit(hit|damageboost)$/,'critical$1');
const soulBis={weapon:'Combat Speed|Weapon Damage Boost|Damage Boost|Might|Attack|Multi-hit Chance|Precision|Accuracy|Critical Hit',helm:'Double Chance|Attack Increase|Accuracy|Critical Hit|Attack',shoulders:'Double Chance|Critical Damage Boost|Accuracy|Critical Hit|Attack',chest:'Damage Boost|Accuracy|Critical Hit|Attack',legs:'Attack Increase|Damage Tolerance|Accuracy|Critical Hit|Attack',cloak:'Double Chance|Attack Increase|Accuracy|Critical Hit|Attack',gloves:'Combat Speed|Accuracy|Critical Hit|Attack',boots:'Move Speed|Accuracy|Critical Hit|Attack',earring:'Move Speed|Might|Accuracy|Critical Hit|Precision|Attack',necklace:'Combat Speed|Might|Accuracy|Critical Hit|Precision|Attack',rings:'Might'};
const SOUL_CLASSES={"Assassin": [["Quick Slice", "Savage Roar", "Shadowstrike", "Ambush", "Heart Gore", "Storm Rampage", "Whirlwind Slice", "Flash Slice", "Infiltrate", "Shadow Fall", "Insignia Explosion", "Defiance"], ["Heightened Sixth Sense", "Exploit Weakness", "Apply Poison", "Rear Smite", "Assault Stance", "Impact Hit", "Ambush Stance", "Defense Break", "Revitalization Contract", "Determination"]], "Chanter": [["Incandescent Blow", "Onslaught", "Rushing Smash", "Impactful Crush", "Dark Crush", "Gust Rampage", "Heat Wave Blow", "Recuperation", "Tremor Crush", "Wave Blow", "Spinning Strike", "Defiance"], ["Blessing of Life", "Crossguard", "Protection Circle", "Inspiring Spell", "Attack Preparation", "Impact Hit", "Raging Spell", "Earth's Promise", "Survival Willpower", "Wind's Promise"]], "Cleric": [["Debilitating Mark", "Earth's Retribution", "Judgment Thunder", "Divine Aura", "Chain of Torment", "Lightning Strike Scattershot", "Light of Regeneration", "Condemnation", "Healing Light", "Radiant Recovery", "Bolt", "Defiance"], ["Warm Benediction", "Empyrean Lords' Benediction", "Empyrean Lord's Grace", "Healing Enhancement", "Immortal Veil", "Heal Block", "Prayer of Concentration", "Earth's Grace", "Survival Willpower", "Radiant Benediction"]], "Ranger": [["Snare Shot", "Snipe", "Tempest Shot", "Marking Shot", "Drill Dart", "Arrow Scattershot", "Gale Arrow", "Explosion Trap", "Burst Arrow", "Suppressing Arrow", "Deadshot", "Defiance"], ["Vigilant Eye", "Concentrated Fire", "Wind Vigor", "Focused Eye", "Hunter's Resolve", "Unyielding Resolve", "Rooting Eye", "Melee Fire", "Revitalization Contract", "Hunter's Soul"]], "Sorcerer": [["Firestorm", "Flame Arrow", "Ice Chain", "Bittercold Wind", "Blaze", "Flame Scattershot", "Frost", "Winter's Shackles", "Frost Burst", "Wish of Concentration", "Hellfire", "Defiance"], ["Fire Mark", "Robe of Earth", "Cold Snap", "Robe of Flame", "Absorb Essence", "Grace of Resistance", "Robe of Cold", "Grace of Enhancement", "Revitalization Contract", "Vitality Evaporation"]], "Spiritmaster": [["Cold Shock", "Combustion", "Summon: Fire Spirit", "Summon: Water Spirit", "Jointstrike: Curse", "Rapid Scattershot", "Summon: Earth Spirit", "Dimensional Control", "Summon: Wind Spirit", "Soul's Cry", "Elemental Fusion", "Defiance"], ["Spirit Strike", "Spirit Protection", "Spirit's Descent", "Corrode", "Spirit Revitalization", "Mental Focus", "Consecutive Countercurrent", "Spirit Communion", "Revitalization Contract", "Element Unification"]], "Templar": [["Poach", "Pummel", "Vicious Strike", "Shield Smite", "Judgment", "Flash Rampage", "Debilitating Smash", "Warding Strike", "Shield Rush", "Annihilate", "Punishment", "Defiance"], ["Enhance Health", "Warding Shield", "Punishing Benediction", "Ironclad Defense", "Guarding Seal", "Impact Hit", "Insulting Roar", "Fury", "Survival Willpower", "Block Pain"]]};
const SOUL_HIGH={Templar:new Set(['Shield Rush','Warding Strike','Flash Rampage','Defiance']),Spiritmaster:new Set(["Soul's Cry",'Summon: Wind Spirit','Rapid Scattershot','Defiance'])};
const soulSkillKind=slot=>/^(weapon|guard|rings?)$/.test(soulKey(slot))?'Abilities':'Passives';
const soulIsSkill=r=>/\bLv\.?\s*\+\s*\d/i.test(r||'');
const soulClassName=c=>c==='Gladiator'||SOUL_HIGH[c]?c:c+' - TBC';
function soulClassSelect(c,attr){return `<label>Class <select ${attr}>${['Gladiator',...Object.keys(SOUL_CLASSES)].sort().map(n=>`<option value="${n}" ${n===c?'selected':''}>${soulClassName(n)}</option>`).join('')}</select></label>`;}
function soulPoolFor(base,slot,c){
 const roster=SOUL_CLASSES[c]; if(!roster||!base.some(([, ,r])=>soulIsSkill(r))||Object.hasOwn(state.soulPools,slot))return base;
 const active=soulSkillKind(slot)==='Abilities';const high=SOUL_HIGH[c];
 return [...base.filter(([, ,r])=>!soulIsSkill(r)),...roster[active?0:1].map(n=>[n,active?(high?(high.has(n)?1.668:1.666):20/12):2,'Lv. +1'])];
}
function soulRateNote(slot,c){if(Object.hasOwn(state.soulPools,slot))return 'Custom pool in use; class defaults do not override saved custom data.';
 if(c==='Gladiator')return '';
 if(soulSkillKind(slot)==='Passives')return 'Confirmed passive pool: 10 passives at 2% each (20% total base weight).';
 return SOUL_HIGH[c]?'Active weights entered from your report; applicability across Weapon, Guard and Rings is inferred.':'Provisional pool: abilities share the 20% base weight equally until the four 1.668% abilities are confirmed.';}

function soulGroup(slot,stat,range){const k=soulKey(slot),alias={guard:'weapon',helmet:'helm',pauldrons:'shoulders',shoulder:'shoulders',top:'chest',breastplate:'chest',pants:'legs',greaves:'legs',cloaks:'cloak',shoes:'boots',earrings:'earring',ring:'rings'};if(soulIsSkill(range))return soulSkillKind(slot);const statKey=soulKey(stat).replace(/^multihit$/,'multihitchance');return (soulBis[alias[k]||k]||'').split('|').some(n=>soulKey(n)===statKey)?'BIS Lines':'Bad Lines';}
function soulOptions(entries,slot){return ['BIS Lines','Bad Lines','Abilities','Passives'].map(g=>{const rows=entries.filter(([n,r])=>soulGroup(slot,n,r)===g).sort((a,b)=>soulLabel(slot,a[0]).localeCompare(soulLabel(slot,b[0]),undefined,{numeric:true}));return rows.length?`<optgroup label="${g}">${rows.map(([n, ,value,label,w])=>`<option value="${esc(value)}">${esc((label===n?soulLabel(slot,n):label.endsWith(n)?label.slice(0,label.length-n.length)+soulLabel(slot,n):label)+(w!=null&&isFinite(+w)?' — '+pct(+w/100):''))}</option>`).join('')}</optgroup>`:'';}).join('');}

function soulLabel(slot,n){return n;}
function soulOutcomeBase(pool,lines,locked,targets){
 const current=lines.filter(Boolean), have=new Set(current), wanted=new Set(targets);
 if(have.size!==current.length)return {message:'A stat is on two lines. Correct the duplicate to see odds.'};
 if(!current.length)return {message:'Enter at least one current line.'};
 if(!wanted.size)return {message:'Select at least one wanted stat.'};
 const remaining=pool.filter(([n])=>!have.has(n)), hits=remaining.filter(([n])=>wanted.has(n));
 if(!hits.length)return {message:'No missing wanted stats in this pool.'};
 const candidates=lines.flatMap((n,i)=>n&&!locked.includes(i)&&!wanted.has(n)?[i]:[]);
 if(!candidates.length)return {message:'No unlocked unwanted line to reroll for a net gain.'};
 const sum=rows=>rows.reduce((a,[,w])=>a+Number(w),0);
 const wt=new Map(pool.map(([n,w])=>[n,Number(w)])),low=Math.min(...candidates.map(i=>wt.get(lines[i])));
 return {p:sum(hits)/sum(remaining),candidates,hits,wt,best:candidates.filter(i=>Math.abs(wt.get(lines[i])-low)<1e-12)};
}
function soulWantedOptions(pool,slot,lines,chosen){
 return ['BIS Lines','Bad Lines','Abilities','Passives'].map(g=>{
 const rows=pool.filter(([n,,r])=>soulGroup(slot,n,r)===g).sort(([a],[b])=>soulLabel(slot,a).localeCompare(soulLabel(slot,b),undefined,{numeric:true}));
 return rows.length?`<fieldset><legend>${g}</legend>${rows.map(([n,w])=>`<label class="wanted-chip-v2"><input type="checkbox" value="${esc(n)}" ${chosen.includes(n)?'checked':''}> ${esc(soulLabel(slot,n))}${isFinite(+w)?` <small class="wanted-odds">${pct(+w/100)}</small>`:''}${lines.includes(n)?'<small class="wanted-owned">On item</small>':''}</label>`).join('')}</fieldset>`:'';
 }).join('');
}
const LOCK_ICON={closed:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',open:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>'};
const FODDER_LIST=[[110130002,"Weapon"],[110130003,"Weapon"],[110130006,"Weapon"],[110130007,"Weapon"],[110130011,"Weapon"],[110130012,"Weapon"],[110130014,"Weapon"],[110130019,"Weapon"],[110230002,"Weapon"],[110230003,"Weapon"],[110230006,"Weapon"],[110230007,"Weapon"],[110230011,"Weapon"],[110230014,"Weapon"],[110230019,"Weapon"],[110330002,"Weapon"],[110330003,"Weapon"],[110330006,"Weapon"],[110330007,"Weapon"],[110330011,"Weapon"],[110330012,"Weapon"],[110330014,"Weapon"],[110330019,"Weapon"],[110430002,"Weapon"],[110430003,"Weapon"],[110430006,"Weapon"],[110430007,"Weapon"],[110430011,"Weapon"],[110430012,"Weapon"],[110430014,"Weapon"],[110430019,"Weapon"],[110630002,"Weapon"],[110630003,"Weapon"],[110630006,"Weapon"],[110630007,"Weapon"],[110630011,"Weapon"],[110630012,"Weapon"],[110630014,"Weapon"],[110630019,"Weapon"],[110530002,"Weapon"],[110530003,"Weapon"],[110530006,"Weapon"],[110530007,"Weapon"],[110530011,"Weapon"],[110530012,"Weapon"],[110530014,"Weapon"],[110530019,"Weapon"],[110830002,"Weapon"],[110830003,"Weapon"],[110830006,"Weapon"],[110830007,"Weapon"],[110830011,"Weapon"],[110830012,"Weapon"],[110830014,"Weapon"],[110830019,"Weapon"],[110730002,"Weapon"],[110730003,"Weapon"],[110730006,"Weapon"],[110730007,"Weapon"],[110730011,"Weapon"],[110730014,"Weapon"],[110730019,"Weapon"],[115030002,"Weapon"],[115030003,"Weapon"],[115030006,"Weapon"],[115030007,"Weapon"],[115030011,"Weapon"],[115030014,"Weapon"],[115030019,"Weapon"],[210630011,"Armor"],[210130011,"Armor"],[210730011,"Armor"],[210530011,"Armor"],[210230011,"Armor"],[210330011,"Armor"],[210430011,"Armor"],[210630005,"Armor"],[210130005,"Armor"],[210730005,"Armor"],[210530005,"Armor"],[210230005,"Armor"],[210330005,"Armor"],[210430005,"Armor"],[210630002,"Armor"],[210130002,"Armor"],[210730002,"Armor"],[210530002,"Armor"],[210230002,"Armor"],[210330002,"Armor"],[210430002,"Armor"],[210630006,"Armor"],[210130006,"Armor"],[210730006,"Armor"],[210530006,"Armor"],[210230006,"Armor"],[210330006,"Armor"],[210430006,"Armor"],[210630019,"Armor"],[210730019,"Armor"],[210530019,"Armor"],[210330019,"Armor"],[210630001,"Armor"],[210130001,"Armor"],[210730001,"Armor"],[210530001,"Armor"],[210230001,"Armor"],[210330001,"Armor"],[210430001,"Armor"]];
const FODDER_KEYS=new Map(FODDER_LIST.map(([k,c])=>[k,c]));
const FODDER_PLURAL={Weapon:'weapons',Armor:'armor pieces',Accessory:'accessories',All:'weapons and armor pieces'};
let FODDER_BUNDLED=null;
function fodderStats(items){
 const by={},out={at:'',groups:{}};
 for(const i of items){const cat=FODDER_KEYS.get(+i.item_key);if(!cat)continue;
  const ok=('on_market' in i?i.on_market:i.listed)!==false&&valid(i.price)&&+i.price>0;if(!ok)continue;
  (by[cat]??=[]).push([i.name,+i.price]);if(i.captured_at&&String(i.captured_at)>out.at)out.at=String(i.captured_at);}
 const mk=list=>{const low=[...list].sort((a,b)=>a[1]-b[1]).slice(0,10);return{n:list.length,used:low.length,avg:low.reduce((t,x)=>t+x[1],0)/low.length,low};};
 const cats=Object.keys(by);for(const c of cats)out.groups[c]=mk(by[c]);
 if(cats.length>1)out.groups.All=mk(cats.flatMap(c=>by[c]));
 return out;
}
function fodderGroupsServer(){const f=state.fodder?.[server]||(String(server)==='12317'?(FODDER_BUNDLED??=fodderStats(DATA.items)):null);return f?.groups||{};}
/* Server and World Market fodder prices together (script 19 used to do this by replacing fodderGroups). */
function fodderWorldStats() {
  if (isW(server) || state.ui.useWorld === false) return null;
  const w = /^113/.test(String(server)) ? 'W63' : /^123/.test(String(server)) ? 'W73' : null, f = w && state.fodder && state.fodder[w];
  return f && f.groups && Object.keys(f.groups).length ? f.groups : null;
}
function fodderGroups() {
  const base = fodderGroupsServer(), wg = fodderWorldStats();
  if (!wg) return base;
  const out = {};
  for (const k of new Set([...Object.keys(base), ...Object.keys(wg)])) {
    const s = base[k], g = wg[k], all = [];
    if (s) for (const [n, p] of s.low) all.push([n + ' (Server)', p, 'Server']);
    if (g) for (const [n, p] of g.low) all.push([n + ' (Global Market)', p, 'Global Market']);
    all.sort((a, b) => a[1] - b[1]);
    const low = all.slice(0, 10); if (!low.length) continue;
    const mix = { Server: 0, 'Global Market': 0 }; for (const x of low) mix[x[2]]++;
    out[k] = { n: (s ? s.n : 0) + (g ? g.n : 0), used: low.length, avg: low.reduce((a, x) => a + x[1], 0) / low.length, low, mix };
  }
  return out;
}
window.__qlFodderNote = function () {
  let ch = ''; try { ch = fodderChoice(); } catch (e) { }
  if (!ch) return '';
  const g = window.fodderGroups()[ch];
  if (!g) return '';
  if (!g.mix) return '<br><span class="muted">Fodder bought from: ' + (isW(server) ? 'this World Market' : 'your server') + (isW(server) || state.ui.useWorld === false ? '' : ' (no Global Market prices fetched yet)') + '</span>';
  const parts = ['Server', 'Global Market'].filter(k => g.mix[k]).map(k => g.mix[k] + ' on ' + k).join(', '), c = g.low[0];
  return '<br><span class="muted">Fodder bought from: ' + esc(parts) + ' (of the ' + g.used + ' cheapest). Cheapest: ' + esc(c[0]) + ' ' + fmt(c[1]) + '</span>';
};
window.__qlAmpNote = function (r, u) {
  if (+u.amp > 0) return 'Amplify Stone: <b>your price</b><br>';
  return r && r.ampName ? 'Amplify Stone bought from: <b>' + esc(r.ampName) + '</b><br>' : '';
};
function fodderAt(){const f=state.fodder?.[server]||(String(server)==='12317'?FODDER_BUNDLED:null);return f?.at||'';}
function fodderChoice(){const g=fodderGroups(),u=state.ui.fodderSrc;if(u===''||(u&&g[u]))return u;const k=Object.keys(g);return k.includes('All')?'All':(k[0]||'');}
const SOUL_RUNS_CACHE=new Map();
function soulRuns(pool, lines, locked, targets) {
  const { eff, catsOf, draw, mulberry } = SOUL_V9;
  const key = 'v9' + JSON.stringify([pool.map(p => [p[0], p[1], p[2]]), lines, locked, targets]);
  if (SOUL_RUNS_CACHE.has(key)) return SOUL_RUNS_CACHE.get(key);
  const names = pool.map(p => p[0]), w = pool.map(p => Number(p[1])), cat = catsOf(pool), m = w.length;
  const at = new Map(names.map((n, i) => [n, i]));
  const cur = lines.map(n => (at.has(n) ? at.get(n) : -1));
  const tgt = new Set(targets.filter(n => at.has(n)).map(n => at.get(n)));
  const cand = [];
  lines.forEach((n, i) => { if (cur[i] >= 0 && !locked.includes(i) && !tgt.has(cur[i])) cand.push(i); });
  let res = null;
  if (cand.length && tgt.size) {
    const runs = 6000, rnd = mulberry(20261119);
    res = new Uint32Array(runs);
    const e = new Float64Array(m);
    for (let r = 0; r < runs; r++) {
      const c = cur.slice(), used = new Uint8Array(m);
      for (const i of c) if (i >= 0) used[i] = 1;
      let att = 0;
      while (att < 50000) {
        att++;
        let li = cand[0];
        for (const k of cand) if (w[c[k]] < w[c[li]] - 1e-12) li = k;
        const tot = eff(w, cat, used, e);
        const x = draw(e, tot, rnd);
        if (x < 0 || tgt.has(x)) break;
        used[c[li]] = 0; used[x] = 1; c[li] = x;
      }
      res[r] = att;
    }
    res.sort();
  }
  if (SOUL_RUNS_CACHE.size > 12) SOUL_RUNS_CACHE.delete(SOUL_RUNS_CACHE.keys().next().value);
  SOUL_RUNS_CACHE.set(key, res);
  return res;
}

function soulCostInfo(){const u=state.ui,S=Math.max(0,Math.floor(+u.syncStones||0)),ch=fodderChoice();let P=null;
 if(ch)P=Math.round(fodderGroups()[ch].avg);
 else if(u.fodderPrice!==undefined&&u.fodderPrice!==''&&valid(u.fodderPrice))P=+u.fodderPrice;
 return{S,P,ch};}
function soulCostStats(res,S){const n=res.length,q=f=>res[Math.min(n-1,Math.floor(f*n))];let sum=0,fod=0;for(const x of res){sum+=x;if(x>S)fod+=x-S;}
 return{mean:sum/n,fodder:fod/n,q50:q(0.5),q90:q(0.9),q99:q(0.99)};}
function soulCostBlock(pool,lines,locked,targets){
 const res=soulRuns(pool,lines,locked,targets);if(!res)return '';
 const {S,P,ch}=soulCostInfo(),m=soulCostStats(res,S),r1=x=>fmt(Math.round(x*10)/10),kina=n=>P==null?'–':fmt(Math.round(n*P));
 const row=(lab,n,f,avg)=>`<tr><td>${lab}</td><td>${avg?r1(n):fmt(n)}</td><td>${avg?r1(n-f):fmt(Math.min(n,S))}</td><td>${avg?r1(f):fmt(f)}</td><td>${kina(f)}</td></tr>`;
 const rows=[row('Average',m.mean,m.fodder,true),row('Half of all runs (50%)',m.q50,Math.max(0,m.q50-S)),row('Plan for 90%',m.q90,Math.max(0,m.q90-S)),row('Plan for 99%',m.q99,Math.max(0,m.q99-S))].join('');
 const price=P==null?' Enter a fodder price in the Reroll cost box above to see the kina cost.':` Each fodder piece is priced at ${fmt(P)} kina (${ch?'average of the '+fodderGroups()[ch].used+' cheapest Unique '+(FODDER_PLURAL[ch]||ch.toLowerCase()):'your entry'}).`;
 return `<h3>Reroll cost</h3><div class="scroll"><table><tr><th>Scenario</th><th>Rerolls</th><th>Sync Stones used</th><th>Fodder pieces</th><th>Fodder cost (kina)</th></tr>${rows}</table></div><p class="muted">Simulated with the lowest-chance-line strategy (${fmt(res.length)} runs). Each reroll uses one Sync Stone or one Unique gear piece as fodder. Sync Stones are used first and count as free because they can't be sold.${price} The simulated table further down uses its own random sample, so averages can differ by a little.</p>`;
}
function soulCostCompare(a,b,poolA,sl,tA,savedA,poolB,st){
 if(a.message||b.message)return '';
 const rA=soulRuns(poolA,sl.lines,savedA,tA),rB=soulRuns(poolB,st.lines,st.locks,st.targets);if(!rA||!rB)return '';
 const {S,P}=soulCostInfo(),r1=x=>fmt(Math.round(x*10)/10);
 const row=(lab,res)=>{const m=soulCostStats(res,S);return `<tr><td>${lab}</td><td>${r1(m.mean)}</td><td>${r1(m.fodder)}</td><td>${P==null?'–':fmt(Math.round(m.fodder*P))}</td><td>${fmt(m.q90)}${P==null?'':' · '+fmt(Math.round(Math.max(0,m.q90-S)*P))}</td></tr>`;};
 return `<h3>Expected reroll cost</h3><div class="scroll"><table><tr><th>Item</th><th>Average rerolls</th><th>Average fodder pieces</th><th>Average fodder cost (kina)</th><th>90% plan (rerolls${P==null?'':' · kina'})</th></tr>${row('Item A',rA)}${row('Item B',rB)}</table></div><p class="muted">Simulated for the recommended line on each item. Sync Stones in stock (${fmt(S)}) are used first.${P==null?' Enter a fodder price in the Reroll cost box to see kina.':''}</p>`;
}
function soulCostPanel(){const u=state.ui,sel=$('scitem'),f=$('scfodder'),st=$('scstones');if(!sel||!f||!st)return;
 const g=fodderGroups(),keys=Object.keys(g).sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b));
 const label=k=>'Average of the '+g[k].used+' cheapest Unique '+(FODDER_PLURAL[k]||k.toLowerCase())+' — '+fmt(Math.round(g[k].avg));
 const html='<option value="">Enter a price manually</option>'+keys.map(k=>`<option value="${esc(k)}">${esc(label(k))}</option>`).join('');
 if(sel.dataset.sig!==html){sel.innerHTML=html;sel.dataset.sig=html;}
 const ch=fodderChoice();sel.value=ch;f.disabled=!!ch;
 if(document.activeElement!==f)f.value=ch?String(Math.round(g[ch].avg)):(u.fodderPrice??'');
 if(document.activeElement!==st)st.value=u.syncStones??'';
 const info=$('scinfo');if(info){const gi=ch?g[ch]:null;
  info.innerHTML=gi?`Based on the ${gi.used} lowest prices among ${gi.n} Unique ${FODDER_PLURAL[ch]||ch.toLowerCase()} currently listed${fodderAt()?' (captured '+esc(dt(fodderAt()))+')':''}: `+gi.low.map(([n,p])=>esc(n)+' '+fmt(p)).join(' · '):(keys.length?'':'No prices for the Unique items on this server yet. Click Fetch prices.');}
}

// ---- Soulbind redistribution (folded in from the former scripts 06 and 07)
// A line already on the item gives its chance evenly to the other options of the same kind:
// stats -> other stats, skills/passives -> other skills/passives.
const SOUL_V9 = (() => {
  const isSkillRange = r => /^\s*Lv\.?/i.test(String(r == null ? '' : r));
  const catsOf = pool => pool.map(p => (isSkillRange(p[2]) ? 1 : 0));
  function eff(w, cat, used, out) {
    const uw = [0, 0], un = [0, 0], tn = [0, 0];
    for (let i = 0; i < w.length; i++) {
      tn[cat[i]]++;
      if (used[i]) { uw[cat[i]] += w[i]; un[cat[i]]++; }
    }
    const add = [0, 1].map(c => (tn[c] - un[c] > 0 ? uw[c] / (tn[c] - un[c]) : 0));
    let tot = 0;
    for (let i = 0; i < w.length; i++) { out[i] = used[i] ? 0 : w[i] + add[cat[i]]; tot += out[i]; }
    return tot;
  }
  function draw(e, tot, rnd) {
    let rr = rnd() * tot, last = -1;
    for (let i = 0; i < e.length; i++) {
      if (e[i] <= 0) continue;
      last = i; rr -= e[i];
      if (rr < 0) return i;
    }
    return last;
  }
  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function availEff(pool, names) {
    const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
    const used = pool.map(p => (names.has(p[0]) ? 1 : 0));
    eff(w, cat, used, e);
    const out = [];
    pool.forEach((p, i) => { if (!used[i]) out.push([p[0], e[i], p[2]]); });
    return out;
  }
  function single(pool, idxs, ti) {
    const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
    const used = new Uint8Array(w.length);
    idxs.forEach(i => { used[i] = 1; });
    const tot = eff(w, cat, used, e);
    return tot > 0 ? e[ti] / tot : 0;
  }
  // best-case table: the k highest-chance options of the same kind sit on the item
  function best(pool, ti, k) {
    const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
    const same = [];
    w.forEach((x, i) => { if (i !== ti && cat[i] === cat[ti]) same.push(i); });
    same.sort((a, b) => w[b] - w[a]);
    const top = same.slice(0, Math.max(0, Math.min(k, same.length)));
    const used = new Uint8Array(w.length);
    top.forEach(i => { used[i] = 1; });
    const tot = eff(w, cat, used, e);
    return { p: tot > 0 ? e[ti] / tot : 0, top };
  }
  return { eff, catsOf, availEff, single, best, draw, mulberry };
})();
window.__soulV9 = SOUL_V9;

function soulPoolsNow() {
  const out = [];
  const add = (slot, cls) => {
    try {
      const all = typeof soulPools === 'function' ? soulPools() : soulPools;
      if (all && all[slot]) out.push(soulPoolFor(all[slot], slot, cls));
    } catch (e) {}
  };
  try { add(state.soul.slot, state.soul.className); } catch (e) {}
  try { add(state.soulUpgrades.slot, state.soul.className); } catch (e) {}
  return out;
}

function soulSim(w, start, t, policy, fixedPos, runs, allowed) {
  const { eff, catsOf, draw } = SOUL_V9;
  const pool = soulPoolsNow().find(p => p.length === w.length && p.every((r, i) => Math.abs(Number(r[1]) - w[i]) < 1e-9));
  if (!pool) return soulSimPlain.apply(this, arguments);
  const cat = catsOf(pool), m = w.length, e = new Float64Array(m), res = new Array(runs);
  for (let r = 0; r < runs; r++) {
    const cur = start.slice(), used = new Uint8Array(m);
    cur.forEach(i => { used[i] = 1; });
    let att = 0;
    while (att < 50000) {
      att++;
      let li = fixedPos;
      if (policy === 'low') {
        li = allowed[0];
        for (const k of allowed) if (w[cur[k]] < w[cur[li]] - 1e-12) li = k;
      }
      const tot = eff(w, cat, used, e);
      const x = draw(e, tot, Math.random);
      if (x < 0 || x === t) break;
      used[cur[li]] = 0; used[x] = 1; cur[li] = x;
    }
    res[r] = att;
  }
  res.sort((a, b) => a - b);
  const q = f => res[Math.min(runs - 1, Math.floor(f * runs))];
  return { mean: res.reduce((a, b) => a + b, 0) / runs, median: q(0.5), p90: q(0.9), p99: q(0.99) };
}

function soulOutcome(pool, lines, locked, targets) {
  const { eff, catsOf } = SOUL_V9;
  const o = soulOutcomeBase.apply(this, arguments);
  if (!o || o.message || !o.hits) return o;
  const w = pool.map(p => Number(p[1])), cat = catsOf(pool), e = new Float64Array(w.length);
  const have = new Set(lines.filter(Boolean));
  const used = pool.map(p => (have.has(p[0]) ? 1 : 0));
  const tot = eff(w, cat, used, e);
  const hitNames = new Set(o.hits.map(h => h[0]));
  let s = 0;
  pool.forEach((p, i) => { if (hitNames.has(p[0])) s += e[i]; });
  o.p = tot > 0 ? s / tot : 0;
  return o;
}
