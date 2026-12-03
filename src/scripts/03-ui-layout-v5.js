
/*ui-layout-v5*/
(function(){
if(window.__uiLayoutV5)return;
if(typeof dmgHtml!=='function'||typeof renderChar!=='function'||typeof dmgWire!=='function'||typeof charOpenInSoulbind!=='function'){console.error('Layout patch: the paste-stats patch (v4) must be applied first');return;}
window.__uiLayoutV5=1;
const css=document.createElement('style');
css.textContent='#dmgrankwrap:not(.open) #dmgrank tr:nth-child(n+3){display:none}#dmgrankwrap>h4{display:inline-block;margin-right:.8rem}#dmgworth{margin-top:1rem}#dmgworth>summary{cursor:pointer;font-weight:600;color:#e8c577}#dmgrank .dmg-open{white-space:nowrap}';
document.head.appendChild(css);
const oH=window.dmgHtml;
window.dmgHtml=function(){const h=oH();if(!h)return h;const u=(state.ui&&state.ui.dmg)||{};
 const d=document.createElement('div');d.innerHTML=h;
 const box=d.querySelector('#dmgbox'),h4s=[...d.querySelectorAll('h4')];
 const worthH=h4s.find(x=>/^What a bit more/.test(x.textContent)),rankH=h4s.find(x=>/^Best next reroll/.test(x.textContent)),rankDiv=d.querySelector('#dmgrank');
 if(rankH&&rankDiv){
  const rows=[...rankDiv.querySelectorAll('tr')],eqs=(state.char&&state.char.equipment)||[];
  rows.forEach((tr,i)=>{if(i===0){tr.insertAdjacentHTML('beforeend','<th></th>');return;}
   if(tr.querySelector('td[colspan]'))return;
   const nm=tr.querySelector('td small'),eq=nm&&eqs.find(e=>e.name===nm.textContent.trim());
   tr.insertAdjacentHTML('beforeend',eq?'<td class="dmg-open"><button type="button" data-copen2="'+eq.slotPos+'">Open in Soulbind Odds</button></td>':'<td></td>');});
  const wrap=document.createElement('div');wrap.id='dmgrankwrap';if(u.rankOpen)wrap.className='open';
  rankH.parentNode.insertBefore(wrap,rankH);wrap.appendChild(rankH);
  const n=Math.max(0,rows.length-2);
  if(n>0){const b=document.createElement('button');b.type='button';b.id='dmgranktoggle';b.dataset.n=String(n+1);b.textContent=u.rankOpen?'Show only the top pick':'Show all '+(n+1)+' slots';wrap.appendChild(b);}
  wrap.appendChild(rankDiv);}
 if(worthH&&box){const tbl=worthH.nextElementSibling,det=document.createElement('details');det.id='dmgworth';if(u.worthOpen)det.open=true;
  det.innerHTML='<summary>What a bit more of each stat is worth</summary>';if(tbl)det.appendChild(tbl);worthH.remove();box.appendChild(det);}
 return d.innerHTML;};
const oW=window.dmgWire;
window.dmgWire=function(box){oW(box);
 const w=box.querySelector('#dmgworth');if(w)w.ontoggle=()=>{state.ui.dmg??={};if(state.ui.dmg.worthOpen!==w.open){state.ui.dmg.worthOpen=w.open;save();}};
 const t=box.querySelector('#dmgranktoggle'),wrap=box.querySelector('#dmgrankwrap');
 if(t&&wrap)t.onclick=()=>{const o=wrap.classList.toggle('open');state.ui.dmg??={};state.ui.dmg.rankOpen=o;save();t.textContent=o?'Show only the top pick':'Show all '+t.dataset.n+' slots';};
 if(!box.__c2){box.__c2=1;box.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-copen2]');if(b)charOpenInSoulbind(b.dataset.copen2);});}};
const oR=window.renderChar;
window.renderChar=function(){oR.apply(this,arguments);const box=document.getElementById('cresult');if(!box)return;
 for(const dt of box.querySelectorAll(':scope > details')){const s=dt.querySelector(':scope > summary');if(s&&s.textContent.trim()==='Attributes')dt.remove();}
 const h3=[...box.querySelectorAll(':scope > h3')].find(x=>/^Equipment and soulbind/.test(x.textContent));
 if(h3){const tbl=h3.nextElementSibling,note=tbl&&tbl.nextElementSibling;h3.remove();if(tbl&&tbl.classList.contains('scroll'))tbl.remove();if(note&&note.tagName==='P'&&/official AION 2 character pages/.test(note.textContent))note.remove();}};
if(state&&state.char)try{renderChar();}catch(e){}
})();

