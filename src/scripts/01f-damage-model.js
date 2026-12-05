const DMG_PASSIVES=[
 {k:'iw',cls:'Gladiator',name:'Identify Weakness',fx:[['Perfect Chance',0.5],['Critical Hit',10]]},
 {k:'ap',cls:'Gladiator',name:'Attack Preparation',fx:[['PvE Damage Boost',0.5]]},
 {k:'ih',cls:'Gladiator',name:'Impact Hit',fx:[['Double Chance',0.3]]},
 {k:'ec',cls:'Gladiator',name:'Experienced Counterstrike',up:95,fx:[['Front Attack Damage Boost',0.4],['PvE Damage Boost',0.4,1]]},
 {k:'mb',cls:'Gladiator',name:'Murderous Burst',up:60,fx:[['Critical Damage Boost',0.5,1]]},
 {"k":"t_fu","cls":"Templar","name":"Fury","up":60,"fx":[["PvE Damage Boost",0.5,1]]},
 {"k":"t_ih","cls":"Templar","name":"Impact Hit","fx":[["Double Chance",0.3]]},
 {"k":"a_rs","cls":"Assassin","name":"Rear Smite","fx":[["Back Attack Damage Boost",0.5],["PvE Damage Boost",0.5]]},
 {"k":"a_ih","cls":"Assassin","name":"Impact Hit","fx":[["Double Chance",0.3]]},
 {"k":"c_ap","cls":"Chanter","name":"Attack Preparation","fx":[["PvE Damage Boost",0.5]]},
 {"k":"c_ih","cls":"Chanter","name":"Impact Hit","fx":[["Double Chance",0.3]]},
 {"k":"m_ss","cls":"Spiritmaster","name":"Spirit Strike","fx":[["PvE Damage Boost",0.5]]}];
const DMG_PASSIVE_BY=Object.fromEntries(DMG_PASSIVES.map(p=>[p.name,p]));
for(const p of DMG_PASSIVES)if(p.up!=null)DMG_DEFAULT[p.k+'_up']=p.up;
DMG_DEFAULT.protect=1;
function dmgIsSkill(n){return !!(dmgSkillByName(n)||DMG_PASSIVE_BY[String(n).replace(/ rank$/,'')])||dmgPassiveNames().has(String(n).replace(/ rank$/,''));}
/* the passives of the loaded character's class (the soulbind lines that read "Lv. +1") */
let dmgPassiveMemo={key:'',at:0,set:new Set()};
function dmgPassiveNames(){const cls=state.char&&state.char.profile&&state.char.profile.className,now=Date.now();
 if(dmgPassiveMemo.key===cls&&now-dmgPassiveMemo.at<3000)return dmgPassiveMemo.set;
 const set=new Set();
 try{const pools=soulPools(),classes=['Gladiator'].concat(typeof SOUL_CLASSES!=='undefined'?Object.keys(SOUL_CLASSES):[]),c=classes.includes(cls)?cls:'Gladiator';
  for(const [sn,slot] of CHAR_SLOTS){if(!slot||!pools[slot]||soulSkillKind(slot)!=='Passives')continue;for(const e of soulPoolFor(pools[slot],slot,c))if(soulIsSkill(e[2]))set.add(e[0]);}}catch(e){console.error(e);}
 dmgPassiveMemo={key:cls,at:now,set};return set;}
const DMG_KEEP=[['earring',['Move Speed']],['boots',['Move Speed']]];let dmgCurSlot='';
function dmgLocked(s,name){if(s.protect>0&&DMG_KEEP.some(([r,ns])=>dmgCurSlot.toLowerCase().includes(r)&&ns.includes(name)))return true;const sk=dmgSkillByName(name);return !!sk&&s.protect>0&&sk.spec.includes(Math.round(s[sk.k+'_lv']));}
/* Other classes: base damage and Attack share per skill come from the game client data on aion2.gg (maximum charge for charged skills). Damage shares are guesses. */
DMG_SKILL_LIST.push(...([{"k":"t_ju","cls":"Templar","name":"Judgment","spec":[8,12,16,20],"lv":14,"sh":30,"flat1":227,"coef":2.295},{"k":"t_pu","cls":"Templar","name":"Punishment","spec":[8,12,16,20],"lv":14,"sh":20,"flat1":4184,"coef":12.915},{"k":"t_pm","cls":"Templar","name":"Pummel","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":93,"coef":1.195},{"k":"t_vs","cls":"Templar","name":"Vicious Strike","spec":[8,12,16,20],"lv":14,"sh":10,"flat1":79,"coef":0.948},{"k":"t_an","cls":"Templar","name":"Annihilate","spec":[8,12,16,20],"lv":14,"sh":6,"flat1":791,"coef":3.2175},{"k":"t_ss","cls":"Templar","name":"Shield Smite","spec":[8,12,16,20],"lv":14,"sh":5,"flat1":173,"coef":1.7575},{"k":"t_ws","cls":"Templar","name":"Warding Strike","spec":[8,12,16,20],"lv":14,"sh":4,"flat1":388,"coef":2.125},{"k":"t_ds","cls":"Templar","name":"Debilitating Smash","spec":[8,12,16,20],"lv":14,"sh":2,"flat1":336,"coef":1.84},{"k":"a_hg","cls":"Assassin","name":"Heart Gore","spec":[8,12,16,20],"lv":14,"sh":35,"flat1":111,"coef":1.22},{"k":"a_ie","cls":"Assassin","name":"Insignia Explosion","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":663,"coef":2.2},{"k":"a_qs","cls":"Assassin","name":"Quick Slice","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":61,"coef":0.7},{"k":"a_sr","cls":"Assassin","name":"Savage Roar","spec":[8,12,16,20],"lv":14,"sh":5,"flat1":68,"coef":0.835},{"k":"a_am","cls":"Assassin","name":"Ambush","spec":[8,12,16,20],"lv":14,"sh":5,"flat1":126,"coef":1.38},{"k":"a_ss","cls":"Assassin","name":"Shadowstrike","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":52,"coef":1.0},{"k":"a_ws","cls":"Assassin","name":"Whirlwind Slice","spec":[8,12,16,20],"lv":14,"sh":2,"flat1":300,"coef":1.77},{"k":"a_sf","cls":"Assassin","name":"Shadow Fall","spec":[8,12,16,20],"lv":14,"sh":2,"flat1":465,"coef":2.04},{"k":"r_ds","cls":"Ranger","name":"Deadshot","spec":[8,12,16,20],"lv":14,"sh":30,"flat1":1798,"coef":5.6475},{"k":"r_ts","cls":"Ranger","name":"Tempest Shot","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":56,"coef":0.567},{"k":"r_dd","cls":"Ranger","name":"Drill Dart","spec":[8,12,16,20],"lv":14,"sh":12,"flat1":112,"coef":1.155},{"k":"r_sn","cls":"Ranger","name":"Snipe","spec":[8,12,16,20],"lv":14,"sh":10,"flat1":47,"coef":0.396},{"k":"r_ba","cls":"Ranger","name":"Burst Arrow","spec":[8,12,16,20],"lv":14,"sh":10,"flat1":544,"coef":2.255},{"k":"r_ga","cls":"Ranger","name":"Gale Arrow","spec":[8,12,16,20],"lv":14,"sh":5,"flat1":365,"coef":2.035},{"k":"r_ms","cls":"Ranger","name":"Marking Shot","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":142,"coef":1.4625},{"k":"r_ss","cls":"Ranger","name":"Snare Shot","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":60,"coef":1.09},{"k":"r_et","cls":"Ranger","name":"Explosion Trap","spec":[8,12,16,20],"lv":14,"sh":2,"flat1":344,"coef":1.92},{"k":"s_hf","cls":"Sorcerer","name":"Hellfire","spec":[8,12,16,20],"lv":14,"sh":35,"flat1":3412,"coef":10.1775},{"k":"s_fs","cls":"Sorcerer","name":"Firestorm","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":114,"coef":1.925},{"k":"s_bl","cls":"Sorcerer","name":"Blaze","spec":[8,12,16,20],"lv":14,"sh":12,"flat1":198,"coef":1.932},{"k":"s_bw","cls":"Sorcerer","name":"Bittercold Wind","spec":[8,12,16,20],"lv":14,"sh":8,"flat1":238,"coef":2.322},{"k":"s_fa","cls":"Sorcerer","name":"Flame Arrow","spec":[8,12,16,20],"lv":14,"sh":8,"flat1":62,"coef":0.63},{"k":"s_ws","cls":"Sorcerer","name":"Winter's Shackles","spec":[8,12,16,20],"lv":14,"sh":5,"flat1":275,"coef":1.45},{"k":"s_fb","cls":"Sorcerer","name":"Frost Burst","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":395,"coef":1.55},{"k":"m_ef","cls":"Spiritmaster","name":"Elemental Fusion","spec":[8,12,16,20],"lv":14,"sh":25,"flat1":1075,"coef":3.318},{"k":"m_cm","cls":"Spiritmaster","name":"Combustion","spec":[8,12,16,20],"lv":14,"sh":25,"flat1":63,"coef":0.6725},{"k":"m_cs","cls":"Spiritmaster","name":"Cold Shock","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":54,"coef":0.515},{"k":"m_fs","cls":"Spiritmaster","name":"Summon: Fire Spirit","spec":[8,12,16,20],"lv":14,"sh":15,"lvPct":2},{"k":"m_jc","cls":"Spiritmaster","name":"Jointstrike: Curse","spec":[8,12,16,20],"lv":14,"sh":5,"flat1":74,"coef":0.75},{"k":"c_dc","cls":"Chanter","name":"Dark Crush","spec":[8,12,16,20],"lv":14,"sh":30,"flat1":215,"coef":2.1018},{"k":"c_ss","cls":"Chanter","name":"Spinning Strike","spec":[8,12,16,20],"lv":14,"sh":20,"flat1":2347,"coef":7.0013},{"k":"c_on","cls":"Chanter","name":"Onslaught","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":74,"coef":0.8421},{"k":"c_ic","cls":"Chanter","name":"Impactful Crush","spec":[8,12,16,20],"lv":14,"sh":8,"flat1":224,"coef":2.184},{"k":"c_ib","cls":"Chanter","name":"Incandescent Blow","spec":[8,12,16,20],"lv":14,"sh":8,"flat1":160,"coef":2.2877},{"k":"c_hw","cls":"Chanter","name":"Heat Wave Blow","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":345,"coef":1.82},{"k":"c_rs","cls":"Chanter","name":"Rushing Smash","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":112,"coef":1.8975},{"k":"c_tc","cls":"Chanter","name":"Tremor Crush","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":260,"coef":1.02},{"k":"c_wb","cls":"Chanter","name":"Wave Blow","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":538,"coef":2.112},{"k":"l_co","cls":"Cleric","name":"Condemnation","spec":[8,12,16,20],"lv":14,"sh":40,"flat1":325,"coef":1.9205},{"k":"l_er","cls":"Cleric","name":"Earth's Retribution","spec":[8,12,16,20],"lv":14,"sh":15,"flat1":50,"coef":0.483},{"k":"l_jt","cls":"Cleric","name":"Judgment Thunder","spec":[8,12,16,20],"lv":14,"sh":12,"flat1":81,"coef":1.0857},{"k":"l_bo","cls":"Cleric","name":"Bolt","spec":[8,12,16,20],"lv":14,"sh":10,"flat1":2963,"coef":9.828},{"k":"l_ct","cls":"Cleric","name":"Chain of Torment","spec":[8,12,16,20],"lv":14,"sh":5,"flat1":138,"coef":1.518},{"k":"l_dm","cls":"Cleric","name":"Debilitating Mark","spec":[8,12,16,20],"lv":14,"sh":3,"flat1":59,"coef":1.133}]));
const DMG_SKILL_BY=Object.fromEntries(DMG_SKILL_LIST.map(sk=>[sk.name,sk]));
for(const sk of DMG_SKILL_LIST){DMG_DEFAULT[sk.k+'_lv']=sk.lv;DMG_DEFAULT[sk.k+'_sh']=sk.sh;}
function dmgSkillByName(n){return DMG_SKILL_BY[String(n).replace(/ level$/,'')];}
/* Level scaling for skills without an exact table: base damage + Attack share x (Attack + G[level]). G was fitted on Gladiator's Overhead Slam and Rending Blow and checked on Ruinous Blow (about 0.3 points off per level). */
const DMG_G=[0.0,45.2,90.0,145.9,221.5,311.5,401.2,483.5,566.6,648.9,738.6,829.0,900.0,952.3,1005.1,1064.7,1125.2,1184.8,1237.4,1282.3,1327.8,1372.3,1417.8,1462.4,1507.2,1552.7,1597.2,1642.8,1687.3,1732.8,1777.6,1822.2,1867.7,1912.5,1957.7,2002.6,2047.1,2092.6,2137.5,2182.7];
function dmgSkillHit(sk,lv,atk){const L=Math.max(1,Math.min(40,Math.round(lv)));if(sk.lvPct)return Math.pow(1+sk.lvPct/100,L);if(sk.f)return sk.f[L-1]+sk.coef*atk;return sk.flat1+sk.coef*(atk+DMG_G[L-1]);}
function dmgModel(s){const m=dmgModelBase(s)*dmgSkillFactor(s);return s.pvMul?m*s.pvMul:m;}
function dmgApply(s,name,v){
 /* +1 rank of a passive with a typed value multiplies damage by (1 + value%) */
 const pv=s.pv;if(pv){const n=String(name).replace(/ rank$/,''),p=pv[n];if(p!==undefined&&Number.isFinite(p)){const t={...s};t.pvMul=(s.pvMul||1)*Math.pow(1+p/100,v);return t;}}
 const ps=DMG_PASSIVE_BY[String(name).replace(/ rank$/,'')];if(ps){let t=s;for(const [stat,per,up] of ps.fx)t=dmgApplyBase(t,stat,v*per*(up?(s[ps.k+'_up']??100)/100:1));return t;}const sk=dmgSkillByName(name);if(sk){const t={...s};t[sk.k+'_lv']=Math.max(1,Math.min(40,t[sk.k+'_lv']+v));return t;}return dmgApplyBase(s,name,v);}
function dmgSkillWarn(name){const sk=dmgSkillByName(name);if(!sk)return '';const lv=Math.round(dmgSheet()[sk.k+'_lv']);return sk.spec.includes(lv)?`<br><small class="muted">Level ${lv} unlocks a Specialty ${lv===20?'slot':lv===8?'option':'option and slot'}, which this model does not value.</small>`:'';}
function dmgSkillHtml(s,inp){const cls=state.char?.profile?.className,all=DMG_SKILL_LIST.filter(sk=>sk.cls===cls).concat((window.SHARE_SKILLS||[]).filter(sk=>sk.cls===cls));const sel=Array.isArray(s.skillSel)?s.skillSel:[];
 if(!window.__v12Saved){const rows=all.map(sk=>'<tr><td><input type="checkbox" data-v12pick="'+esc(sk.k)+'"'+(sel.includes(sk.k)?' checked':'')+'></td><td>'+esc(sk.name)+'</td><td>'+(DMG_SKILL_LIST.includes(sk)?'modeled':'share only')+'</td></tr>').join('');
  return '<div id="v12skillbox"><h4>Skills — select build</h4><p class="muted">Tick the skills you want to track, then click Save build. Nothing heavy is calculated until you click Apply and calculate.</p><div class="scroll"><table class="v12-table"><thead><tr><th></th><th>Skill</th><th>Type</th></tr></thead><tbody>'+rows+'</tbody></table></div><button type="button" id="v12save">Save build</button></div>';}
 const rows=sel.map(k=>{const sk=all.find(x=>x.k===k);if(!sk)return '';const modeled=DMG_SKILL_LIST.includes(sk);
  return '<tr><td>'+esc(sk.name)+'</td><td>'+(modeled?inp(k+'_lv',sk.name+' level',''):'')+'</td><td>'+inp(k+'_sh',sk.name+' share of damage','%')+'</td><td><label class="dmg-f"><input type="checkbox" data-gc="'+esc(k)+'_gc"'+(+s[k+'_gc']?' checked':'')+'> Guaranteed Crit</label></td></tr>';}).join('');
 const passives=DMG_PASSIVES.filter(p=>p.cls===cls&&p.up!=null).map(p=>inp(p.k+'_up',p.name+' buff uptime','%')).join('');
 return '<div id="v12skillbox"><h4>Skills — build</h4><div class="scroll"><table class="v12-table"><thead><tr><th>Skill</th><th>Level</th><th>Share</th><th>Guaranteed Crit</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="dmg-grid">'+passives+inp('protect','Protect Specialty levels and kept lines (1 = yes, 0 = no)','')+'</div><button type="button" id="v12edit">Edit build</button> <button type="button" id="v12apply">Apply and calculate</button></div>';}
const DMG_SHEETS_KEY='aion2_dmg_sheets';
const DMG_CORE=['atk','wdb','db','pveDb','crit','cdb','double','multi','perfect'];
function dmgCharKey(){const c=state.char,i=c&&c.ids;return i&&i.characterId?String(i.characterId)+'|'+String(i.serverId||''):'';}
function dmgSheetsLoad(){try{return JSON.parse(localStorage.getItem(DMG_SHEETS_KEY))||{};}catch(e){return {};}}
function dmgSheetsSave(o){try{localStorage.setItem(DMG_SHEETS_KEY,JSON.stringify(o));}catch(e){}}
function dmgSyncChar(){const key=dmgCharKey();if(!key||!state.ui)return;const all=dmgSheetsLoad(),cur=state.ui.dmgKey;
 if(cur===key){all[key]=state.ui.dmg||{};dmgSheetsSave(all);return;}
 if(cur)all[cur]=state.ui.dmg||{};
 state.ui.dmg=cur||!all[key]?(all[key]||(cur?{}:state.ui.dmg||{})):all[key];
 state.ui.dmgKey=key;all[key]=state.ui.dmg;dmgSheetsSave(all);}
function dmgSrc(k,u){if(k==='K'||k==='protect'||k==='side')return '';if(k==='ai')return u.ai===undefined||u.ai===''||u.ai===null?' \u00b7 from character':'';return u[k]===undefined||u[k]===''||u[k]===null?' \u00b7 sample':'';}
function dmgBanner(u){const n=DMG_CORE.filter(k=>u[k]!==undefined&&u[k]!==''&&u[k]!==null).length;return n>=4?'':'<p class="muted" style="color:#e8c577">Stats for this character have not been entered yet. Fields marked "sample" are placeholder values, so these results are not about this character until you enter its Attack, Damage Boost and the other stats from the in-game stat window. The official site does not provide these totals. Your entries are saved separately for each character.</p>';}
function dmgAutoAI(){const c=state.char;if(!c)return 0;let t=0;
 for(const a of c.attrs||[])for(const l of a.statSecondList||[]){const m=String(l).match(/^Attack increase \+?([\d.]+)%/);if(m)t+=+m[1];}
 for(const it of Object.values(c.items||{}))for(const s of it.subStats||[])if(s.name==='Attack increase')t+=parseFloat(s.value)||0;
 return Math.round(t*10)/10;}
function dmgSheetCore(){dmgSyncChar();const u=state.ui.dmg||{},s={...DMG_DEFAULT};for(const k of Object.keys(DMG_DEFAULT))if(u[k]!==undefined&&u[k]!==''&&u[k]!==null)s[k]=k==='side'?u[k]:+u[k];
 s.ai=u.ai!==undefined&&u.ai!==''&&u.ai!==null?+u.ai:dmgAutoAI();for(const sk of DMG_SKILL_LIST)s[sk.k+'_l0']=s[sk.k+'_lv'];
 /* only the loaded class's skills belong on the sheet */
 const cls=state&&state.char&&state.char.profile&&state.char.profile.className;
 if(cls&&DMG_SKILL_LIST.some(sk=>sk.cls===cls)){for(const sk of DMG_SKILL_LIST)if(sk.cls!==cls){delete s[sk.k+'_lv'];delete s[sk.k+'_sh'];delete s[sk.k+'_l0'];}}
 /* values typed for passives: damage change in % for +1 rank */
 const pv=state.ui&&state.ui.dmg&&state.ui.dmg.pv;
 if(pv){const o={};let n=0;for(const k of Object.keys(pv)){const v=+pv[k];if(pv[k]!==''&&pv[k]!==null&&Number.isFinite(v)){o[k]=v;n++;}}if(n)s.pv=o;}
 return s;}
function dmgModelCore(s){const back=s.side==='back',
 c=Math.min(0.5,Math.max(0,(s.crit+(back?s.backCrit:s.frontCrit)-s.critResist)/1000)),
 posAtk=back?s.backAtk:s.frontAtk,posDb=back?s.backDb:s.frontDb,
 A=((s.atk*(1+s.wdb/100))+(s.ab||0))*(1+s.ai/100)+s.pveAtk+s.bossAtk+posAtk+c*s.critAtk,
 pile=Math.max(0,1+(s.db+s.pveDb+s.bossDb-s.tol)/100),
 crit=c*(1.5+(s.cdb-s.critTol)/100)+(1-c),
 dbl=1+Math.max(0,s.double-s.doubleRes)/100,
 prf=1+0.075*Math.max(0,s.perfect)/100,
 p1=Math.min(1,0.2+s.multi/100),pn=Math.min(1,0.5+s.multi/100),E=p1+p1*pn+p1*pn*pn+p1*pn*pn*pn,mh=1+0.0575*E;
 return A*pile*(1+posDb/100)*crit*dbl*prf*mh*Math.pow(1+Math.min(200,Math.max(0,s.cs))/100,Math.min(100,Math.max(0,s.csEff))/100);}
function dmgApplyCore(s,name,v){const t={...s};switch(name){case 'Attack':t.atk+=v;break;case 'Attack Bonus':t.ab=(t.ab||0)+v;break;case 'Attack increase':t.ai+=v;break;case 'Might':t.ai+=0.1*v;break;case 'Weapon Damage Boost':t.wdb+=v;break;case 'Damage Boost':t.db+=v;break;case 'Critical Damage Boost':t.cdb+=v;break;case 'Critical Hit':t.crit+=v*(1+(t.chi||0)/100);break;case 'Critical Attack':t.critAtk+=v;break;case 'Front Attack':t.frontAtk+=v;break;case 'Back Attack':t.backAtk+=v;break;case 'Double Chance':t.double+=v;break;case 'Perfect Chance':t.perfect+=v;break;case 'Multi-hit Chance':t.multi+=v;break;case 'PvE Damage Boost':t.pveDb+=v;break;case 'Front Attack Damage Boost':t.frontDb+=v;break;case 'Back Attack Damage Boost':t.backDb+=v;break;case 'Combat Speed':t.cs+=v;break;}return t;}
function dmgNum(str){const m=String(str??'').match(/-?\d[\d,]*\.?\d*/);return m?parseFloat(m[0].replace(/,/g,'')):NaN;}
const DMG_ROLL_CACHE=new Map();
function dmgRng(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function dmgRollout(pool,lines,first,K,runs,s0){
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
 return{mean:sumG/runs,pUp:up/runs};}
function dmgMax(range){const m=String(range||'').match(/(-?\d[\d,]*\.?\d*)\s*%?\s*[–-]\s*(-?\d[\d,]*\.?\d*)/);return m?parseFloat(m[2].replace(/,/g,'')):NaN;}
function dmgMaxText(range){const r=String(range||'');if(/^\s*Lv\./i.test(r))return '+1';const m=r.match(/[–-]\s*(-?\d[\d,]*\.?\d*%?)\s*$/);return m?m[1]:r.trim();}
function dmgLineVal(pool,name,value){const p=pool.find(x=>x[0]===name),m=p?dmgMax(p[2]):NaN;return Number.isFinite(m)?m:dmgNum(value);}
const DMG_OV_KEY='aion2_line_overrides';
function dmgOvLoad(){try{return JSON.parse(localStorage.getItem(DMG_OV_KEY))||{};}catch(e){return {};}}
function dmgOvSig(){const p=state.char?.profile||{};return [p.className,p.characterName||p.name||p.charName||p.nickname||'',p.serverId||p.serverName||''].join('|');}
function dmgOvSet(slotPos,entry){let o=dmgOvLoad();const sig=dmgOvSig();if(o.sig!==sig)o={sig,slots:{}};o.slots=o.slots||{};if(entry)o.slots[slotPos]=entry;else delete o.slots[slotPos];try{localStorage.setItem(DMG_OV_KEY,JSON.stringify(o));}catch(e){}}
function dmgOvGet(eq){const o=dmgOvLoad();if(o.sig!==dmgOvSig())return null;const e=o.slots&&o.slots[eq.slotPos];return e&&e.item===eq.name?e.lines:null;}
function dmgLines(it,eq){const site=charLines(it),ov=dmgOvGet(eq);if(!ov)return site;
 const a=site.map(l=>l.name).sort().join('|'),b=ov.map(l=>l.name).sort().join('|');
 if(a===b){dmgOvSet(eq.slotPos,null);return site;}
 return ov.map(l=>({name:l.name,value:l.value}));}
function dmgOvHtml(){const c=state.char;if(!c)return '';const pools=soulPools(),cls=c.profile?.className,classes=['Gladiator',...Object.keys(SOUL_CLASSES)];
 const blocks=CHAR_SLOTS.map(([sn,slot,label])=>{if(!slot||!pools[slot])return '';const eq=c.equipment.find(e=>e.slotPosName===sn),it=eq&&c.items[eq.slotPos];if(!it||it.error)return '';
  const lines=dmgLines(it,eq);if(!lines.length)return '';const pool=soulPoolFor(pools[slot],slot,classes.includes(cls)?cls:'Gladiator'),names=pool.map(p=>p[0]),edited=!!dmgOvGet(eq);
  const rows=lines.map((l,i)=>`<label class="dmg-f"><span>Line ${i+1}</span><select data-ovslot="${eq.slotPos}" data-ovidx="${i}">${[...new Set([l.name,...names])].map(n=>`<option value="${esc(n)}"${n===l.name?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`).join('');
  return `<details data-slot="${eq.slotPos}"><summary>${esc(label)}: ${esc(eq.name)}${edited?' (edited by you)':''}</summary><div class="dmg-grid">${rows}</div>${edited?`<p><button type="button" data-ovreset="${eq.slotPos}">Use site data again</button></p>`:''}</details>`;}).join('');
 return `<h4>Set my current lines</h4><p class="muted">The site can lag behind the game by minutes or more. After you reroll, set the new line here and the advice above updates at once. An edit is dropped on its own when the site shows the same lines. Values count as maximum rolls. After gaining or losing a skill line, also update that skill's level under Skills.</p><p class="muted" id="dmgovmsg"></p>${blocks||'<p class="muted">No equipped items with soulbind lines.</p>'}`;}
function dmgOvRefresh(msg){const tmp=document.createElement('div');tmp.innerHTML=dmgHtml();for(const id of ['dmgrank','dmgov']){const a=document.getElementById(id),b=tmp.querySelector('#'+id);if(!a||!b)continue;const open=id==='dmgov'?[...a.querySelectorAll('details[open]')].map(d=>d.dataset.slot):[];a.innerHTML=b.innerHTML;open.forEach(sl=>{const d=a.querySelector('details[data-slot="'+sl+'"]');if(d)d.open=true;});}const m=document.getElementById('dmgovmsg');if(m)m.textContent=msg||'';}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.ovslot===undefined)return;const c=state.char;if(!c)return;
 const eq=c.equipment.find(x=>String(x.slotPos)===t.dataset.ovslot),it=eq&&c.items[eq.slotPos];if(!eq||!it)return;
 const idx=+t.dataset.ovidx,nn=t.value,lines=dmgLines(it,eq).map(l=>({name:l.name,value:l.value}));let msg='';
 if(lines.some((l,j)=>j!==idx&&l.name===nn))msg='That item already has '+nn+'. A reroll can never land on a stat the item already has.';
 else{const def=CHAR_SLOTS.find(s=>s[0]===eq.slotPosName),pools=soulPools(),cls=c.profile?.className,classes=['Gladiator',...Object.keys(SOUL_CLASSES)],pool=soulPoolFor(pools[def[1]],def[1],classes.includes(cls)?cls:'Gladiator'),p=pool.find(x=>x[0]===nn);lines[idx]={name:nn,value:p?dmgMaxText(p[2]):''};dmgOvSet(eq.slotPos,{item:eq.name,lines});}
 dmgOvRefresh(msg);});
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.ovreset===undefined)return;dmgOvSet(t.dataset.ovreset,null);dmgOvRefresh('');});
function dmgRank(){
 /* the ranking is calculated only after "Apply and calculate"; until then the last ranking is shown */
 if(!window.__v12Apply)return window.__v12LastRank||[];
 const r=dmgRankCompute();window.__v12LastRank=r;return r;}
function dmgRankCompute(){const c=state.char;if(!c)return [];const s0=dmgSheet(),d0=dmgModel(s0),pools=soulPools(),cls=c.profile?.className,classes=['Gladiator',...Object.keys(SOUL_CLASSES)],out=[];
 for(const [sn,slot,label] of CHAR_SLOTS){if(!slot||!pools[slot])continue;const eq=c.equipment.find(e=>e.slotPosName===sn),it=eq&&c.items[eq.slotPos];if(!it||it.error)continue;
  const lines=dmgLines(it,eq);if(!lines.length)continue;
  const pool=soulPoolFor(pools[slot],slot,classes.includes(cls)?cls:'Gladiator'),on=new Set(lines.map(l=>l.name)),cand=(window.__soulV9?window.__soulV9.availEff(pool,on):pool.filter(p=>!on.has(p[0]))),W=cand.reduce((a,p)=>a+ +p[1],0);if(!W)continue;
  dmgCurSlot=slot+' '+label;const rows=lines.map(l=>{const isSkill=/^\+/.test(String(l.value))&&!(it.subStats||[]).some(x=>x.name===l.name),v=dmgLineVal(pool,l.name,l.value);
   const base=!Number.isFinite(v)?s0:dmgApply(s0,l.name,-v),own=dmgModel(base)/d0-1;
   let ex=0,pUp=0,best=null;
   for(const p of cand){const mid=dmgIsSkill(p[0])?1:dmgMax(p[2]),nv=Number.isFinite(mid)?dmgModel(dmgApply(base,p[0],mid))/d0-1:own;const pr=+p[1]/W,delta=nv-0;ex+=pr*delta;if(nv>1e-9)pUp+=pr;if(!best||nv>best.gain)best={name:p[0],gain:nv,mid};}
   return{name:l.name,value:l.value,skill:isSkill,locked:dmgLocked(s0,l.name),w:+(pool.find(p=>p[0]===l.name)?.[1]??0),loss:own,ex,pUp,best};});
  const K=Math.max(1,Math.min(50,Math.round(s0.K||10))),key=JSON.stringify([slot,K,rows.map(r=>[r.name,r.value]),Object.entries(s0)]);
  let roll=DMG_ROLL_CACHE.get(key);if(!roll){const ls=rows.map(r=>({name:r.name,value:r.value,skill:r.skill}));roll=rows.map((r,i)=>r.locked?{mean:-9,pUp:0}:dmgRollout(pool,ls,i,K,500,s0));if(DMG_ROLL_CACHE.size>40)DMG_ROLL_CACHE.clear();DMG_ROLL_CACHE.set(key,roll);}
  rows.forEach((r,i)=>{r.roll=roll[i].mean;r.rollUp=roll[i].pUp;});
  const free=rows.filter(r=>!r.locked);if(!free.length)continue;const mx=Math.max(...free.map(r=>r.roll)),top=free.filter(r=>r.roll>=mx-0.0003).reduce((a,b)=>b.w<a.w?b:a);out.push({label,slot,item:eq.name,rows,top,K,locked:rows.filter(r=>r.locked).map(r=>r.name)});}
 return out.sort((a,b)=>b.top.roll-a.top.roll);}
/* ---- Combat buff layer (Accuracy, Chanter and food buffs, Guaranteed Crit, parries, skill selection). dmgSheet, dmgModelBase and dmgApplyBase
   add this layer on top of the plain model (dmgSheetCore, dmgModelCore, dmgApplyCore). The buffs and food panel is in 25-combat-buffs.js. ---- */
// ---- stats: Accuracy (flat), PvE Accuracy, Accuracy increase, and the boss's Accuracy requirement ----
Object.assign(DMG_DEFAULT, { acc: 1200, accPve: 0, acci: 0, accReq: 1200, parry: 10, parryDmg: 50, skillSel: [] });
if (typeof DMG_SKILL_LIST !== 'undefined') for (const sk of DMG_SKILL_LIST) { DMG_DEFAULT[sk.k + '_sh'] = sk.sh || 0; DMG_DEFAULT[sk.k + '_lv'] = sk.lv || 1; DMG_DEFAULT[sk.k + '_gc'] = 0; }
window.SHARE_SKILLS=[{k:'c_nobleaura',cls:'Cleric',name:"Noble Aura"},{k:'s_summonancients',cls:'Spiritmaster',name:"Summon: Ancient Spirit"},{k:'s_flameblessing',cls:'Spiritmaster',name:"Flame Blessing"},{k:'r_ensnaringtrap',cls:'Ranger',name:"Ensnaring Trap"},{k:'r_supportingfire',cls:'Ranger',name:"Supporting Fire"},{k:'s_coldstorm',cls:'Sorcerer',name:"Cold Storm"},{k:'s_delayedexplosi',cls:'Sorcerer',name:"Delayed Explosion"},{k:'s_firewall',cls:'Sorcerer',name:"Fire Wall"}];
for (const sk of window.SHARE_SKILLS) { DMG_DEFAULT[sk.k + '_sh'] = 0; DMG_DEFAULT[sk.k + '_gc'] = 0; }
{
  const rename = (k, label) => { const f = DMG_FIELDS.find(x => x[0] === k); if (f) f[1] = label; };
  rename('crit', 'Critical Hit, flat from all sources (before the Critical Hit increase %)');
  rename('chi', 'Critical Hit increase (multiplies Critical Hit, Front/Back Critical Hit and buffs)');
  for (const k of ['acc', 'accPve', 'acci']) { const i = DMG_FIELDS.findIndex(x => x[0] === k); if (i >= 0) DMG_FIELDS.splice(i, 1); }
  const j = DMG_FIELDS.findIndex(f => f[0] === 'crit');
  DMG_FIELDS.splice(j + 1, 0, ['acc', 'Accuracy, flat from all sources (before the Accuracy increase %)', ''], ['acci', 'Accuracy increase', '%'], ['accPve', 'PvE Accuracy (added after the increase)', '']);
}
for (const k of ['accReq', 'parry', 'parryDmg']) { const i = DMG_TARGET.findIndex(x => x[0] === k); if (i >= 0) DMG_TARGET.splice(i, 1); }
DMG_TARGET.push(['accReq', 'Boss Accuracy requirement (Ludra: about 1,200)', ''], ['parry', 'Parry chance per 100 Accuracy short', '%'], ['parryDmg', 'Damage lost on a parried hit', '%']);
if (typeof DMG_STEPS !== 'undefined' && !DMG_STEPS.some(x => x[0] === 'Accuracy')) DMG_STEPS.push(['Accuracy', 100]);

// Critical Hit = (flat Critical Hit + Front/Back Critical Hit + buffs) x (1 + Critical Hit increase).
// Accuracy = (flat Accuracy + buffs) x (1 + Accuracy increase) + PvE Accuracy.
const dmgMulCrit = s => 1 + (+s.chi || 0) / 100, dmgMulAcc = s => 1 + (+s.acci || 0) / 100;
const dmgAccTotal = s => ((s.acc || 0) + (s.bAccRaw || 0)) * dmgMulAcc(s) + (s.accPve || 0);

// ---- buffs: Chanter and food (only one food is active in the game; the last one eaten replaces the previous) ----
const DMG_FOODS = [
  { id: 'gp', name: 'Grilled Pujery', tier: 'Common', atk: 15, crit: 0, acc: 50 },
  { id: 'sp', name: 'Steamed Pujery', tier: 'Common', atk: 0, crit: 50, acc: 0, other: '50 Evasion' },
  { id: 'cp', name: 'Conide Paste', tier: 'Common', atk: 0, crit: 50, acc: 0, other: '50 Block' },
  { id: 'of', name: 'Ohkra Fried Meat', tier: 'Common', atk: 15, crit: 0, acc: 0 },
  { id: 'agp', name: "Artisan's Grilled Pujery", tier: 'Rare', atk: 25, crit: 0, acc: 100 },
  { id: 'aof', name: "Artisan's Ohkra Fried Meat", tier: 'Rare', atk: 25, crit: 0, acc: 0 },
  { id: 'asp', name: "Artisan's Steamed Pujery", tier: 'Rare', atk: 0, crit: 100, acc: 0, other: '100 Evasion' },
  { id: 'acp', name: "Artisan's Conide Paste", tier: 'Rare', atk: 0, crit: 100, acc: 0, other: '100 Block' },
  { id: 'dbw', name: "Dark Dragon's Beef Wellington", tier: 'Epic', atk: 25, crit: 0, acc: 100, other: '250 Defense' },
  { id: 'dsp', name: "Dark Dragon's Seafood Pasta", tier: 'Epic', atk: 0, crit: 100, acc: 0, other: '100 Evasion, 100 Block' },
  { id: 'x1', name: 'Other food 1', tier: 'type its values', atk: 0, crit: 0, acc: 0, custom: true },
  { id: 'x2', name: 'Other food 2', tier: 'type its values', atk: 0, crit: 0, acc: 0, custom: true }
];
const dmgBuffs = () => {
  state.ui.dmg ??= {}; const b = state.ui.dmg.buffs ??= {}; b.val ??= {}; if (b.chA == null) b.chA = 100; if (b.chC == null) b.chC = 100;
  if (b.food === undefined) { const old = b.foods ? Object.keys(b.foods).filter(k => b.foods[k]) : []; b.food = old.length ? old[old.length - 1] : ''; delete b.foods; }
  return b;
};
const dmgFoodVals = (b, f) => f.custom ? Object.assign({ atk: 0, crit: 0, acc: 0 }, b.val[f.id] || {}) : { atk: f.atk, crit: f.crit, acc: f.acc };
function dmgBuffTotals() {
  const b = dmgBuffs(); let atk = 0, crit = 0, acc = 0;
  if (b.chanter) { crit += +b.chC || 0; acc += +b.chA || 0; }
  const f = DMG_FOODS.find(x => x.id === b.food);
  if (f) { const v = dmgFoodVals(b, f); atk += +v.atk || 0; crit += +v.crit || 0; acc += +v.acc || 0; }
  return { atk, crit, acc };
}
const dmgAllSkills = s => {
  const cls = state.char && state.char.profile && state.char.profile.className;
  return DMG_SKILL_LIST.filter(sk => sk.cls === cls).concat(window.SHARE_SKILLS.filter(sk => sk.cls === cls));
};
const dmgActiveSkills = s => {
  const all = dmgAllSkills(s), sel = s.skillSel;
  if (!Array.isArray(sel) || !sel.length) return all;
  const on = new Set(sel);
  return all.filter(sk => on.has(sk.k));
};
const dmgBuffed = s => { const mc = dmgMulCrit(s); return Object.assign({}, s, { atk: s.atk + (s.bAtk || 0), crit: (s.crit + (s.bCritRaw || 0)) * mc, frontCrit: (s.frontCrit || 0) * mc, backCrit: (s.backCrit || 0) * mc }); };
const dmgGcShare = s => { let g = 0; for (const sk of dmgActiveSkills(s)) if (+s[sk.k + '_gc']) g += Math.max(0, Math.min(100, s[sk.k + '_sh'] || 0)) / 100; return Math.min(1, g); };
const dmgCritRatio = b => {
  const back = b.side === 'back', c = Math.min(0.5, Math.max(0, (b.crit + (back ? b.backCrit : b.frontCrit) - b.critResist) / 1000)),
    Ab = ((b.atk * (1 + b.wdb / 100)) + (b.ab || 0)) * (1 + b.ai / 100) + b.pveAtk + b.bossAtk + (back ? b.backAtk : b.frontAtk), ca = b.critAtk || 0, cm = 1.5 + (b.cdb - b.critTol) / 100;
  return ((Ab + ca) * cm) / ((Ab + c * ca) * (c * cm + 1 - c));
};
window.dmgCritChance = s => { const b = dmgBuffed(s), back = b.side === 'back'; return Math.min(0.5, Math.max(0, (b.crit + (back ? b.backCrit : b.frontCrit) - b.critResist) / 1000)); };
function dmgSheet() {
  const s = dmgSheetCore(), t = dmgBuffTotals();
  const us = state.ui.dmg || {}; s.skillSel = Array.isArray(us.skillSel) ? us.skillSel.slice() : [];
  s.bAtk = t.atk; s.bCritRaw = t.crit; s.bAccRaw = t.acc;
  s.gcG = dmgGcShare(s); s.gcR0 = s.gcG > 0 ? dmgCritRatio(dmgBuffed(s)) : 1;
  return s;
}

// Critical Attack is flat damage: it is left out of the dmgBuffed model and added at the end,
// weighted by the crit chance (always 1 for the Guaranteed Crit share of your damage).
function dmgModelBase(s) {
  const b = dmgBuffed(Object.assign({}, s, { critAtk: 0 }));
  let f = 1;
  if (s.side !== 'back') {
    const short = Math.max(0, (s.accReq || 0) - dmgAccTotal(s)), pc = Math.min(0.8, short / 100 * (s.parry || 0) / 100);
    f = 1 - pc * Math.min(100, Math.max(0, s.parryDmg || 0)) / 100;
  }
  let gf = 1;
  if (s.gcG > 0) gf = (1 - s.gcG) + s.gcG * dmgCritRatio(b) / s.gcR0;
  const g = Math.min(1, Math.max(0, Number(s.gcG) || 0)), ca = Number(s.critAtk) || 0;
  return dmgModelCore(b) * f * gf + (g + (1 - g) * window.dmgCritChance(s)) * ca;
}

function dmgSkillFactor(s) {
  const act = dmgActiveSkills(s).filter(sk => DMG_SKILL_LIST.includes(sk));
  let f = 1;
  for (const sk of act) {
    const sh = Math.max(0, Math.min(100, s[sk.k + '_sh'] || 0)) / 100;
    if (!sh) continue;
    f += sh * (dmgSkillHit(sk, s[sk.k + '_lv'], s.atk) / dmgSkillHit(sk, s[sk.k + '_l0'], s.atk) - 1);
  }
  return f;
}
function dmgApplyBase(s, name, v) {
  // flat lines: the model multiplies by the increase %, so the earlier built-in multiplication is cancelled here
  if (name === 'Critical Hit') return dmgApplyCore(s, name, v / dmgMulCrit(s));
  if (name === 'Accuracy') { const t = Object.assign({}, s); t.acc = (t.acc || 0) + v; return t; }
  if (name === 'Precision') { // each point: +0.1% Critical Hit increase and +0.1% Accuracy increase
    const t = Object.assign({}, s); t.chi = (+s.chi || 0) + 0.1 * v; t.acci = (+s.acci || 0) + 0.1 * v; return t;
  }
  return dmgApplyCore(s, name, v);
}
function dmgSkillSteps() {
  const s = dmgSheet(), act = dmgActiveSkills(s).filter(sk => DMG_SKILL_LIST.includes(sk));
  return act.map(sk => [sk.name + ' level', 1]).concat(DMG_PASSIVES.filter(p => p.cls === (state.char && state.char.profile && state.char.profile.className)).map(p => [p.name + ' rank', 1]));
}
