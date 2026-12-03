
/*paste-stats-v4*/
(function(){
if(window.__pasteStatsV4)return;
if(typeof DMG_DEFAULT==='undefined'||typeof DMG_FIELDS==='undefined'){console.error('Paste stats patch: damage model constants not found');return;}
window.__pasteStatsV4=1;
DMG_DEFAULT.atk=2176;DMG_DEFAULT.ab=285;DMG_DEFAULT.chi=8.3;
{const i=DMG_FIELDS.findIndex(f=>f[0]==='atk');DMG_FIELDS[i]=['atk','Attack + average of Min/Max Attack (before boosts)',''];DMG_FIELDS.splice(i+1,0,['ab','Attack Bonus','']);const j=DMG_FIELDS.findIndex(f=>f[0]==='crit');DMG_FIELDS.splice(j+1,0,['chi','Critical Hit increase (already inside your Critical Hit total)','%']);}
window.dmgModelBase=function(s){const back=s.side==='back',
 c=Math.min(0.5,Math.max(0,(s.crit+(back?s.backCrit:s.frontCrit)-s.critResist)/1000)),
 posAtk=back?s.backAtk:s.frontAtk,posDb=back?s.backDb:s.frontDb,
 A=((s.atk*(1+s.wdb/100))+(s.ab||0))*(1+s.ai/100)+s.pveAtk+s.bossAtk+posAtk+c*s.critAtk,
 pile=Math.max(0,1+(s.db+s.pveDb+s.bossDb-s.tol)/100),
 crit=c*(1.5+(s.cdb-s.critTol)/100)+(1-c),
 dbl=1+Math.max(0,s.double-s.doubleRes)/100,
 prf=1+0.075*Math.max(0,s.perfect)/100,
 p1=Math.min(1,0.2+s.multi/100),pn=Math.min(1,0.5+s.multi/100),E=p1+p1*pn+p1*pn*pn+p1*pn*pn*pn,mh=1+0.0575*E;
 return A*pile*(1+posDb/100)*crit*dbl*prf*mh*Math.pow(1+Math.min(200,Math.max(0,s.cs))/100,Math.min(100,Math.max(0,s.csEff))/100);};
window.dmgApplyBase=function(s,name,v){const t={...s};switch(name){case 'Attack':t.atk+=v;break;case 'Attack Bonus':t.ab=(t.ab||0)+v;break;case 'Attack increase':t.ai+=v;break;case 'Might':t.ai+=0.1*v;break;case 'Weapon Damage Boost':t.wdb+=v;break;case 'Damage Boost':t.db+=v;break;case 'Critical Damage Boost':t.cdb+=v;break;case 'Critical Hit':t.crit+=v*(1+(t.chi||0)/100);break;case 'Critical Attack':t.critAtk+=v;break;case 'Front Attack':t.frontAtk+=v;break;case 'Back Attack':t.backAtk+=v;break;case 'Double Chance':t.double+=v;break;case 'Perfect Chance':t.perfect+=v;break;case 'Multi-hit Chance':t.multi+=v;break;case 'PvE Damage Boost':t.pveDb+=v;break;case 'Front Attack Damage Boost':t.frontDb+=v;break;case 'Back Attack Damage Boost':t.backDb+=v;break;case 'Combat Speed':t.cs+=v;break;}return t;};
const MAP={'Attack Bonus':'ab','Attack increase':'ai','Weapon Damage Boost':'wdb','Damage Boost':'db','PvE Damage Boost':'pveDb','Boss Damage Boost':'bossDb','Critical Damage Boost':'cdb','Critical Hit':'crit','Critical Hit increase':'chi','Front Attack Critical Hit':'frontCrit','Back Attack Critical Hit':'backCrit','Critical Attack':'critAtk','PvE Attack':'pveAtk','Boss Attack':'bossAtk','Front Attack':'frontAtk','Back Attack':'backAtk','Front Attack Damage Boost':'frontDb','Back Attack Damage Boost':'backDb','Double Chance':'double','Multi-hit Chance':'multi','Perfect Chance':'perfect','Combat Speed':'cs'};
const IDMAP={19:['ab',1],28:['db',.01],32:['wdb',.01],38:['critAtk',1],44:['cdb',.01],50:['bossAtk',1],56:['pveAtk',1],98:['backAtk',1],100:['backCrit',1],128:['crit',1],146:['multi',.01],282:['cs',.01],379:['pveDb',.01],425:['ai',.01],429:['chi',.01],442:['perfect',.01],443:['double',.01],520:['bossDb',.01],587:['frontAtk',1],589:['frontDb',.01],591:['frontCrit',1]};
const SKILLS={gladiator:{11170000:['os','Overhead Slam'],11010000:['rb','Rending Blow'],11100000:['ru','Ruinous Blow']}};
const NUM=/^-?[\d,]*\.?\d+%?$/;
function setVals(vals,msg){dmgSheet();const u=state.ui.dmg??={};for(const [k,v] of Object.entries(vals))u[k]=String(v);save();window.__pasteMsg=msg;return msg;}
window.dmgParseStats=function(text){const L=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),m={};
 for(let i=0;i<L.length-1;i++){if(!NUM.test(L[i])&&NUM.test(L[i+1])){if(!(L[i] in m))m[L[i]]=parseFloat(L[i+1].replace(/,/g,''));i++;}}return m;};
window.dmgApplyPaste=function(text){const m=window.dmgParseStats(text);
 for(const k of ['Attack','Min Attack','Max Attack'])if(!Number.isFinite(m[k]))return 'Could not find "'+k+'" in the pasted text. Copy the whole Stats list from the Questlog app.';
 const vals={atk:m['Attack']+(m['Min Attack']+m['Max Attack'])/2};
 for(const [n,k] of Object.entries(MAP))if(Number.isFinite(m[n]))vals[k]=m[n];
 return setVals(vals,'Filled '+Object.keys(vals).length+' fields from the pasted list. PvP and status-effect lines were ignored. Fields not on the list (boss resists, skills, side) are unchanged.');};
window.dmgApplyJson=function(text){let j;try{j=JSON.parse(text);}catch(e){return 'That file is not valid JSON.';}
 const chars=j.characters||{},p=(state.char&&state.char.profile)||{},ids=(state.char&&state.char.ids)||{},name=String(p.characterName||'').toLowerCase();
 const keys=Object.keys(chars),same=k=>chars[k]&&String(chars[k].name||'').toLowerCase()===name;
 const key=keys.find(k=>same(k)&&(!ids.serverId||k.indexOf(String(ids.serverId)+':')===0))||keys.find(same);
 if(!key)return 'Character "'+(p.characterName||'?')+'" was not found in the file. It contains: '+keys.map(k=>chars[k].name||k).join(', ')+'.';
 const c=chars[key],st={};for(const s of c.stats||[])st[s.stat]=s.value;
 if(![317,31,33].every(i=>Number.isFinite(st[i])))return 'The stored stats for '+key+' do not include Attack and Min/Max Attack.';
 const vals={atk:st[317]+(st[31]+st[33])/2};
 for(const [id,[k,mul]] of Object.entries(IDMAP))if(Number.isFinite(st[id]))vals[k]=Math.round(st[id]*mul*100)/100;
 const sk=SKILLS[String(c.class||'').toLowerCase()]||{},got=[];
 for(const s of c.skills||[]){const m=sk[s.skill];if(m&&Number.isFinite(+s.level)){vals[m[0]+'_lv']=+s.level;got.push(m[1]+' '+s.level);}}
 const when=c.savedAt?new Date(c.savedAt).toLocaleString('en-GB'):'unknown time';
 const n=Object.keys(vals).length-got.length;
 return setVals(vals,'Loaded '+n+' stats'+(got.length?' and skill levels ('+got.join(', ')+')':(Object.keys(sk).length?'':' (no skill-level mapping for class '+(c.class||'?')+' yet)'))+' for '+(c.name||key)+' from characters.json (saved '+when+'). Combat Speed is the stored value and may include active temporary effects. Fields not in the file (boss resists, share of damage, side) are unchanged.');};
async function pickFile(fi){
 if(window.showOpenFilePicker){try{const [h]=await window.showOpenFilePicker({id:'questlog-characters',types:[{description:'JSON file',accept:{'application/json':['.json']}}]});return await h.getFile();}catch(e){if(e&&e.name==='AbortError')return null;}}
 return new Promise(res=>{fi.onchange=()=>res(fi.files[0]||null);fi.click();});}
const oH=window.dmgHtml;
window.dmgHtml=function(){let h=oH();if(!h)return h;const u=(state.ui&&state.ui.dmg)||{};
 const warn=u.ab===undefined?'<p class="warn">The Attack field now means Attack plus the average weapon roll, before Weapon Damage Boost and Attack increase. Values entered earlier used another meaning, so load or paste your stats below to refresh them.</p>':'';
 const box='<div class="card" id="dmgpastebox"><h4>Load character stats</h4><p class="muted">Option 1: load the characters.json file the Questlog app keeps on your PC. In the file window, type <code>%appdata%\\Questlog\\aion-2</code> in the File name box and press Enter. Chrome and Edge remember that folder for next time. It is read in your browser only. Option 2: paste the Stats list from the Questlog app. PvP stats and status effects are ignored.</p>'+warn+'<p><button type="button" id="dmgloadjson">Load characters.json</button> <button type="button" id="dmgcopypath">Copy folder path</button><input type="file" id="dmgjsonfile" accept=".json" hidden> <span id="dmgjsonmsg" class="muted"></span></p><textarea id="dmgpaste" style="height:90px" placeholder="Or paste the Stats list here"></textarea><p><button type="button" id="dmgpastego">Apply pasted stats</button> <span id="dmgpastemsg" class="muted">'+(window.__pasteMsg||'')+'</span></p></div>';
 const s=dmgSheet(),calc=(s.atk+(s.ab||0))*(1+s.ai/100),ig=u.ingameAtk,hasIg=ig!==undefined&&ig!==''&&ig!==null&&Number.isFinite(+ig),f0=x=>Math.round(x).toLocaleString('en-US');
 let st='<span class="muted">Type your in-game Attack to compare.</span>';
 if(hasIg){const d=calc-(+ig);st=Math.abs(d)<=Math.max(3,calc*0.002)?'<span class="ok">Matches the game (difference '+(d>=0?'+':'')+d.toFixed(1)+', within rounding).</span>':'<span class="bad">Differs by '+(d>=0?'+':'')+f0(d)+'. Check Attack, Min/Max Attack, Attack Bonus and Attack increase against your stat window.</span>';}
 const chk='<div class="card" id="dmgattackcheck"><h4>Attack check</h4><p>Calculated Attack: <b>'+f0(calc)+'</b> <span class="muted">= ('+f0(s.atk)+' + '+f0(s.ab||0)+') x (1 + '+s.ai+'%)</span></p><label class="dmg-f"><span>In-game Attack (the big Attack number in your stat window)</span><input type="number" step="any" data-dmg="ingameAtk" value="'+(hasIg?esc(String(ig)):'')+'"></label><p>'+st+'</p><p class="muted">The in-game Attack ignores Weapon Damage Boost, which only the damage model applies. A difference of a few points is normal rounding.</p></div>';
 return h.replace('<div class="dmg-grid">',box+chk+'<div class="dmg-grid">');};
const oW=window.dmgWire;
window.dmgWire=function(box){oW(box);
 const b=box.querySelector('#dmgpastego');if(b)b.onclick=()=>{const r=window.dmgApplyPaste(box.querySelector('#dmgpaste').value);if(/^Filled/.test(r))renderChar();else box.querySelector('#dmgpastemsg').textContent=r;};
 const lb=box.querySelector('#dmgloadjson'),fi=box.querySelector('#dmgjsonfile'),cp=box.querySelector('#dmgcopypath');
 if(lb&&fi)lb.onclick=async()=>{const f=await pickFile(fi);if(!f)return;const r=window.dmgApplyJson(await f.text());if(/^Loaded/.test(r))renderChar();else box.querySelector('#dmgjsonmsg').textContent=r;};
 if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText('%appdata%\\Questlog\\aion-2');box.querySelector('#dmgjsonmsg').textContent='Copied. Paste it into the File name box of the file window.';}catch(e){box.querySelector('#dmgjsonmsg').textContent='Could not copy. Type %appdata%\\Questlog\\aion-2 yourself.';}};};
if(typeof renderChar==='function'&&typeof state!=='undefined'&&state.char)try{renderChar();}catch(e){}
})();

