function dmgHtmlBase(){const c=state.char;if(!c)return '';const s=dmgSheet(),u=state.ui.dmg||{},d0=dmgModel(s),back=s.side==='back';
 const inp=(k,l,unit)=>`<label class="dmg-f"><span>${esc(l)}${unit?' ('+unit+')':''}${dmgSrc(k,u)}</span><input type="number" step="any" data-dmg="${k}" value="${esc(String(Math.round(s[k]*100)/100))}"></label>`;
 const stepRows=[...DMG_STEPS,...dmgSkillSteps()].map(([n,st])=>{const g=dmgModel(dmgApply(s,n,st))/d0-1;return `<tr><td>${esc(n)}</td><td>+${fmt(st)}${/Attack$|^Critical Hit$|level$|rank$/.test(n)&&!/increase/.test(n)?'':'%'}</td><td>${(g*100).toLocaleString('en-US',{maximumFractionDigits:2})}%</td></tr>`;}).join('');
 const rank=dmgRank(),P=typeof soulCostInfo==='function'?soulCostInfo().P:null;
 const f2=x=>(x*100).toLocaleString('en-US',{maximumFractionDigits:2})+'%';
 const rankRows=rank.map((r,i)=>{const t=r.top,kina=P!=null&&t.roll>0?fmt(Math.round(r.K*P/(t.roll*100))):'–';return `<tr${i===0?' class="best"':''}><td>${esc(r.label)}<br><small class="muted">${esc(r.item)}</small>${r.locked&&r.locked.length?'<br><small class="muted">Protected: '+esc(r.locked.join(', '))+'</small>':''}</td><td>${esc(t.name)} <b>${esc(t.value)}</b>${dmgSkillWarn(t.name)}<br><small class="muted">worth ${f2(Math.abs(t.loss)<1e-9?0:-t.loss)} now</small></td><td>${(t.roll>=0?'+':'')+f2(t.roll)}</td><td>${f2(t.rollUp)}</td><td>${t.best?esc(t.best.name)+' '+(t.best.gain>=0?'+':'')+f2(t.best.gain):'–'}</td><td>${kina}</td></tr>`;}).join('');
 return `<details class="dmg-box"${u.open===false?'':' open'} id="dmgbox"><summary>Damage model and next soulbind upgrade</summary>
 <p class="muted">A comparison tool, not an exact damage predictor. It follows the community damage formula for PvE bosses with a skill multiplier of 1 and no flat skill damage, and ignores Boss Defense and Power Shard. Edit any value to match your game. Skill lines are valued only for the skills listed under Skills. Combat Speed is counted as more hits per second, scaled by the share you set below (100% means all your damage speeds up with it; cooldown-limited skills do not, so real rotations are usually lower).</p>
 ${dmgBanner(u)}<div class="dmg-grid">${DMG_FIELDS.map(([k,l,u2])=>inp(k,l,u2)).join('')}</div>
 ${dmgSkillHtml(s,inp)}<h4>Target (PvE boss)</h4><div class="dmg-grid">${DMG_TARGET.map(([k,l,u2])=>inp(k,l,u2)).join('')}<label class="dmg-f"><span>Attack from</span><select data-dmg="side"><option value="front"${back?'':' selected'}>Front</option><option value="back"${back?' selected':''}>Back</option></select></label></div>
 <p class="muted">Crit chance now: ${f2(Math.min(0.5,Math.max(0,(s.crit+(back?s.backCrit:s.frontCrit)-s.critResist)/1000)))} (10 points of chance per 100 Critical Hit above the boss's resist, capped at 50%). Boss Critical Hit Resist defaults to about 1,200, the community estimate for Ludra on Global.</p>
 <p><button type="button" id="dmgreset">Reset to defaults</button></p>
 <h4>What a bit more of each stat is worth</h4><div class="scroll"><table><tr><th>Stat</th><th>Added</th><th>Damage change</th></tr>${stepRows}</table></div>
 <h4>Best next reroll, by slot</h4><div class="scroll" id="dmgrank"><table><tr><th>Slot</th><th>Line to reroll</th><th>Expected change after ${s.K} rerolls</th><th>Chance of a net gain</th><th>Best possible result</th><th>Kina per +1% (expected)</th></tr>${rankRows||'<tr><td colspan="6" class="muted">No equipped items with soulbind lines.</td></tr>'}</table></div>
 <div id="dmgov">${dmgOvHtml()}</div>
 <p class="muted">Each line is tested by simulating your next rerolls (the number set above), starting with that line and then always rerolling the line worth least, with the lowest pool chance winning ties. A stat you remove goes back into the pool, and a high-chance stat left on the item makes later rolls easier, so this favours rerolling low-chance lines first. New stats come from the slot's pool, excluding every stat already on the item, using each stat's maximum roll, so every line is compared at its maximum. Lines within 0.03 points of the best are treated as equal and the lowest-chance one is shown. Skill lines sitting exactly on a Specialty level (8, 12, 16 or 20) are never suggested, because losing one costs more than this model can show; set "Protect Specialty levels" to 0 to allow it. On earrings and boots, Move Speed is also never suggested. Slots where every line is protected are left out. The cost column needs a fodder price in the Reroll cost box on the Soulbind Odds tab.</p></details>`;}
function dmgWireBase(box){const d=box.querySelector('#dmgbox');if(!d)return;
 d.ontoggle=()=>{state.ui.dmg??={};state.ui.dmg.open=d.open;save();};
 d.querySelectorAll('[data-dmg]').forEach(el=>el.onchange=()=>{state.ui.dmg??={};state.ui.dmg[el.dataset.dmg]=el.dataset.dmg==='side'?el.value:el.value;save();renderChar();});
 const r=d.querySelector('#dmgreset');if(r)r.onclick=()=>{state.ui.dmg={open:true};save();renderChar();};}
/* The damage panel is built in steps. dmgHtmlBase() makes the panel. A script that adds to it registers a step:
   dmgHtmlStep(function (h) { ...; return h; }) changes the panel's HTML, dmgWireStep(function (box) { ... }) attaches its buttons.
   Steps run in the order the scripts load. */
const DMG_HTML_STEPS=[],DMG_WIRE_STEPS=[];
function dmgHtmlStep(f){DMG_HTML_STEPS.push(f);}
function dmgWireStep(f){DMG_WIRE_STEPS.push(f);}
function dmgHtml(){let h=dmgHtmlBase();for(const f of DMG_HTML_STEPS)h=f(h);return h;}
function dmgWire(box){dmgWireBase(box);for(const f of DMG_WIRE_STEPS)f(box);}
function renderCharBase(){charSelectOptions();const box=$('cresult'),c=state.char;if(!box)return;
 if(!c){box.innerHTML='<p class="muted">No character loaded yet.</p>';return;}
 const p=c.profile||{};
 const ilv=(c.attrs||[]).find(a=>a.type==='ItemLevel')?.value,hasIl=ilv!=null&&Number.isFinite(+ilv);
 const initial=esc((p.characterName||'?').slice(0,1).toUpperCase());
 const card=`<div class="char-card"><div class="char-pic" id="cpic">${p.profileImage?`<img src="${esc(p.profileImage)}" alt="Profile picture of ${esc(p.characterName||'')}" referrerpolicy="no-referrer" loading="lazy">`:''}<span class="char-fallback"${p.profileImage?' hidden':''}>${initial}</span></div>
 <div class="char-meta"><h3>${esc(p.characterName||'')}</h3><p>Level ${esc(p.characterLevel??'?')} ${esc(p.className||'')} · ${esc(p.raceName||'')} · ${esc(p.serverName||'')}</p>${p.combatPower!=null||hasIl?`<p class="big">${p.combatPower!=null?'Combat power '+fmt(+p.combatPower):''}${hasIl?`<span class="sub">${p.combatPower!=null?' · ':''}Item level ${fmt(+ilv)}</span>`:''}</p>`:''}<p class="muted">${esc(p.titleName||'')}${p.titleName?' · ':''}loaded ${esc(new Date(c.at).toLocaleString('en-GB'))}</p></div></div>`;
 box.innerHTML=card+dmgHtml();
 const img=box.querySelector('#cpic img');if(img){img.onerror=()=>{img.remove();const f=box.querySelector('.char-fallback');if(f)f.hidden=false;};}
 dmgWire(box);}
/* The Character tab is built by renderCharBase(); scripts that add to it register a step with charRenderStep(function () {...}). Steps run in load order. */
const CHAR_STEPS=[];
function charRenderStep(f){CHAR_STEPS.push(f);}
function renderChar(){renderCharBase();for(const f of CHAR_STEPS)f();}
