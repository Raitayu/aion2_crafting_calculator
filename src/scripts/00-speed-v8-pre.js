
/*speed-v8-pre*/
window.__dmgWarm=false;
(function(){let p=false;
window.__dmgDefer=function(){if(!p){p=true;const go=()=>setTimeout(()=>{window.__dmgWarm=true;try{if(typeof renderChar==='function')renderChar();}catch(e){console.error(e);}},30);
 if(document.readyState!=='loading')go();else document.addEventListener('DOMContentLoaded',go,{once:true});}return [];};})();
