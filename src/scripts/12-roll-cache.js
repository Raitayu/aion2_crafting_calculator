

/*speed-v9*/
(function () {
  if (window.__speedV9) return;
  const miss = ['DMG_ROLL_CACHE', 'soulPools', 'dmgModelBase', 'dmgApplyBase', 'dmgRollout', 'dmgSkillFactor', 'dmgApply', 'dmgModel']
    .filter(n => { try { return typeof eval(n) === 'undefined'; } catch (e) { return true; } });
  if (miss.length || typeof state === 'undefined') { console.error('Speed patch v9 NOT applied, missing:', miss.join(', ')); window.__speedV9 = 'missing: ' + miss.join(', '); return; }
  window.__speedV9 = 1;

  // ---- 1. persistent cache for the reroll simulation
  const KEY = 'aion2_roll_cache_v9', MAXE = 80;
  const hash = s => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
  const codeSig = (() => { try { return hash([dmgModelBase, dmgApplyBase, dmgRollout, dmgSkillFactor, dmgApply, dmgModel].map(String).join('~') + JSON.stringify(typeof DMG_SKILL_LIST !== 'undefined' ? DMG_SKILL_LIST : []) + JSON.stringify(typeof DMG_PASSIVES !== 'undefined' ? DMG_PASSIVES : []) + (typeof DMG_G !== 'undefined' ? DMG_G.join(',') : '')); } catch (e) { return 'x'; } })();
  let disk = { e: {} };
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.e) disk = d; } catch (e) {}
  const okEntry = v => Array.isArray(v) && v.every(x => x && Number.isFinite(x.mean) && Number.isFinite(x.pUp));
  let poolStr = '', poolAt = 0;
  const salt = () => { const now = Date.now(); if (now - poolAt > 300) { try { poolStr = JSON.stringify(soulPools()); } catch (e) { poolStr = ''; } poolAt = now; } const c = state.char && state.char.profile && state.char.profile.className; return codeSig + '|' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : '') + '|' + c + '|' + poolStr; };
  const hk = k => hash(k + '|' + salt());
  const M = DMG_ROLL_CACHE, g0 = M.get.bind(M), s0 = M.set.bind(M);
  let saveT = 0;
  const flush = () => { try { localStorage.setItem(KEY, JSON.stringify(disk)); } catch (e) { } }, persist = () => { clearTimeout(saveT); saveT = setTimeout(flush, 60); };
  window.addEventListener('pagehide', flush);
  M.get = function (k) { const v = g0(k); if (v !== undefined) return v; const d = disk.e[hk(k)]; if (d && okEntry(d)) { s0(k, d); return d; } return undefined; };
  M.set = function (k, v) {
    const r = s0(k, v);
    if (okEntry(v)) { const h = hk(k); delete disk.e[h]; disk.e[h] = v; const ks = Object.keys(disk.e); if (ks.length > MAXE) for (const x of ks.slice(0, ks.length - MAXE)) delete disk.e[x]; persist(); }
    return r;
  };
})();

