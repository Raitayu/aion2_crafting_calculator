function renderSoulComparison(pools,sl,saved){
 const box=$('soul-upgrades');
 const settings=state.soulUpgrades??={wanted:[],compare:false,slot:sl.slot,lines:Array(6).fill(''),locks:[],targets:[]};
 const pool=soulPoolFor(pools[sl.slot],sl.slot,sl.className), slots=Object.keys(pools);
 if(!slots.includes(settings.slot))settings.slot=sl.slot;
 const other=soulPoolFor(pools[settings.slot],settings.slot,sl.className);
 settings.lines=settings.lines.map(n=>other.some(([a])=>a===n)?n:'');
 settings.locks=settings.locks.filter(i=>Boolean(settings.lines[i]));
 settings.targets=settings.targets.filter(n=>other.some(([a])=>a===n));
 const aTargets=settings.wanted.length?settings.wanted:sl.target?[sl.target]:[];
 const a=soulOutcome(pool,sl.lines,saved,aTargets);
 const b=soulOutcome(other,settings.lines,settings.locks,settings.targets);
 const summary=r=>r.message||`${pct(r.p)} per reroll · Reroll ${r.best.map(i=>esc(SOUL_LINES[i])).join(' or ')}${r.best.length>1?' (tied)':''}`;
 let diff='';if(a.p!=null&&b.p!=null){const d=(a.p-b.p)*100;diff=Math.abs(d)<1e-9?'Same next-roll odds.':`${d>0?'Item A':'Item B'} leads by ${Math.abs(d).toLocaleString('en-US',{maximumFractionDigits:6})} percentage points.`;}
 const opts='<option value="">(empty)</option>'+soulOptions(other.map(([n,w,r])=>[n,r,n,n,w]),settings.slot);
 box.innerHTML=`<details ${box.querySelector('details')?.open||settings.wanted.length?'open':''}><summary>Wanted stats for Item A (${settings.wanted.length} selected)</summary><p>Select any acceptable stats. Clear the checklist to use the single-target dropdown.</p><button type="button" data-clear-wanted="wanted"${settings.wanted.length?'':' disabled'}>Clear all</button><div data-wanted="wanted">${soulWantedOptions(pool,sl.slot,sl.lines,settings.wanted)}</div></details>
 <p><label><input type="checkbox" data-compare ${settings.compare?'checked':''}> Compare with another item</label></p>
 ${settings.compare?`<section><h3>Item B</h3><div class="soul-grid" role="group" aria-label="Item B lines"><span class="soul-lbl">Slot</span><select data-bslot aria-label="Item B slot">${slots.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select>${settings.lines.map((n,i)=>{const on=settings.locks.includes(i);return `<span class="soul-lbl">${esc(SOUL_LINES[i])}</span><select data-bline="${i}" aria-label="Item B ${esc(SOUL_LINES[i])}">${opts}</select><button type="button" class="lock-btn${on?' is-locked':''}" data-lock-toggle="${i}" aria-pressed="${on?'true':'false'}" aria-label="${on?'Unlock':'Lock'} ${SOUL_LINES[i]}" title="${on?'Locked: this line is left alone':'Unlocked: this line can be rerolled'}" ${n?'':'disabled'}>${LOCK_ICON[on?'closed':'open']}</button>`;}).join('')}</div>
 <details ${box.querySelector('[data-bdetails]')?.open||!settings.targets.length?'open':''} data-bdetails><summary>Wanted stats for Item B (${settings.targets.length} selected)</summary><button type="button" data-clear-wanted="targets"${settings.targets.length?'':' disabled'}>Clear all</button><div data-wanted="targets">${soulWantedOptions(other,settings.slot,settings.lines,settings.targets)}</div></details>
 <p class="muted">${soulRateNote(settings.slot,sl.className)}</p><h3>Next-roll comparison</h3><p>Item A (${esc(sl.slot)} · ${soulClassName(sl.className)}): ${summary(a)}</p><p>Item B (${esc(settings.slot)} · ${soulClassName(sl.className)}): ${summary(b)}</p><p>${diff}</p>${soulCostCompare(a,b,pool,sl,aTargets,saved,other,settings)}</section>`:''}`;
 box.onclick=e=>{const k=e.target.closest('[data-clear-wanted]')?.dataset.clearWanted;if(k!=='wanted'&&k!=='targets')return;settings[k]=[];save();renderSoul();box.querySelector(`[data-wanted="${k}"]`)?.closest('details')?.querySelector('summary')?.focus();};
 box.onchange=e=>{const x=e.target, group=x.closest('[data-wanted]');
 if(group)settings[group.dataset.wanted]=Array.from(group.querySelectorAll('input:checked'),c=>c.value);
 else if(x.matches('[data-compare]'))settings.compare=x.checked;
 else if(x.matches('[data-bslot]')){settings.slot=x.value;settings.lines=Array(6).fill('');settings.locks=[];settings.targets=[];}
 else if(x.matches('[data-bline]')){const i=+x.dataset.bline;settings.lines[i]=x.value;if(!x.value)settings.locks=settings.locks.filter(j=>j!==i);}
 else if(x.matches('[data-block]')){const i=+x.dataset.block;settings.locks=x.checked?[...settings.locks,i]:settings.locks.filter(j=>j!==i);}
 else return;
 const controls=Array.from(box.querySelectorAll('input,select')), index=controls.indexOf(x);save();renderSoul();if(!x.matches('[data-bslot]'))box.querySelectorAll('input,select')[index]?.focus();else box.querySelector('[data-bslot]')?.focus();
 };
 const bs=box.querySelector('[data-bslot]');if(bs)bs.value=settings.slot;
 box.querySelectorAll('[data-bline]').forEach((x,i)=>x.value=settings.lines[i]);
 return {settings,a,summary};
}

function soulAdviceMulti(a,sl,saved){
 const open=!!state.ui.soulAdviceOpen,title='Line advice — reroll '+a.best.map(i=>SOUL_LINES[i]).join(' or ');
 const rows=sl.lines.flatMap((n,i)=>n?[i]:[]).map(i=>{const n=sl.lines[i],best=a.best.includes(i);
  const status=saved.includes(i)?'Locked':a.candidates.includes(i)?(best?'Recommended':'Keep'):'Wanted';
  return '<tr class="'+(best?'best':'other')+'"><td>'+SOUL_LINES[i]+'</td><td>'+esc(soulLabel(sl.slot,n))+'</td><td>'+pct((a.wt.get(n)||0)/100)+'</td><td>'+status+'</td></tr>';}).join('');
 const table='<div class="scroll"><table><tr><th>Line</th><th>Stat on it</th><th>Chance of that stat</th><th>Advice</th></tr>'+rows+'</table></div>';
 const note='The next roll has the same odds on every eligible line. Rerolling the lowest-chance stat keeps higher-chance stats on the item for later rerolls.';
 return '<div class="soul-advice'+(open?' open':'')+'"><button type="button" id="sadvicetoggle" aria-expanded="'+open+'"><span>'+title+'</span><span class="soul-advice-hint">'+(open?'Hide other lines':'Show all lines')+'</span></button>'+table+'<p class="muted soul-advice-note">'+note+'</p></div>';
}
function renderSoul(){const pools=soulPools(),sl=state.soul,slots=Object.keys(pools);if(!pools[sl.slot])sl.slot=slots[0];
$('sslot').innerHTML=slots.map(s=>`<option>${esc(s)}</option>`).join('');$('sslot').value=sl.slot;
sl.className??='Gladiator';
let classBox=$('soul-class-box');
if(!classBox){classBox=document.createElement('div');classBox.id='soul-class-box';$('sslot').closest('label')?.before(classBox);if(!classBox.isConnected)$('sslot').before(classBox);}
const classFocused=classBox.contains(document.activeElement);
classBox.innerHTML=soulClassSelect(sl.className,'data-aclass')+`<p class="muted">${soulRateNote(sl.slot,sl.className)}</p>`;
const classInput=classBox.querySelector('select');if(classFocused)classInput.focus();
classInput.onchange=()=>{
 sl.className=classInput.value;
 const names=new Set(soulPoolFor(pools[sl.slot],sl.slot,sl.className).map(([n])=>n));
 const current=state.soulLocks?.[sl.slot];if(Array.isArray(current))state.soulLocks[sl.slot]=current.filter(i=>names.has(sl.lines[i]));
 if(state.soulUpgrades)state.soulUpgrades.wanted=state.soulUpgrades.wanted.filter(n=>names.has(n));
 renderSoul();save();
};
const pool=soulPoolFor(pools[sl.slot],sl.slot,sl.className),nm=pool.map(p=>p[0]),w=pool.map(p=>+p[1]),W=w.reduce((a,b)=>a+b,0),idx=n=>nm.indexOf(n);
if(idx(sl.target)<0)sl.target='';sl.lines=sl.lines.map(n=>idx(n)<0?'':n);
const opts='<option value="">(empty)</option>'+soulOptions(pool.map(([n,w,r])=>[n,r,n,n,w]),sl.slot);
$('starget').innerHTML='<option value="">Select a stat…</option>'+soulOptions(pool.map(([n,w,r])=>[n,r,n,n,w]),sl.slot);$('starget').value=sl.target;
for(let i=0;i<6;i++){$('sl'+i).innerHTML=opts;$('sl'+i).value=sl.lines[i];}
const ti=idx(sl.target);$('srange').textContent=ti>=0?`${pct(w[ti]/100)} to roll${pool[ti][2]?' · value '+pool[ti][2]:''}`:'';
const filled=[];sl.lines.forEach((n,i)=>{if(n)filled.push(i);});
const locks=state.soulLocks??=(Object.create(null));
const saved=Object.hasOwn(locks,sl.slot)&&Array.isArray(locks[sl.slot])?locks[sl.slot]:[];
const eligible=filled.filter(i=>!saved.includes(i));
$('slocks').innerHTML=[0,1,2,3,4,5].map(i=>{const on=saved.includes(i);return `<button type="button" class="lock-btn${on?' is-locked':''}" data-lock="${i}" aria-pressed="${on}" aria-label="${on?'Unlock':'Lock'} ${SOUL_LINES[i]}" title="${on?'Locked: this line is left alone':'Unlocked: this line can be rerolled'}" ${sl.lines[i]||on?'':'disabled'}>${LOCK_ICON[on?'closed':'open']}</button>`;}).join('');
$('slocks').querySelectorAll('button').forEach(b=>b.onclick=()=>{const i=+b.dataset.lock;Object.defineProperty(locks,sl.slot,{value:saved.includes(i)?saved.filter(j=>j!==i):[...saved,i],writable:true,enumerable:true,configurable:true});save();renderSoul();$('slocks').querySelector(`[data-lock="${i}"]`)?.focus();});
$('sline').disabled = eligible.length === 0;
$('sline').innerHTML=soulOptions(eligible.map(i=>[sl.lines[i],pool[idx(sl.lines[i])][2],String(i),SOUL_LINES[i]+': '+sl.lines[i]]),sl.slot);
if(!eligible.includes(+sl.reroll))sl.reroll=eligible[0]??-1;$('sline').value=String(sl.reroll);
$('sline').classList.remove('soul-good','soul-worse');$('sadvice').classList.remove('soul-good','soul-worse');$('sadvice').textContent='';
const out=$('sresult'),warn=m=>{out.innerHTML=`<p class="warn">${m}</p>`;$('sadvice').textContent='';};

soulCostPanel();if(!$('soul-upgrades')){const panel=document.createElement('div');panel.id='soul-upgrades';($('soul-cost')||out).before(panel);}
const multi=renderSoulComparison(pools,sl,saved);
$('starget').disabled=multi.settings.wanted.length>0;
if(multi.settings.wanted.length){
 $('srange').textContent='';const {a,summary}=multi;
 if(a.message)return warn(a.message);
 for(const id of ['sline'])$(id).classList.add(a.candidates.includes(+sl.reroll)?'soul-good':'soul-worse');
 out.innerHTML=`<p class="big">${summary(a)}</p><p>Recommended: reroll <strong>${a.best.map(i=>SOUL_LINES[i]).join(' or ')}</strong>. Can roll: ${esc(a.hits.map(([n])=>soulLabel(sl.slot,n)).join(', '))}</p>${soulAdviceMulti(a,sl,saved)}${soulCostBlock(pool,sl.lines,saved,multi.settings.wanted)}`;
 return;
}
if(ti<0)return warn('Select the stat you want.');if(!filled.length)return warn('Enter at least one line.');
const stats=filled.map(i=>idx(sl.lines[i])),dup=stats.find((s,k)=>stats.indexOf(s)!==k);if(dup!==undefined)return warn(`${esc(soulLabel(sl.slot,nm[dup]))} is on two lines. A stat can only appear once on an item.`);
const have=filled.findIndex(i=>idx(sl.lines[i])===ti);if(have>=0)return out.innerHTML=`<p class="ok big">Already done: ${esc(soulLabel(sl.slot,sl.target))} is on ${SOUL_LINES[filled[have]]}.</p>`;
if(!eligible.length)return warn('All filled lines are locked. Unlock a line to compare reroll strategies.');
const allowed=eligible.map(i=>filled.indexOf(i));
const wt=w[ti],excl=stats.reduce((s,i)=>s+w[i],0),p=(window.__soulV9?window.__soulV9.single(pool,stats,ti):wt/(W-excl)),n=filled.length,pos=filled.indexOf(+sl.reroll);
const need=q=>Math.ceil(Math.log(1-q)/Math.log(1-p)),lowPos=allowed.reduce((b,k)=>w[stats[k]]<w[stats[b]]-1e-12?k:b,allowed[0]);
const recommended=Math.abs(w[stats[pos]]-w[stats[lowPos]])<1e-12;
for(const id of ['sline'])$(id).classList.add(recommended?'soul-good':'soul-worse');
const others=[...Array(w.length).keys()].filter(i=>i!==ti).sort((a,b)=>w[b]-w[a]);
const bestRows=[];for(let k=Math.max(1,3);k<=6;k++){const bb=(window.__soulV9&&window.__soulV9.best?window.__soulV9.best(pool,ti,k):null),top=bb?bb.top:others.slice(0,k),ex=top.reduce((s,i)=>s+w[i],0),pb=bb?bb.p:wt/(W-ex);bestRows.push(`<tr${k===n?' class="best"':''}><td>${k} lines${k===n?' (yours)':''}</td><td>${esc(top.map(i=>soulLabel(sl.slot,nm[i])).join(', '))}</td><td>${pct(pb)}</td><td>${fmt(Math.round(1/pb*100)/100)}</td></tr>`);}
const sims=[['Reroll the selected line every time','fixed'],['Always reroll the line with your lowest-chance stat','low']].map(([lab,pol])=>{const s=soulSim(w,stats,ti,pol,pos,12000,allowed);return `<tr><td>${lab}</td><td>${fmt(Math.round(s.mean*10)/10)}</td><td>${s.median}</td><td>${s.p90}</td><td>${s.p99}</td></tr>`;});
const lineRows=filled.map((li,k)=>{const best=allowed.includes(k)&&Math.abs(w[stats[k]]-w[stats[lowPos]])<1e-12;return `<tr class="${best?'best':'other'}"><td>${SOUL_LINES[li]}</td><td>${esc(soulLabel(sl.slot,nm[stats[k]]))}</td><td>${pct(w[stats[k]]/100)}</td><td>${saved.includes(li)?'Locked':best?'Recommended':'Keep'}</td></tr>`;}).join('');
const bestN=(window.__soulV9&&window.__soulV9.best?window.__soulV9.best(pool,ti,n).p:wt/(W-others.slice(0,n).reduce((s,i)=>s+w[i],0)));
out.innerHTML=`<p class="big">${pct(p)} per reroll</p><p class="sub">Expected ${fmt(Math.round(1/p*10)/10)} rerolls (Sync Stones or fodder items) if the odds never changed · 50% within ${need(0.5)}, 90% within ${need(0.9)}, 99% within ${need(0.99)} rerolls</p>
<p class="muted">Recommended: reroll <strong>${SOUL_LINES[filled[lowPos]]}</strong> (${esc(soulLabel(sl.slot,nm[stats[lowPos]]))}, ${pct(w[stats[lowPos]]/100)}). ${esc(soulLabel(sl.slot,sl.target))}: ${fmt(wt)} of the ${fmt(W)} pool, raised to ${fmt(Math.round(p*W*1000)/1000)} because the chance of lines already on the item is shared with other options of the same kind. Best possible with ${n} line${n>1?'s':''}: ${pct(bestN)} per reroll.</p>
<div class="soul-advice${state.ui.soulAdviceOpen?' open':''}"><button type="button" id="sadvicetoggle" aria-expanded="${state.ui.soulAdviceOpen?'true':'false'}"><span>Line advice — reroll ${SOUL_LINES[filled[lowPos]]}</span><span class="soul-advice-hint">${state.ui.soulAdviceOpen?'Hide other lines':'Show all lines'}</span></button><div class="scroll"><table><tr><th>Line</th><th>Stat on it</th><th>Chance of that stat</th><th>Advice</th></tr>${lineRows}</table></div><p class="muted soul-advice-note">The next roll has the same odds on every unlocked line. Rerolling a low-chance stat keeps higher-chance stats available for later rerolls.</p></div>
${soulCostBlock(pool,sl.lines,saved,[sl.target])}<h3>Realistic number of rerolls (simulated)</h3><div class="scroll"><table><tr><th>Strategy</th><th>Average</th><th>Median</th><th>90% done by</th><th>99% done by</th></tr>${sims.join('')}</table></div><p class="muted">12,000 simulated runs. The odds change after each failed reroll because the stat on the rerolled line changes, which is why this differs a little from the simple estimate above.</p>
<h3>Best case by number of lines</h3><div class="scroll"><table><tr><th>Lines filled</th><th>Best stats to keep on them</th><th>Chance per reroll</th><th>Expected rerolls</th></tr>${bestRows.join('')}</table></div><p class="muted">Best case assumes your lines hold the highest-chance stats other than the one you want. Only lines of the same kind as the wanted option (stat, or skill/passive) help, because a line’s chance is shared only within its own kind.</p>`;}
$('sresult').addEventListener('click',e=>{if(!e.target.closest('#sadvicetoggle'))return;state.ui.soulAdviceOpen=!state.ui.soulAdviceOpen;save();renderSoul();$('sadvicetoggle')?.focus();});
$('pSoul').addEventListener('click',e=>{const b=e.target.closest('[data-lock-toggle]');if(!b||b.disabled)return;const i=+b.dataset.lockToggle,st=state.soulUpgrades;if(!st||!st.lines[i])return;st.locks=st.locks.includes(i)?st.locks.filter(j=>j!==i):[...st.locks,i];save();renderSoul();document.querySelector('[data-lock-toggle="'+i+'"]')?.focus();});
$('scstones').oninput=()=>{state.ui.syncStones=$('scstones').value;save();renderSoul();};
$('scfodder').oninput=()=>{state.ui.fodderPrice=$('scfodder').value;save();renderSoul();};
$('scitem').onchange=()=>{state.ui.fodderSrc=$('scitem').value;save();renderSoul();};
$('scfetch').onclick=async()=>{const b=$('scfetch');b.disabled=true;await refreshPrices(typeof matRows==='function'?matRows().map(r=>r[0]):[],m=>$('scstatus').textContent=m);b.disabled=false;if(state.refresh[server]?.ok)$('scstatus').textContent='Prices updated.';renderSoul();};
function setSoul(k,v){state.soul[k]=v;save();renderSoul();}
$('sslot').onchange=()=>{state.soul.slot=$('sslot').value;if(state.soulUpgrades)state.soulUpgrades.wanted=[];state.soul.target='';state.soul.lines=['','','','','',''];save();renderSoul();};
$('starget').onchange=()=>setSoul('target',$('starget').value);$('sline').onchange=()=>setSoul('reroll',+$('sline').value);
for(let i=0;i<6;i++)$('sl'+i).onchange=()=>{state.soul.lines[i]=$('sl'+i).value;save();renderSoul();};
const missingSoulSlots=['Helm','Shoulders','Chest'];
let poolDraft=[],poolSlot='',poolDirty=false,poolNew=[];
function poolChoices(){return [...new Set([...Object.keys(soulPools()),...missingSoulSlots,...poolNew])];}
function poolStatus(){const sum=poolDraft.reduce((a,[,w])=>a+(Number(String(w).trim().replace(/\s*%$/,'').replace(',','.'))||0),0);$('stotal').textContent=`${poolDraft.length} lines · ${+sum.toFixed(6)}% total (target: 100%)`;}
function poolRows(){
 $('spool').innerHTML=poolDraft.map(([n,w,r],i)=>`<tr><td><input aria-label="Stat name, row ${i+1}" data-cell="0" value="${esc(n)}" style="width:100%"></td><td><input aria-label="Chance, row ${i+1}" data-cell="1" type="text" inputmode="decimal" value="${esc(String(w))}" style="width:7em"></td><td><input aria-label="Roll range, row ${i+1}" data-cell="2" value="${esc(r)}" placeholder="e.g. Lv. +1" style="width:100%"></td><td><button type="button" data-remove="${i}" aria-label="Remove row ${i+1}">Remove</button></td></tr>`).join('');poolStatus();
}
function syncSoulEditor(n=poolSlot||state.soul.slot){
 const choices=poolChoices();poolSlot=choices.includes(n)?n:choices[0];$('sname').innerHTML=choices.map(k=>`<option value="${esc(k)}">${esc(k)}${Object.hasOwn(soulPools(),k)?'':' — no pool yet'}</option>`).join('');$('sname').value=poolSlot;
 const rows=Object.hasOwn(soulPools(),poolSlot)?soulPools()[poolSlot]:null;
 poolDraft=rows?rows.map(([a,b,c])=>[a,String(b),c||'']):[];poolDirty=false;
 $('spoolhint').textContent=rows?'Edit the rows below and save to apply your changes.':'No roll rates are recorded for this slot. Add a complete pool to enable it in Soulbind Odds.';
 $('smsg').textContent='';$('sdel').disabled=!Object.hasOwn(state.soulPools,poolSlot);poolRows();
}
$('sname').onchange=()=>{const n=$('sname').value;if(poolDirty&&!confirm('Discard unsaved pool edits?')){$('sname').value=poolSlot;return;}syncSoulEditor(n);};
$('snew').onclick=()=>{if(poolDirty&&!confirm('Discard unsaved pool edits?'))return;const n=prompt('New equipment slot name')?.trim();if(!n)return;const match=poolChoices().find(k=>k.toLowerCase()===n.toLowerCase());if(!match){if(Object.hasOwn(Object.prototype,n)){$('smsg').textContent='Choose a different slot name.';return;}poolNew.push(n);}syncSoulEditor(match||n);};
$('spool').oninput=e=>{const x=e.target;if(!x.matches('[data-cell]'))return;poolDraft[x.closest('tr').sectionRowIndex][+x.dataset.cell]=x.value;poolDirty=true;poolStatus();};
$('spool').onclick=e=>{const x=e.target.closest('[data-remove]');if(!x)return;poolDraft.splice(+x.dataset.remove,1);poolDirty=true;poolRows();};
$('sadd').onclick=()=>{poolDraft.push(['','','']);poolDirty=true;poolRows();$('spool').lastElementChild?.querySelector('input')?.focus();};
$('ssave').onclick=()=>{const msg=$('smsg'),seen=new Set(),rows=[];for(const [i,[raw,p,r]] of poolDraft.entries()){const n=raw.trim(),k=n.toLowerCase(),v=p.trim().replace(/\s*%$/,'').replace(',','.');const w=Number(v);if(!n||seen.has(k)||!/^\d*(?:\.\d+)?$/.test(v)||!Number.isFinite(w)||w<=0||w>100){msg.textContent=`Check row ${i+1}: use a unique stat name and a chance above 0 and at most 100.`;return;}seen.add(k);rows.push([n,w,r.trim()]);}if(rows.length<7){msg.textContent='Add at least 7 stats before saving.';return;}const total=rows.reduce((a,[,w])=>a+w,0);if(Math.abs(total-100)>0.05){msg.textContent=`The rates total ${+total.toFixed(6)}%. Adjust them to 100% before saving.`;return;}Object.defineProperty(state.soulPools,poolSlot,{value:rows,enumerable:true,writable:true,configurable:true});save();syncSoulEditor();msg.textContent='Pool saved.';};
$('sdel').onclick=()=>{if(!Object.hasOwn(state.soulPools,poolSlot)||!confirm('Remove the custom pool for '+poolSlot+'?'))return;delete state.soulPools[poolSlot];save();syncSoulEditor();$('smsg').textContent='Custom pool removed.';};
