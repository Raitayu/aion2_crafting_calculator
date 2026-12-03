
/*upgrades-note-top-v1*/
(function () {
  if (window.__upNoteTopV1) return;
  window.__upNoteTopV1 = 1;
  const RE = /^(Soulbind rows need your build|The reroll ranking is still being prepared|Reroll ranking unavailable|Soulbind pools unavailable)/;
  let queued = false;
  function lift() {
    queued = false;
    const out = document.getElementById('upout');
    if (!out) return;
    for (const p of out.querySelectorAll('p.warn')) {
      if (!RE.test((p.textContent || '').trim())) continue;
      if (out.firstElementChild === p) continue;
      p.style.cssText = 'margin:10px 0;padding:10px 14px;border:1px solid #ffc77a;border-radius:10px;background:#2b2416';
      out.insertBefore(p, out.firstChild);
    }
  }
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(lift); } })
    .observe(document.body, { childList: true, subtree: true });
})();
