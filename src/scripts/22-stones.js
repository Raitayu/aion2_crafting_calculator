

/*stones-v1*/
(function () {
  if (window.__stonesV1) return;
  if (typeof state === 'undefined' || typeof cache !== 'function') { console.error('Stones patch NOT applied: base calculator not found'); window.__stonesV1 = 'missing'; return; }
  window.__stonesV1 = 1;
  const WINGS = ['Sealed Black Fragment Wings', 'Sealed Blue Wave Wings', 'Sealed Ancient Aullaeu Wings', 'Sealed Forest Spirit Wings', 'Sealed Kromede Wings', 'Sealed Dark Veil Wings', 'Sealed Abyssal Waves Wings'];
  window.__qlWing = function () {
    let best = null; const c = cache();
    for (const n of WINGS) { const e = c[n]; if (e && valid(e.price) && +e.price > 0 && (!best || +e.price < best.price)) best = { name: n, price: +e.price, src: e.src || '' }; }
    return best;
  };
  window.__qlStonePrice = u => +u.stone > 0 ? +u.stone : (window.__qlWing() ? window.__qlWing().price : 0);
  window.__qlStoneNote = function (u) {
    if (+u.stone > 0) return '<span class="u-s" style="display:block">Your price.</span>';
    const w = window.__qlWing();
    if (!w) return '<span class="u-s warn" style="display:block">No Sealed Wing prices yet. Click Fetch market prices, or type a price.</span>';
    return '<span class="u-s" style="display:block">From the cheapest Sealed Wing (' + esc(w.name) + (w.src ? ', ' + esc(w.src) : '') + '): one wing morphs into 10,000 Enhance Stones. Morphs are capped at 20 per server per week.</span>';
  };
})();

