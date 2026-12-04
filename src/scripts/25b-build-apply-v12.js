
/* ---- v12 build editor + manual apply ---- */
window.__v12Saved = localStorage.getItem('aion2v12saved') === '1';
window.__v12Apply = false;
window.__v12LastRank = [];
const oRank12 = window.dmgRank;
window.dmgRank = function (...a) {
  if (!window.__v12Apply) return window.__v12LastRank || [];
  const r = oRank12.apply(this, a);
  window.__v12LastRank = r;
  return r;
};
function v12Inp(k, l, unit) {
  const s = dmgSheet();
  return '<label class="dmg-f"><span>' + esc(l) + (unit ? ' ' + unit : '') + '</span><input type="number" step="any" data-dmg="' + esc(k) + '" value="' + esc(String(Math.round((+s[k] || 0) * 100) / 100)) + '"></label>';
}
function v12RenderSkillBox() {
  const box = document.getElementById('v12skillbox');
  if (!box) return;
  const s = dmgSheet();
  box.outerHTML = dmgSkillHtml(s, v12Inp);
  const nb = document.getElementById('v12skillbox');
  if (!nb) return;
  nb.querySelectorAll('input[data-dmg]').forEach(el => {
    if (el.__v12b) return;
    el.__v12b = 1;
    el.addEventListener('change', () => {
      state.ui.dmg = state.ui.dmg || {};
      state.ui.dmg[el.dataset.dmg] = el.value;
      save();
    });
  });
}
document.addEventListener('click', e => {
  const t = e.target;
  if (!t || !t.id) return;
  if (t.id === 'v12save') {
    const picks = [...document.querySelectorAll('input[data-v12pick]:checked')].map(x => x.dataset.v12pick);
    state.ui.dmg = state.ui.dmg || {};
    state.ui.dmg.skillSel = picks;
    save();
    localStorage.setItem('aion2v12saved', '1');
    window.__v12Saved = true;
    v12RenderSkillBox();
    return;
  }
  if (t.id === 'v12edit') {
    localStorage.removeItem('aion2v12saved');
    window.__v12Saved = false;
    v12RenderSkillBox();
    return;
  }
  if (t.id === 'v12apply') {
    window.__v12Apply = true;
    try { renderChar(); } catch (err) { console.error(err); }
    try { if (window.upg && window.upg.render) window.upg.render(); } catch (err) { console.error(err); }
    window.__v12Apply = false;
  }
});

