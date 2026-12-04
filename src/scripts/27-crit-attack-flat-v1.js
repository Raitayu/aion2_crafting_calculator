
/*crit-attack-flat-v1*/
(function () {
  if (window.critAttackFlatV1) return;
  if (typeof dmgModelBase !== 'function') { console.error('Critical Attack patch NOT applied: dmgModelBase not found'); window.critAttackFlatV1 = 'missing'; return; }
  window.critAttackFlatV1 = 1;
  const oBase = dmgModelBase;
  window.dmgModelBase = function (s) {
    const r = oBase.apply(this, [{...s, critAtk: 0}]);
    const back = s.side === 'back';
    const c = Math.min(0.5, Math.max(0, (s.crit + (back ? (s.backCrit || 0) : (s.frontCrit || 0)) - (s.critResist || 0)) / 1000));
    const ca = Number(s.critAtk) || 0;
    return r + c * ca;
  };
  const oApply = typeof dmgApplyBase === 'function' ? dmgApplyBase : null;
  if (oApply) {
    window.dmgApplyBase = function (s, name, v) {
      const t = oApply.apply(this, [s, name, v]);
      if (name === 'Critical Attack') t.critAtk = (Number(t.critAtk) || 0) + (Number(v) || 0);
      return t;
    };
  }
})();

