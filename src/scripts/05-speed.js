
/*speed-v8*/
(function(){
if(window.__speedV8)return;
if(typeof dmgRollout!=='function'||typeof dmgSkillFactor!=='function'||typeof dmgRank!=='function'||typeof DMG_SKILL_LIST==='undefined'){console.error('Speed patch: damage model functions not found');return;}
window.__speedV8=1;
const oH=window.dmgHtml;
window.dmgHtml=function(){let h=oH();if(h&&!window.__dmgWarm)h=h.replace('No equipped items with soulbind lines.','Calculating the best next reroll\u2026');return h;};
})();

