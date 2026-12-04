
/*crit-attack-flat-v1*/
(function () {
  if (window.critAttackFlatV1) return;
  if (typeof dmgModelBase !== 'function') { console.error('Critical Attack patch NOT applied: dmgModelBase not found'); window.critAttackFlatV1 = 'missing'; return; }
  window.critAttackFlatV1 = 1;
  const oBase = dmgModelBase;
  window.dmgModelBase = function (s) {
    const r = oBase.apply(this, [{...s, critAtk: 0}]);
    const back = s.side === 'back';
    const c = typeof window.dmgCritChance === 'function' ? window.dmgCritChance(s) : Math.min(0.5, Math.max(0, (s.crit + (back ? (s.backCrit || 0) : (s.frontCrit || 0)) - (s.critResist || 0)) / 1000));
    const ca = Number(s.critAtk) || 0;
    const g = Math.min(1, Math.max(0, Number(s.gcG) || 0));
    return r + (g + (1 - g) * c) * ca;
  };
  // Critical Attack lines are already added by the base model's dmgApplyBase; no second addition here.
})();

