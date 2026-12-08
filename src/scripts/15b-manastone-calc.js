/*manastone-calc-v1*/
(function () {
  if (window.manastoneCalcV1) return;
  if (typeof state === "undefined" || typeof window.showTab !== "function" || typeof save !== "function") {
    console.error("Manastone tab NOT applied: calculator functions not found");
    window.manastoneCalcV1 = 0; return;
  }
  if (typeof window.MANASTONE_PROB === "undefined" || !window.MANASTONE_PROB.groups) {
    console.error("Manastone tab NOT applied: MANASTONE_PROB data not found (is 15a-manastone-data.js loaded?)");
    window.manastoneCalcV1 = 0; return;
  }
  window.manastoneCalcV1 = 1;

  const RANK = { Common: 0, Rare: 1, Epic: 2, Legend: 2, Unique: 3, Heroic: 4 };
  const TIER = ["Common", "Rare", "Epic", "Unique", "Heroic"];
  const LABEL = {
    WeaponFixingDamage: "Attack", ArmorDefense: "Defense", Accuracy: "Accuracy",
    Evasion: "Evasion", Critical: "Critical Hit", CriticalResist: "Critical Hit Resist",
    Block: "Block", HPMax: "HP", MPMax: "MP",
    AmplifyAllDamage: "Damage Boost", AmplifyWeaponDamage: "Weapon Damage Boost",
    AmplifyCriticalDamage: "Critical Damage Boost", AmplifyBackAttack: "Back Attack Boost",
    AmplifyFrontAttack: "Front Attack Boost", PvEAddDamage: "PvE Attack",
    PvPAddDamage: "PvP Attack", PvPDamageDefense: "PvP Defense", PvPAccuracy: "PvP Accuracy",
    PvPEvasion: "PvP Evasion", PvPCritical: "PvP Critical Hit", PvPBlock: "PvP Block",
    PvPCriticalResist: "PvP Critical Hit Resist"
  };
  const name = s => LABEL[s] || s.replace(/([a-z])([A-Z])/g, "$1 $2");
  const DATA = window.MANASTONE_PROB;
  const ENGRAVE_FEE = 2000;
  const STONE_GROUPS = {
    Soulstones: {
      soul_1000: "Lesser Soulstone",
      soul_3000: "Intermediate Soulstone",
      soul_4000: "Superior Soulstone"
    },
    Manastones: {
      mana_1000: "Lesser Manastone",
      mana_3000: "Intermediate Manastone",
      mana_4000: "Superior Manastone"
    },
    Abyssal: {
      abyss_3100: "Lesser Abyssal Manastone",
      abyss_3300: "Intermediate Abyssal Manastone",
      abyss_3400: "Superior Abyssal Manastone"
    }
  };
  function gid(key) { return +String(key).split("_")[1]; }
  function pool(groupId) { return DATA.groups[groupId]; }
  function lineChance(g, stat, minTier) {
    const s = g.stats[stat]; if (!s) return 0;
    const r = RANK[minTier] ?? 0;
    let p = 0;
    for (const [grade, prob] of s.t) if ((RANK[grade] ?? 9) >= r) p += prob;
    return s.p * p;
  }
  function chance(groupId, targets, slots) {
    const g = pool(groupId); if (!g) return 0;
    const stats = [...new Set(targets.map(t => t.stat))];
    const ps = stats.map(s => lineChance(g, s, targets.find(t => t.stat === s).minTier));
    const need = stats.map(s => targets.filter(t => t.stat === s).reduce((a, t) => a + t.count, 0));
    let dist = new Map(); dist.set(stats.map(() => 0).join(","), 1);
    for (let i = 0; i < slots; i++) {
      const next = new Map();
      const total = ps.reduce((a, x) => a + x, 0);
      for (const [k, pr] of dist) {
        const c = k.split(",").map(Number);
        for (let j = 0; j <= stats.length; j++) {
          const nc = c.slice(); if (j < stats.length) nc[j]++;
          const key = nc.join(",");
          next.set(key, (next.get(key) || 0) + pr * (j < stats.length ? ps[j] : 1 - total));
        }
      }
      dist = next;
    }
    let p = 0;
    for (const [k, pr] of dist) {
      const c = k.split(",").map(Number);
      if (c.every((v, i) => v >= need[i])) p += pr;
    }
    return p;
  }
  function run() {
    const c = cfg(); const g = pool(gid(c.group));
    if (!g || !c.targets.length) return null;
    const p = chance(gid(c.group), c.targets, c.slots);
    const tries = p > 0 ? 1 / p : Infinity;
    const q = f => p > 0 ? Math.ceil(Math.log(1 - f) / Math.log(1 - p)) : Infinity;
    return { p, tries, q50: q(0.5), q90: q(0.9) };
  }
  function cfg() {
    const u = state.ui; u.manastone = u.manastone || {};
    const c = u.manastone;
    const allKeys = Object.values(STONE_GROUPS).flatMap(o => Object.keys(o));
    if (!c.group || !allKeys.includes(c.group)) c.group = allKeys[0];
    c.slots = c.slots || 4;
    c.targets = Array.isArray(c.targets) ? c.targets : [];
    return c;
  }
  function stoneLabel(key) {
    for (const cat of Object.keys(STONE_GROUPS)) {
      if (STONE_GROUPS[cat][key]) return STONE_GROUPS[cat][key];
    }
    return "Unused group: " + key;
  }
  function stonePrice(key) {
    const label = stoneLabel(key);
    const cache = (state.caches && state.caches[server]) || {};
    const entry = cache[label];
    return entry && entry.price > 0 ? entry.price : null;
  }
  function html() {
    const c = cfg();
    const opts = Object.keys(STONE_GROUPS).map(cat =>
      `<optgroup label="${cat}">` +
      Object.keys(STONE_GROUPS[cat]).map(g =>
        `<option value="${g}" ${g === c.group ? "selected" : ""}>${stoneLabel(g)}</option>`
      ).join("") +
      `</optgroup>`
    ).join("");
    const g = pool(gid(c.group));
    const statOpts = Object.keys(g.stats).map(s => `<option value="${s}">${name(s)}</option>`).join("");
    const tierOpts = TIER.map(t => `<option value="${t}">${t} or better</option>`).join("");
    const rows = c.targets.map((t, i) => `
      <div class="ms-row">
        <select data-msstat="${i}">${statOpts.replace(`value="${t.stat}"`, `value="${t.stat}" selected`)}</select>
        <select data-mstier="${i}">${tierOpts.replace(`value="${t.minTier}"`, `value="${t.minTier}" selected`)}</select>
        <input type="number" min="1" max="4" value="${t.count}" data-mscount="${i}">
        <button type="button" data-msdel="${i}">×</button>
      </div>`).join("");
    const r = run();
    const price = stonePrice(c.group);
    const unit = price != null ? price + ENGRAVE_FEE : null;
    const cost = (r && r.p > 0 && unit) ? r.tries * unit : null;
    let out = "";
    if (r) {
      out = r.p > 0 ? `
        <div class="ms-hero"><div class="ms-k">Expected cost to hit target</div>
        <div class="ms-big">${Math.round(r.tries).toLocaleString()} stones</div>
        <div class="ms-sub">${(r.p * 100).toFixed(2)}% per engraving</div>
        <div class="ms-sub">${cost != null
          ? `≈ ${Math.round(cost).toLocaleString()} Kina (${price.toLocaleString()} stone + ${ENGRAVE_FEE.toLocaleString()} fee)`
          : "No price yet — press Fetch prices on another tab first"}</div>
        <div class="ms-chips"><div class="ms-chip">half the time within<b>${r.q50}</b>${unit ? ` · ${Math.round(r.q50 * unit).toLocaleString()} Kina` : ""}</div>
        <div class="ms-chip">9 times in 10 within<b>${r.q90}</b>${unit ? ` · ${Math.round(r.q90 * unit).toLocaleString()} Kina` : ""}</div></div></div>`
        : '<p class="bad">No combination of the current pool can hit that target.</p>';
    }
    return `
      <h2 style="margin:0 0 6px">Manastone & Soulstone calculator</h2>
      <p class="muted">Every engraving overwrites all lines and costs 1 stone. Pick a stone pool, add target lines, set a minimum tier (Common or better = any tier).</p>
      <div class="ms-ask">
        <div class="ms-row"><label>Stone pool</label><select id="msstone">${opts}</select>
        <label>Slots</label><input type="number" id="msslots" min="1" max="6" value="${c.slots}"></div>
        <div id="mstargets">${rows}</div>
        <button type="button" id="msadd">+ Add target line</button>
        <button type="button" id="msfetch">Fetch prices</button>
        <span id="msstatus" class="muted"></span>
      </div>${out}`;
  }
  function render() {
    const box = dom(); if (!box) return;
    try { box.innerHTML = html(); } catch (e) { box.innerHTML = `<p class="bad">Manastone tab failed: ${e.message}</p>`; }
  }
function dom() {
  let box = document.getElementById("msbox");
  if (!box) {
    const p = document.getElementById("pMS");
    if (p) {
      box = p.querySelector("#msBody") || p;
      box.id = "msbox";
    }
  }
  if (!box) {
    const host = document.getElementById("pChar") || document.body;
    const d = document.createElement("div"); d.id = "pMS"; d.hidden = true;
    d.innerHTML = '<section><div id="msbox"></div></section>';
    host.insertAdjacentElement("afterend", d);
    box = d.querySelector("#msbox");
  }
  const host = box.closest("#pMS") || box;
  if (!host.dataset.msBound) {
    host.dataset.msBound = "1";
    host.addEventListener("change", e => {
      const c = cfg(); const t = e.target;
      if (t.id === "msstone") c.group = t.value;
      else if (t.id === "msslots") c.slots = +t.value;
      else if (t.dataset.msstat !== undefined) c.targets[+t.dataset.msstat].stat = t.value;
      else if (t.dataset.mstier !== undefined) c.targets[+t.dataset.mstier].minTier = t.value;
      else if (t.dataset.mscount !== undefined) c.targets[+t.dataset.mscount].count = +t.value;
      save(); render();
    });
    host.addEventListener("click", e => {
      const c = cfg(); const t = e.target;
      if (t.id === "msadd") c.targets.push({ stat: "MPMax", minTier: "Common", count: 1 });
      else if (t.dataset.msdel !== undefined) c.targets.splice(+t.dataset.msdel, 1);
      else if (t.id === "msfetch") {
        if (typeof refreshPrices === "function") {
          refreshPrices([stoneLabel(c.group)], m => {
            const s = document.getElementById("msstatus");
            if (s) s.textContent = m;
          });
        } else {
          console.error("refreshPrices not available — is 01i-price-refresh.js loaded before 15b?");
        }
        return;
      }
      else return;
      save(); render();
    });
  }
  return box;
}
  function style() {
    if (document.getElementById("msstyle")) return;
    const s = document.createElement("style"); s.id = "msstyle";
    s.textContent = `#pMS .ms-row{display:flex;gap:8px;align-items:center;margin:6px 0}
#pMS .ms-ask{background:#101925;border:1px solid #344155;border-radius:14px;padding:12px 16px;margin:10px 0}
#pMS .ms-hero{background:linear-gradient(135deg,#2d3a52,#101925);border:1px solid #52617a;border-radius:16px;padding:18px 22px;margin:14px 0}
#pMS .ms-k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#aab6c9}
#pMS .ms-big{font-size:44px;font-weight:800;color:#e8c577;line-height:1.1}
#pMS .ms-sub{font-size:16px;color:#e5eaf2;margin-top:2px}
#pMS .ms-chips{display:flex;gap:10px;margin-top:14px}
#pMS .ms-chip{background:#141d2a;border:1px solid #344155;border-radius:10px;padding:8px 12px;font-size:13px;color:#aab6c9}
#pMS .ms-chip b{display:block;font-size:17px;color:#e5eaf2}
#pMS select,#pMS input[type=number]{background:#141d2a;border:1px solid #344155;border-radius:8px;padding:7px 9px;color:#e8c577}
#pMS button{background:#344155;border:1px solid #52617a;border-radius:8px;padding:7px 12px;color:#e5eaf2;cursor:pointer}`;
    document.head.appendChild(s);
  }
  function boot() {
    style(); dom();
    const b = document.getElementById("tabMS");
    if (b) b.onclick = () => window.showTab("MS");
    if (typeof registerTab === "function") registerTab({ key: "MS", panel: "pMS", button: "tabMS", onShow: render });
    else console.error("Manastone tab registerTab not found");
    render();
    // self-test: group 4000 MP any-tier should be 13.75% per slot
    const g = DATA.groups[4000];
    if (g) {
      const p = lineChance(g, "MPMax", "Common");
      console.log(p > 0.1374 && p < 0.1376 ? "Manastone self-test OK: MP any-tier = 13.75%" : "Manastone self-test FAILED: MP = " + p);
    }
  }
  window.manastoneRender = render;
  boot();
})();
