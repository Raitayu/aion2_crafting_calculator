const CHAR_SLOTS=[['MainHand','Weapon','Main hand'],['SubHand','Guard','Off hand'],['Helmet','Helm','Helm'],['Shoulder','Shoulders','Shoulders'],['Torso','Chest','Chest'],['Pants','Pants','Pants'],['Gloves','Gloves','Gloves'],['Boots','Boots','Boots'],['Cape','Cloak','Cloak'],['Necklace','Necklace','Necklace'],['Earring1','Earring','Earring 1'],['Earring2','Earring','Earring 2'],['Ring1','Rings','Ring 1'],['Ring2','Rings','Ring 2'],['Bracelet1',null,'Bracelet 1'],['Bracelet2',null,'Bracelet 2'],['Belt',null,'Belt']];
const CHAR_GRADE={Common:'#f4f6fa',Special:'#5fd678',Legend:'#52a5ff',Unique:'#f8d03e',Heroic:'#ff5f5f',Mythic:'#bb78ff'};
function charParseLink(t){const m=String(t||'').match(/characters\/(\d{4})\/([^?#\s]+)/);if(!m)return null;let id=m[2];try{id=decodeURIComponent(id);if(/%3D|%2F/i.test(id))id=decodeURIComponent(id);}catch(e){}
 const r=(String(t).match(/[?&]region=(\w+)/)||[])[1]||'eu';return{serverId:m[1],characterId:id,region:r.toLowerCase()};}
async function charGet(path,params){let r;try{const u=new URL('/api/character/'+path,location.href);u.search=new URLSearchParams(params);r=await fetch(u,{signal:AbortSignal.timeout(25000)});}
 catch(e){throw Error('Could not reach the planner program. Character lookup needs the planner (the .exe or Start Calculator.bat), not a plain HTML file.');}
 let o=null;try{o=await r.json();}catch(e){}if(!r.ok)throw Error(o&&o.error?o.error:'The planner program answered HTTP '+r.status+'. If you just updated, make sure the new planner program is running.');return o;}
function charStatus(h,cls){const el=$('cstatus');if(el){el.className=cls||'muted';el.innerHTML=h;}}
function charPlain(h){return String(h||'').replace(/<[^>]*>/g,'');}
function charSelectOptions(){const sel=$('cserver');if(!sel||sel.dataset.ready)return;sel.dataset.ready='1';
 sel.innerHTML='<option value="">Any EU server</option>'+DATA.servers.map(x=>`<option value="${x.id-10000}">${esc(x.name)} (${esc(x.faction)})</option>`).join('');
 const cur=DATA.servers.find(x=>String(x.id)===String(server));if(cur)sel.value=String(cur.id-10000);}
async function charLookup(){const name=$('cname').value.trim();if(!name)return charStatus('Enter a character name.','warn');
 charStatus('Searching…');$('clookup').disabled=true;
 try{const o=await charGet('search',{keyword:name,region:'eu'});const sid=$('cserver').value;
  let hits=(o.list||[]).filter(c=>charPlain(c.name).toLowerCase()===name.toLowerCase()&&(!sid||String(c.serverId)===sid));
  if(!hits.length)return charStatus(sid?'No character with that exact name on this server. Try "Any EU server".':'No character with that exact name was found on the EU servers.','warn');
  if(hits.length>1){const box=$('cresult');box.innerHTML='<p>Several characters share that name. Pick one:</p>'+hits.map((c,i)=>`<button type="button" data-cpick="${i}">${esc(charPlain(c.name))} · ${esc(c.serverName||c.serverId)} · Lv ${esc(c.level??'?')}</button> `).join('');
   box.querySelectorAll('[data-cpick]').forEach(b=>b.onclick=()=>charLoad({serverId:String(hits[+b.dataset.cpick].serverId),characterId:decodeURIComponent(hits[+b.dataset.cpick].characterId),region:'eu'}));return charStatus('Pick a character below.');}
  await charLoad({serverId:String(hits[0].serverId),characterId:decodeURIComponent(hits[0].characterId),region:'eu'});
 }catch(e){charStatus(esc(e.message),'bad');}finally{$('clookup').disabled=false;}}
async function charLoad(ids){if(ids.region!=='eu')return charStatus('Only EU characters are supported.','warn');
 const p={characterId:ids.characterId,serverId:ids.serverId,region:'eu'};['clookup','cload','crefresh'].forEach(i=>{if($(i))$(i).disabled=true;});
 try{charStatus('Loading profile…');const info=await charGet('info',p);charStatus('Loading equipment…');const eq=await charGet('equipment',p);
  const list=(eq.equipment?.equipmentList||[]).filter(e=>e.slotPos<=19);const items={};let done=0,failed=0,next=0;
  const worker=async()=>{while(next<list.length){const e=list[next++];try{items[e.slotPos]=await charGet('equipment/item',{...p,id:e.id,enchantLevel:(e.enchantLevel||0)+(e.exceedLevel||0),slotPos:e.slotPos});}catch(x){failed++;items[e.slotPos]={error:x.message};}done++;charStatus('Loading items '+done+'/'+list.length+'…');}};
  await Promise.all([worker(),worker(),worker()]);
  state.char={ids,at:Date.now(),profile:info.profile,attrs:info.stat?.statList||[],equipment:list,items};save();renderChar();
  charStatus(failed?'Loaded with '+failed+' item'+(failed>1?'s':'')+' missing. Use Refresh to retry.':'Loaded.',failed?'warn':'ok');
 }catch(e){charStatus(esc(e.message),'bad');}finally{['clookup','cload','crefresh'].forEach(i=>{if($(i))$(i).disabled=false;});}}
function charOpenInSoulbind(slotPos){const c=state.char,it=c?.items?.[slotPos],eq=c?.equipment.find(e=>String(e.slotPos)===String(slotPos));if(!it||it.error||!eq)return;
 const row=CHAR_SLOTS.find(r=>r[0]===eq.slotPosName),slot=row&&row[1];if(!slot)return;
 const pools=soulPools();if(!pools[slot])return charStatus('This calculator has no Soulbind pool for '+esc(slot)+'.','warn');
 const classes=['Gladiator',...Object.keys(SOUL_CLASSES)],cls=c.profile?.className;state.soul.slot=slot;if(classes.includes(cls))state.soul.className=cls;
 const names=new Set(soulPoolFor(pools[slot],slot,state.soul.className).map(p=>p[0])),all=charLines(it).map(s=>s.name),ok=all.filter(n=>names.has(n)).slice(0,6);
 state.soul.lines=[...ok,...Array(6-ok.length).fill('')];state.soul.target='';(state.soulLocks??=Object.create(null))[slot]=[];
 save();showTab('S');renderSoul();const miss=all.filter(n=>!names.has(n));
 if(miss.length)setTimeout(()=>{$('sadvice').textContent='Not in this pool and skipped: '+miss.join(', ');},0);}
function charLines(it){const st=(it.subStats||[]).map(s=>({name:s.name,value:s.value})),sk=(it.subSkills||[]).map(k=>typeof k==='string'?{name:k,value:'+1'}:{name:k.name,value:'+'+String(k.level??k.value??1).replace(/^\+/,'')}).filter(k=>k.name);return [...st,...sk];}
