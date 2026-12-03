

/*char-pic-v1*/
(function () {
  if (window.__charPicV1) return;
  if (!window.__charJsonOffline || typeof charGet !== 'function' || typeof charPlain !== 'function' || typeof state === 'undefined' || typeof renderChar !== 'function') {
    console.error('Profile picture patch NOT applied: needs the characters.json loader and the character lookup');
    window.__charPicV1 = 'missing'; return;
  }
  window.__charPicV1 = 1;
  const KEY = 'aion2_char_pics', TTL = 14 * 864e5;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const keep = (id, url) => { const m = load(); m[id] = { url, at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { } };
  const note = (t, cls) => { const m = document.getElementById('ccFileMsg'); if (m) { m.className = 'cc-s' + (cls ? ' ' + cls : ''); m.textContent = t; } };
  const same = c => { const p = state.char && state.char.profile, ids = state.char && state.char.ids; return !!p && String(p.characterName).toLowerCase() === String(c.name).toLowerCase() && ids && String(ids.serverId) === String(c.server); };
  function apply(c, url) {
    if (!same(c) || !url) return false;
    if (state.char.profile.profileImage === url) return true;
    state.char.profile.profileImage = url; try { save(); } catch (e) { } renderChar(); return true;
  }
  async function fetchPic(c) {
    const o = await charGet('search', { keyword: c.name, region: 'eu' });
    const hit = (o.list || []).find(x => charPlain(x.name).toLowerCase() === String(c.name).toLowerCase() && String(x.serverId) === String(c.server));
    if (!hit) return null;
    let img = hit.profileImage || hit.profileImg || null;
    if (!img) {
      const info = await charGet('info', { characterId: decodeURIComponent(hit.characterId), serverId: String(hit.serverId), region: 'eu' });
      img = info && info.profile && info.profile.profileImage;
    }
    return img || null;
  }
  async function pic(c) {
    if (!c || !c.name) return;
    const id = c.server + ':' + String(c.name).toLowerCase(), cached = load()[id];
    if (cached && Date.now() - cached.at < TTL) { apply(c, cached.url); return; }
    note('Loaded ' + c.name + '. Fetching the profile picture…');
    try {
      const url = await fetchPic(c);
      if (url) { keep(id, url); apply(c, url); note('Loaded ' + c.name + ' with its profile picture. Pick another character from the list to switch.'); }
      else note('Loaded ' + c.name + '. No profile picture found for that name on this server.');
    } catch (e) { note('Loaded ' + c.name + '. Profile picture skipped: ' + String(e.message || e).replace(/\.\s.*$/, '.') + ' (start the planner program to fetch pictures).', 'warn'); }
  }
  const off = window.__charJsonOffline, use0 = off.use;
  off.use = function (j, key) { const r = use0.apply(this, arguments); try { const c = j && j.characters && j.characters[key]; if (c) pic(c); } catch (e) { console.error(e); } return r; };
})();

