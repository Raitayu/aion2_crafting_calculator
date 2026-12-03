
/*ov-collapse-v6*/
(function(){
if(window.__ovCollapseV6)return;
if(typeof dmgHtml!=='function'||typeof dmgWire!=='function'){console.error('Collapse patch: earlier patches (v4, v5) must be applied first');return;}
window.__ovCollapseV6=1;
const css=document.createElement('style');
css.textContent='#dmgovwrap{margin:1rem 0}#dmgovwrap>summary{cursor:pointer;font-weight:600;color:#e8c577}';
document.head.appendChild(css);
const oH=window.dmgHtml;
window.dmgHtml=function(){const h=oH();if(!h)return h;const u=(state.ui&&state.ui.dmg)||{};
 const d=document.createElement('div');d.innerHTML=h;const ov=d.querySelector('#dmgov');
 if(ov&&!ov.querySelector('#dmgovwrap')){const kids=[...ov.childNodes],det=document.createElement('details');det.id='dmgovwrap';if(u.ovOpen)det.open=true;
  det.innerHTML='<summary>Set my current lines</summary>';
  for(const k of kids){if(k.nodeType===1&&k.tagName==='H4'&&/^Set my current lines/.test(k.textContent)){k.remove();continue;}det.appendChild(k);}
  ov.appendChild(det);}
 return d.innerHTML;};
const oW=window.dmgWire;
window.dmgWire=function(box){oW(box);
 if(!box.__ov6){box.__ov6=1;box.addEventListener('toggle',e=>{const t=e.target;if(t&&t.id==='dmgovwrap'){state.ui.dmg??={};if(state.ui.dmg.ovOpen!==t.open){state.ui.dmg.ovOpen=t.open;save();}}},true);}};
if(typeof renderChar==='function'&&state&&state.char)try{renderChar();}catch(e){}
})();

