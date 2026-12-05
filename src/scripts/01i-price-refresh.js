function renderRefresh(){const r=state.refresh[server];let h;if(!r)h='<span class="muted">No refresh attempted yet for this server. Prices come from the bundled snapshot (Quai only), manual entry or imports.</span>';
else if(r.pending)h='⏳ Refreshing…'+(r.lastSuccess?`<br><span class="muted">Last successful refresh: ${esc(dt(r.lastSuccess))}</span>`:'');
else{const c=r.counts||{};h=r.ok?`<span class="ok">✔ Last refresh succeeded</span> · ${esc(dt(r.lastAttempt))}<br><span class="muted">Updated ${c.updated??0}, unlisted ${c.unlisted??0}, not found ${c.missing??0}. Newest price capture in this snapshot: ${esc(r.apiCaptured?dt(r.apiCaptured):'unknown')}.${c.missing?' Not found: '+esc((c.names||[]).join(', ')):''}</span>`:`<span class="bad">✖ Latest refresh failed</span> · ${esc(dt(r.lastAttempt))}<br><span class="muted">${esc(r.message||'Unknown error')}. Existing prices were kept. Last successful refresh: ${r.lastSuccess?esc(dt(r.lastSuccess)):'never'}.</span>`;}
$('refresh').innerHTML=h;$('krefresh').innerHTML=h;if($('mrefresh'))$('mrefresh').innerHTML=h;}
function required(scope,f){return [...new Set([E,...(scope==='all'?Object.keys(pack.families):[f]).flatMap(s=>names(s))])];}
/* ---- Price pipeline: the Questlog fetch (server and World Market, with retry) and ONE applySnapshot. ----
   Script 32 supplies window.__histRecord (price history); without it nothing is saved there. */
const isW = s => /^W\d+$/.test(String(s));
const qlId = sid => { const s = String(sid); if (isW(s)) return +s.slice(1); if (/^1[12]3\d\d$/.test(s)) return +s - 10000; return null; };
const worldFor = sid => /^113\d\d$/.test(String(sid)) ? { key: 'W63', q: 63 } : /^123\d\d$/.test(String(sid)) ? { key: 'W73', q: 73 } : null;
const QL_ITEMS_KEY='ql_items_v2',QL_ITEMS_TTL=24*3600e3;
async function qlLoadItems(request) {
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(QL_ITEMS_KEY)); } catch { }
  if (cached && Array.isArray(cached.items) && Date.now() - cached.at < QL_ITEMS_TTL) return cached.items;
  try {
    const o = await request(new URL('/api/questlog/items', location.href)), rows = o && o.result && o.result.data;
    if (!Array.isArray(rows) || !rows.length) throw Error('Invalid Questlog item list');
    const items = rows.filter(r => r && r.id != null && r.name).map(r => [r.id, r.name, r.mainCategory || '', r.subCategory || '']);
    try { localStorage.setItem(QL_ITEMS_KEY, JSON.stringify({ at: Date.now(), items })); } catch { }
    return items;
  } catch (e) { if (cached && Array.isArray(cached.items)) return cached.items; throw e; }
}
async function qlGetListings(request, q) {
  const u = new URL('/api/questlog', location.href); u.search = new URLSearchParams({ serverId: String(q) });
  const o = await request(u), rows = o && o.result && o.result.data;
  if (!Array.isArray(rows)) throw Error('Invalid Questlog response');
  return rows;
}
function qlBuildRows(names, rows) {
  const listed = new Map(rows.map(r => [+r.itemId, r])), byName = new Map(), out = [], now = new Date().toISOString();
  for (const [id, name] of names) { if (!byName.has(name)) byName.set(name, []); byName.get(name).push(+id); }
  for (const [name, ids] of byName) {
    const have = catalog.get(name), wantKey = have && have.item_key != null ? +have.item_key : null;
    const id = wantKey != null && ids.includes(wantKey) ? wantKey : (ids.find(i => listed.has(i)) ?? ids[0]);
    if (!have) catalog.set(name, { name, item_key: id });
    const r = listed.get(id);
    out.push(r ? { item_key: id, name, price: r.minPrice, listed: r.listings > 0 && valid(r.minPrice), captured_at: r.updatedAt, listings: r.listings }
               : { item_key: id, name, price: null, listed: false, captured_at: now, listings: 0 });
  }
  return out;
}
const QL_TRIES=4,QL_WAIT=800,qlSleep=ms=>new Promise(r=>setTimeout(r,ms)),qlRetryable=e=>{const m=String(e&&e.message||e),n=e&&e.name;return n==='TimeoutError'||n==='AbortError'||n==='TypeError'||/^HTTP (5\d\d|429|408)/.test(m)||/failed to fetch|network|timeout|timed out|load failed/i.test(m);};
function qlRetry(request){return async function(){let last;for(let a=0;a<QL_TRIES;a++){try{return await request.apply(this,arguments);}catch(e){last=e;if(!qlRetryable(e)||a===QL_TRIES-1)break;console.warn('Price request failed ('+(e&&e.message||e)+'), retry '+(a+1)+' of '+(QL_TRIES-1));await qlSleep(QL_WAIT*Math.pow(2,a));}}throw last;};}
async function fetchSnapshot(sid,request,progress){
  const q=qlId(sid);
  if(q==null)throw Error('Only the EU servers and World Markets are supported (prices come from Questlog)');
  const req=qlRetry(request);
  progress(0);
  const names=await qlLoadItems(req);
  const out=qlBuildRows(names,await qlGetListings(req,q));
  out.__ql=true;
  const w=worldFor(sid);
  if(w){try{out.__world={sid:w.key,items:qlBuildRows(names,await qlGetListings(req,w.q))};}catch(e){out.__worldErr=e.message;}}
  return out;
}
function applySnapshot(items,wanted,sid){
  const asked=Array.isArray(wanted)?wanted:[],okp=p=>p!=null&&Number.isFinite(+p)&&+p>0;
  const before=state.caches[sid]||{},old={};
  for(const n of asked){const e=before[n];if(e)old[n]={price:e.price,seen:e.seen,lastPrice:e.lastPrice,lastSeen:e.lastSeen,manual:/manual/i.test(String(e.label||''))};}
  /* A Questlog snapshot covers every item, so every item is stored. Amplify Stone prices are always stored too. */
  let names=items&&items.__ql?items.map(i=>i.name):wanted;
  try{const extra=items.filter(i=>i&&/^Amplify Stone/i.test(i.name||'')&&!/Bound|Fragment/i.test(i.name)).map(i=>i.name);names=Array.from(new Set([].concat(names||[],extra)));}catch(e){}
  const r=applyPrices(items,names,sid),now=new Date().toISOString(),after=state.caches[sid]||{};
  const prevOk=state.refresh&&state.refresh[sid]&&state.refresh[sid].lastSuccess||null;
  for(const n of asked){const e=after[n],o=old[n];if(!e)continue;if(okp(e.price)){e.seen=now;delete e.lastPrice;delete e.lastSeen;}else if(o){if(okp(o.price)&&!o.manual){e.lastPrice=+o.price;e.lastSeen=o.seen||prevOk;}else if(okp(o.lastPrice)){e.lastPrice=+o.lastPrice;e.lastSeen=o.lastSeen;}}}
  if(items&&items.__world){try{applyPrices(items.__world.items,items.__world.items.map(i=>i.name),items.__world.sid);window.__qlWorldErr=null;}catch(e){window.__qlWorldErr=e.message;}}else if(items&&items.__worldErr)window.__qlWorldErr=items.__worldErr;
  try{if(window.__histRecord)window.__histRecord(items,asked,sid);}catch(e){console.error(e);}
  return r;
}
function applyPrices(items,wanted,sid){const byKey=new Map(items.map(i=>[+i.item_key,i])),byName=new Map(items.map(i=>[i.name,i])),target=state.caches[sid]||(state.caches[sid]={});let updated=0,unlisted=0,newest='';const missing=[];for(const name of wanted){const key=catalog.get(name)?.item_key,i=byKey.get(+key)||byName.get(name);if(!i){target[name]={price:null,label:'Not found in snapshot'};missing.push(name);}else{{const old=target[name];target[name]=normalize(i);if(old&&!/manual/i.test(String(old.label||''))){const np=target[name].price,op=old.price;if(valid(np)&&valid(op)&&+np!==+op){target[name].prev=+op;}else if(valid(old.prev))target[name].prev=+old.prev;}target[name].price==null?unlisted++:updated++;}if(i.captured_at&&String(i.captured_at)>newest)newest=String(i.captured_at);}}for(const i of items)catalog.set(i.name,{name:i.name,item_key:i.item_key});try{(state.fodder??={})[sid]=fodderStats(items);}catch(e){}return{updated,unlisted,missing,newest};}
$('quit').onclick=async()=>{if(!confirm('Stop the calculator program? Your saved data is kept.'))return;try{await fetch('/api/quit',{method:'POST'});document.body.innerHTML='<p style="padding:30px">The calculator has stopped. You can close this tab.</p>';}catch(e){$('status').textContent='Could not stop: '+e.message;}};
async function refreshPrices(wanted,say){const sid=server,prev=state.refresh[sid]||{},btns=[$('fetch'),$('kfetch'),$('mfetch')];btns.forEach(b=>b.disabled=true);$('server').disabled=true;state.refresh[sid]={...prev,pending:true};renderRefresh();try{const items=await fetchSnapshot(sid,async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok){let message='HTTP '+r.status;try{message+=': '+(await r.json()).error;}catch{}throw Error(message);}return r.json();},offset=>say('Downloading: '+offset+' records…'));const r=applySnapshot(items,wanted,sid),now=new Date().toISOString();state.refresh[sid]={ok:true,lastAttempt:now,lastSuccess:now,apiCaptured:r.newest,counts:{updated:r.updated,unlisted:r.unlisted,missing:r.missing.length,names:r.missing}};save();render();if(!$('pOwned').hidden)renderOwned();if(!$('pMat').hidden)renderMat();if(!$('pCook').hidden)renderCook();say(`Updated ${r.updated}; unlisted ${r.unlisted}; missing ${r.missing.length}.`);}catch(e){state.refresh[sid]={...prev,pending:false,ok:false,lastAttempt:new Date().toISOString(),message:e.message};save();renderRefresh();say('Refresh failed; existing prices retained. '+e.message);}finally{btns.forEach(b=>b.disabled=false);$('server').disabled=false;}}
$('fetch').onclick=()=>refreshPrices(required($('scope').value,$('family').value),m=>$('status').textContent=m);
$('kfetch').onclick=()=>refreshPrices(cookingNames(),m=>$('kstatus').textContent=m);
function renderCrafts(){const el=$('ctable'),rec=state.crafts[server];if(!rec){$('cmodel').textContent='';$('csummary').innerHTML='';el.innerHTML='<p class="muted">Nothing fetched yet for this server. Click “Fetch crafting costs”.</p>';return;}
const m=rec.data.model||{};$('cmodel').innerHTML=`Server ${esc(String(rec.data.server_id??server))} · model: mastery ${esc(String(m.mastery??'?'))}, carry ${esc(String(m.carry_hours??'?'))} h, algorithm v${esc(String(m.algorithm_version??'?'))} · prices captured ${esc(dt(rec.data.captured_at))} · fetched ${esc(dt(rec.fetchedAt))}`;
const keep=1-Math.max(0,+state.ui.fee||0)/100-Math.max(0,+state.ui.reg||0)/100,cat=$('ccat').value,all=rec.data.targets.map(t=>{const cost=valid(t.cost)?+t.cost:null,mp=valid(t.market_price)?+t.market_price:null,diff=cost!=null&&mp!=null?mp-cost:null;return{t,cost,mp,diff,margin:diff!=null&&cost>0?diff/cost*100:null,profit:cost!=null&&mp!=null?mp*keep-cost:null};});
const known=new Set(GROUPS.map(g=>g[0])),groups=[...GROUPS,...(all.some(r=>!known.has(r.t.category))?[['__other','Other']]:[])];
const mode=$('csort').value,by=key=>(a,b)=>(b[key]??-Infinity)-(a[key]??-Infinity),sorter=mode==='saving'?by('diff'):mode==='margin'?by('margin'):mode==='profit'?by('profit'):(a,b)=>String(a.t.name).localeCompare(String(b.t.name));
const shown=[];let html='<table><tr><th>Item</th><th>Craft cost (expected)</th><th>If inputs bought at market</th><th>Market price</th><th>Cheaper</th><th>Margin</th><th>Difference</th><th>Profit after fees</th><th>Expected crafts per tier</th><th>Listings</th></tr>';
for(const [key,label] of groups){if(cat!=='All'&&cat!==key)continue;const rows=all.filter(r=>key==='__other'?!known.has(r.t.category):r.t.category===key).sort(sorter);if(!rows.length)continue;shown.push(...rows);html+=`<tr><td class="grp" colspan="10">${esc(label)} (${rows.length})</td></tr>`+rows.map(({t,cost,mp,diff,margin,profit})=>{const v=diff==null?(mp==null?'No listings':'–'):diff>0.5?'<span class="ok">Craft</span>':diff<-0.5?'<span class="warn">Buy</span>':'Even',mg=margin==null?'–':`<span class="${diff>0.5?'ok':diff<-0.5?'warn':''}">${fmt(Math.round(margin*10)/10)}%</span>`,d=diff==null?'–':(diff>0.5?'Craft saves ':diff<-0.5?'Buy saves ':'')+fmt(Math.abs(diff)),pf=profit==null?'–':`<span class="${profit>0.5?'ok':profit<-0.5?'bad':''}">${profit>0.5?'+':''}${fmt(Math.round(profit))}</span>`,att=Array.isArray(t.attempts)?t.attempts.map(x=>fmt(+x)).join(' / '):'–',warn=+t.missing>0?` <span class="warn">⚠ ${+t.missing} input(s) without a price</span>`:'',own=state.inv[t.name]?` <span class="muted">· you own ${fmt(state.inv[t.name])}</span>`:'';return `<tr><td>${esc(t.name??'?')}${own}${warn}</td><td>${cost==null?'–':fmt(cost)}</td><td>${valid(t.cost_market)?fmt(+t.cost_market):'–'}</td><td>${mp==null?'–':fmt(mp)}</td><td>${v}</td><td>${mg}</td><td>${d}</td><td>${pf}</td><td>${att}</td><td>${t.listings??'–'}</td></tr>`;}).join('');}
const nc=shown.filter(r=>r.diff!=null&&r.diff>0.5).length,nb=shown.filter(r=>r.diff!=null&&r.diff<-0.5).length,nn=shown.filter(r=>r.diff==null).length,np=shown.filter(r=>r.profit!=null&&r.profit>0.5).length;$('csummary').innerHTML=`<p><b>${shown.length}</b> items · crafting is cheaper for <span class="ok"><b>${nc}</b></span> · buying is cheaper for <span class="warn"><b>${nb}</b></span> · profitable to craft and sell after fees for <span class="ok"><b>${np}</b></span> · no market listing for <b>${nn}</b></p>`;el.innerHTML=html+'</table>';}
$('cfetch').onclick=async()=>{const b=$('cfetch'),sid=server;b.disabled=true;$('cstatus').textContent='Fetching crafting costs…';try{const u=(()=>{throw Error('Only the EU servers and World Markets are supported (prices come from Questlog)');})();u.search=new URLSearchParams({sort:'name',order:'asc',server:sid});const r=await fetch(u,{signal:AbortSignal.timeout(25000)});let o=null;try{o=await r.json();}catch{}if(!r.ok)throw Error('HTTP '+r.status+(o&&o.error?': '+o.error:''));if(!o||!Array.isArray(o.targets))throw Error('Unexpected response');state.crafts[sid]={fetchedAt:new Date().toISOString(),data:{server_id:o.server_id,model:o.model,captured_at:o.captured_at,targets:o.targets}};save();if(sid===server)renderCrafts();$('cstatus').innerHTML='<span class="ok">Updated: '+o.targets.length+' items.</span>';}catch(e){$('cstatus').innerHTML='<span class="bad">Fetch failed.</span> '+esc(e.message)+(state.crafts[sid]?' Showing the last saved data below.':'');}finally{b.disabled=false;}};
