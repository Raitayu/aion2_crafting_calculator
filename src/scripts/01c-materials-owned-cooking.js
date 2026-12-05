function allMaterials(){const m=new Map();for(const fam of Object.values(pack.families))m.set(fam.base,'Gear');for(const fam of Object.values(pack.families))for(const s of fam.stages)for(const [k] of s.inputs)if(!m.has(k))m.set(k,(info(k)||k===E)?'Balaur':'Other');for(const k of Object.keys(state.inv||{}))if(!m.has(k))m.set(k,'Other');return m;}
const MAT_FACTION={"Aria":"Elyos","Fresh Aria":"Elyos","Targena":"Elyos","Fresh Targena":"Elyos","Mela":"Elyos","Fresh Mela":"Elyos","Cypri":"Elyos","Fresh Cypri":"Elyos","Kukuru":"Elyos","Fresh Kukuru":"Elyos","Inina":"Elyos","Fresh Inina":"Elyos","Coriolus":"Elyos","Fresh Coriolus":"Elyos","Azpha":"Asmodian","Fresh Azpha":"Asmodian","Calendula":"Asmodian","Fresh Calendula":"Asmodian","Raydam":"Asmodian","Fresh Raydam":"Asmodian","Pujery":"Asmodian","Fresh Pujery":"Asmodian","Ohkra":"Asmodian","Fresh Ohkra":"Asmodian","Conide":"Asmodian","Fresh Conide":"Asmodian","Morfa":"Asmodian","Fresh Morfa":"Asmodian"};
function matFaction(){return DATA.servers.find(x=>String(x.id)===String(server))?.faction||'';}
function matFits(k){const f=MAT_FACTION[k]||(/Yggdrasil/.test(k)?'Elyos':/Asvata/.test(k)?'Asmodian':''),mine=matFaction();return !f||!mine||f===mine;}
function matGroup(k){if(/^Wrathful /.test(k))return'Wrathful Materials';if(/Balaur/.test(k))return'Balaur materials';if(/Refining Stone/.test(k))return'Refining stones';if(/Orichalcum/.test(k))return'Ore & ingots';if(/Odyle/.test(k))return'Odyle';if(/(Diamond|Ruby|Sapphire)/.test(k))return'Gems';if(/(Asvata|Yggdrasil)/.test(k))return'Wood';if(/Leather/.test(k))return'Leather';if(/^(Fresh |Soft )|^(Aria|Azpha|Calendula|Conide|Coriolus|Cypri|Inina|Kukuru|Mela|Morfa|Ohkra|Pujery|Raydam|Targena)$/.test(k))return'Herbs & food';return'Other materials';}
function matRows(){const out=[],seen=new Set(),add=k=>{if(!seen.has(k)&&!(k in VENDOR_DEFAULT)&&matFits(k)){seen.add(k);out.push([k,matGroup(k)]);}};
for(const [k,grp] of allMaterials())if(grp!=='Gear')add(k);
for(const r of COOK)for(const [k] of r.inputs)add(k);
for(const [k,i] of catalog)if(/^(600|610)/.test(String(i.item_key)))add(k);
return out;}
const MAT_RARITIES=['Common','Rare','Epic','Unique','Heroic','Mythic'];
function matRarity(k){
if(/^(Wrathful (Mind|Will|Ego)|Artisan's Ultimate Refining Stone)$/.test(k)||/^Radiant /.test(k)||/(Robust|Hardbound) Balaur/.test(k))return 'Unique';
if(/^Maddened |^Rampaging /.test(k))return 'Heroic';
if(/^Pure /.test(k)||/^(Fine|Tanned|Enhanced) (Thick|Hard|Durable) Balaur (Horn|Leather|Scale)$/.test(k)||/^(Balaur's Essence|Artisan's Refining Stone)$/.test(k))return 'Epic';
if(/^Fine /.test(k)||/^Fresh (Aria|Targena|Azpha|Calendula)$/.test(k)||/^(Expert's Refining Stone|Soft Balaur Meat)$/.test(k))return 'Rare';
return 'Common';}
function matChg(r){if(r.pr==null||!(r.prev>0))return '';const d=(r.pr-r.prev)/r.prev*100,up=d>0,txt=(up?'▲ +':'▼ −')+Math.abs(d).toLocaleString('en-US',{maximumFractionDigits:1})+'%';return ` <span class="chg ${up?'up':'down'}" title="${up?'Up':'Down'} from ${fmt(r.prev)} at the last price change">${txt}</span>`;}
function renderMat(){const q=String(state.ui.msearch||'').trim().toLowerCase();
if(document.activeElement!==$('msearch'))$('msearch').value=state.ui.msearch||'';
const all=matRows().map(([k,grp])=>{const c=cache()[k],pr=valid(c?.price)?+c.price:null,rar=matRarity(k);return{k,grp,rar,rk:MAT_RARITIES.indexOf(rar),pr,prev:valid(c?.prev)?+c.prev:null,li:listingsOf(k),info:readable(c?.label)};}).sort((a,b)=>a.grp.localeCompare(b.grp)||a.rk-b.rk||a.k.localeCompare(b.k));
const rows=all.filter(r=>!q||r.k.toLowerCase().includes(q)||r.grp.toLowerCase().includes(q)||r.rar.toLowerCase().includes(q));
const sv=$('server').selectedOptions[0]?.textContent||'your server';
$('msummary').textContent=rows.length+' of '+all.length+' items shown · '+all.filter(r=>r.pr!=null).length+' have a price on '+sv+' · '+matFaction()+' and shared items'+(()=>{const n=all.filter(r=>r.pr!=null&&dealInfo(r.k)).length;return n?' · '+n+' good deal'+(n===1?'':'s')+' now':'';})();
$('mtable').innerHTML='<table><tr><th>Item</th><th>Rarity</th><th>Group</th><th>Market price</th><th>Listings</th><th>Status / captured</th></tr>'+rows.map((r,i)=>(i===0||rows[i-1].grp!==r.grp?`<tr class="mgroup"><td colspan="6">${esc(r.grp)} <span>· ${rows.filter(x=>x.grp===r.grp).length} item${rows.filter(x=>x.grp===r.grp).length===1?'':'s'}</span></td></tr>`:'')+`<tr><td>${esc(r.k)}</td><td class="rar rar-${r.rar.toLowerCase()}">${esc(r.rar)}</td><td>${esc(r.grp)}</td><td>${r.pr==null?'–':fmt(r.pr)}${matChg(r)}${r.pr==null?'':dealTag(r.k)}</td><td>${r.li==null?'–':fmt(r.li)}</td><td class="muted">${esc(r.info)}</td></tr>`).join('')+(rows.length?'':'<tr><td colspan="6" class="muted">No items match the filter.</td></tr>')+'</table>';}
function renderOwned(){const ui=state.ui,fee=Math.max(0,+ui.fee||0)/100,reg=Math.max(0,+ui.reg||0)/100,q=String(ui.osearch||'').trim().toLowerCase();
let rows=[...allMaterials()].map(([k,grp])=>{const n=state.inv[k]||0,pr=valid(rawCache()[k]?.price)?+rawCache()[k].price:null,gross=pr==null?null:n*pr;return{k,grp,n,pr,gross,sf:gross==null?null:gross*fee,rf:gross==null?null:gross*reg,net:gross==null?null:gross*(1-fee-reg)};}).filter(r=>(ui.ogroup==='All'||r.grp===ui.ogroup)&&(!q||r.k.toLowerCase().includes(q))&&(!ui.oonly||r.n>0));
const num=(a,b,key)=>(b[key]??-Infinity)-(a[key]??-Infinity);rows.sort(ui.osort==='net'?(a,b)=>num(a,b,'net')||a.k.localeCompare(b.k):ui.osort==='owned'?(a,b)=>num(a,b,'n')||a.k.localeCompare(b.k):ui.osort==='price'?(a,b)=>num(a,b,'pr')||a.k.localeCompare(b.k):(a,b)=>a.k.localeCompare(b.k));
const owned=rows.filter(r=>r.n>0),sum=key=>owned.reduce((s,r)=>s+(r[key]||0),0),noPrice=owned.filter(r=>r.pr==null);
$('osummary').textContent='Net if sold: '+fmt(sum('net'))+' Kina';$('osub').innerHTML=`Gross ${fmt(sum('gross'))} − sale fee ${fmt(sum('sf'))} − registration fee ${fmt(sum('rf'))} · ${owned.length} item types owned${noPrice.length?` · <span class="warn">no price for ${noPrice.length} owned item type(s), not counted: ${esc(noPrice.map(r=>r.k).join(', '))}</span>`:''}`;
let html='<table><tr><th>Item</th><th>Group</th><th>Owned</th><th>Unit price</th><th>Gross</th><th>Sale fee</th><th>Registration fee</th><th>Net if sold</th></tr>';
html+=rows.map((r,i)=>`<tr><td>${esc(r.k)}</td><td class="muted">${OGROUPS[r.grp]}</td><td><input class="qtyin" type="number" min="0" step="1" data-oq="${i}" value="${r.n||''}" placeholder="0"></td><td>${r.pr==null?'No price':fmt(r.pr)}</td><td>${r.n&&r.gross!=null?fmt(r.gross):'–'}</td><td>${r.n&&r.sf!=null?fmt(r.sf):'–'}</td><td>${r.n&&r.rf!=null?fmt(r.rf):'–'}</td><td>${r.n&&r.net!=null?fmt(r.net):'–'}</td></tr>`).join('');
$('otable').innerHTML=html+(rows.length?'':'<tr><td colspan="8" class="muted">No items match the filters.</td></tr>')+'</table>';
document.querySelectorAll('[data-oq]').forEach(e=>e.onchange=()=>{setInv(rows[+e.dataset.oq].k,e.value);renderOwned();render();});}
const vendorPrice=k=>valid(state.vendor[k])?+state.vendor[k]:(VENDOR_DEFAULT[k]??null);
const unitCost=k=>{if(k in VENDOR_DEFAULT)return vendorPrice(k);const p=cache()[k]?.price;return valid(p)?+p:null;};
function listingsOf(k){const c=cache()[k];if(!c)return null;if(c.listings!=null)return c.listings;const m=String(c.label||'').match(/·\s*(\d+)\s+listings?/);return m?+m[1]:null;}
function renderCook(){}/* placeholder: 21-gamedata.js installs the real one */
