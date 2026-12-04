# Patch map

Made by `tools/patch_map.py`. Read-only overview of how the scripts in `src/scripts` depend on each other. Rebuild it any time with `python tools/patch_map.py`.

## Load order

| # | Script | Size | Lines |
|---|---|---|---|
| 1 | 00-speed-pre.js | 0.4 KB | 7 |
| 2 | 01a-data-constants.js | 20.2 KB | 37 |
| 3 | 01b-planner-core.js | 12.3 KB | 47 |
| 4 | 01c-materials-owned-cooking.js | 10.2 KB | 50 |
| 5 | 01d-soulbind-engine.js | 23.2 KB | 256 |
| 6 | 01e-character-lookup.js | 5.9 KB | 40 |
| 7 | 01f-damage-defaults.js | 1.7 KB | 5 |
| 8 | 01f-skill-data.js | 36.4 KB | 4 |
| 9 | 01f-damage-model.js | 25.7 KB | 150 |
| 10 | 01g-damage-ui-character.js | 6.2 KB | 31 |
| 11 | 01h-soulbind-ui.js | 19.9 KB | 138 |
| 12 | 01i-price-refresh.js | 9.0 KB | 21 |
| 13 | 01j-app-shell.js | 13.2 KB | 50 |
| 14 | 02-paste-stats.js | 8.0 KB | 54 |
| 15 | 03-ui-layout.js | 3.0 KB | 38 |
| 16 | 04-ov-collapse.js | 1.4 KB | 24 |
| 17 | 05-speed.js | 0.5 KB | 11 |
| 18 | 08-char-json-full.js | 121.6 KB | 111 |
| 19 | 09-upgrades-tab.js | 33.3 KB | 390 |
| 20 | 10-upgrades-note-top.js | 0.9 KB | 22 |
| 21 | 11-upgrades-open-soulbind.js | 3.9 KB | 98 |
| 22 | 12-roll-cache.js | 5.4 KB | 78 |
| 23 | 13-passive-values.js | 3.4 KB | 57 |
| 24 | 14-arcana-tab.js | 16.7 KB | 194 |
| 25 | 15-char-page.js | 13.7 KB | 171 |
| 26 | 16-char-pic.js | 3.0 KB | 47 |
| 27 | 17-odyle.js | 10.4 KB | 143 |
| 28 | 18-questlog.js | 22.3 KB | 270 |
| 29 | 19-upgrades.js | 2.5 KB | 46 |
| 30 | 20-recipes.js | 81.8 KB | 168 |
| 31 | 21-gamedata.js | 81.8 KB | 120 |
| 32 | 22-stones.js | 1.4 KB | 23 |
| 33 | 23-owned-import.js | 61.0 KB | 67 |
| 34 | 24-owned-sort.js | 2.7 KB | 44 |
| 35 | 25-combat-buffs.js | 17.6 KB | 229 |
| 36 | 25b-build-apply.js | 2.0 KB | 61 |
| 37 | 26-tab-groups.js | 5.2 KB | 85 |
| 38 | 28-apply-stale.js | 5.4 KB | 125 |
| 39 | 29-status.js | 8.5 KB | 128 |
| 40 | 30-soulbind-tracker.js | 6.2 KB | 92 |
| 41 | 31-price-robust.js | 4.4 KB | 92 |
| 42 | 32-price-history.js | 6.7 KB | 85 |
| 43 | 33-budget-filter.js | 6.2 KB | 132 |
| 44 | 34-selftest.js | 11.1 KB | 161 |

## Functions changed by more than one script

Read each row left to right: the first entry is the original, the others replace or wrap it, in load order. The last one is what actually runs.

| Function | Scripts, in load order |
|---|---|
| `dmgHtml` | 01g-damage-ui-character (declared, line 1) → 02-paste-stats (set on window, line 37) → 03-ui-layout (set on window, line 11) → 04-ov-collapse (set on window, line 11) → 05-speed (set on window, line 8) → 13-passive-values (set on window, line 18) → 25-combat-buffs (set on window, line 189) |
| `showTab` | 01j-app-shell (declared, line 6) → 09-upgrades-tab (set on window, line 368) → 14-arcana-tab (set on window, line 181) → 17-odyle (set on window, line 138) → 18-questlog (set on window, line 265) → 28-apply-stale (set on window, line 67) |
| `applySnapshot` | 01i-price-refresh (declared, line 7) → 09-upgrades-tab (set on window, line 380) → 18-questlog (set on window, line 72) → 31-price-robust (set on window, line 39) → 32-price-history (set on window, line 20) |
| `dmgWire` | 01g-damage-ui-character (declared, line 17) → 02-paste-stats (set on window, line 46) → 03-ui-layout (set on window, line 30) → 04-ov-collapse (set on window, line 19) |
| `renderChar` | 01g-damage-ui-character (declared, line 21) → 08-char-json-full (set on window, line 91) → 12-speed (set on window, line 74) → 15-char-page (set on window, line 161) |
| `__v12LastRank` | 25b-build-apply (set on window, line 5) → 25b-build-apply (set on window, line 10) → 28-apply-stale (set on window, line 48) → 28-apply-stale (set on window, line 53) → 29-status (set on window, line 120) |
| `dmgApplyJson` | 02-paste-stats (set on window, line 19) → 15-char-page (set on window, line 167) → 25-combat-buffs (set on window, line 125) |
| `dmgRank` | 01f-damage-model (declared, line 136) → 25b-build-apply (set on window, line 7) → 28-apply-stale (set on window, line 61) |
| `doRender` | 01b-planner-core (declared, line 31) → 18-questlog (set on window, line 132) → 21-gamedata (set on window, line 55) |
| `fetchSnapshot` | 01i-price-refresh (declared, line 6) → 18-questlog (set on window, line 57) → 31-price-robust (set on window, line 21) |
| `renderCrafts` | 01i-price-refresh (declared, line 12) → 18-questlog (set on window, line 137) → 20-recipes (set on window, line 157) |
| `renderOwned` | 01c-materials-owned-cooking (declared, line 26) → 18-questlog (set on window, line 120) → 23-owned-import (set on window, line 18) |
| `__dmgDefer` | 00-speed-pre (set on window, line 5) → 12-speed (set on window, line 72) |
| `__v12Apply` | 25b-build-apply (set on window, line 4) → 25b-build-apply (set on window, line 54) → 25b-build-apply (set on window, line 57) → 28-apply-stale (set on window, line 83) → 28-apply-stale (set on window, line 86) |
| `allMaterials` | 01c-materials-owned-cooking (declared, line 1) → 23-owned-import (set on window, line 13) |
| `cache` | 01b-planner-core (declared, line 11) → 18-questlog (set on window, line 96) |
| `compute` | 01b-planner-core (declared, line 18) → 21-gamedata (set on window, line 51) |
| `dmgApplyBase` | 01f-damage-model (declared, line 86) → 25-combat-buffs (set on window, line 112) |
| `dmgModelBase` | 01f-damage-model (declared, line 76) → 25-combat-buffs (set on window, line 88) |
| `dmgSheet` | 01f-damage-model (declared, line 67) → 25-combat-buffs (set on window, line 77) |
| `dmgSkillFactor` | 01f-damage-model (declared, line 36) → 25-combat-buffs (set on window, line 101) |
| `dmgSkillSteps` | 01f-damage-model (declared, line 42) → 25-combat-buffs (set on window, line 172) |
| `fodderGroups` | 01d-soulbind-engine (declared, line 61) → 19-upgrades (set on window, line 16) |
| `readable` | 01b-planner-core (declared, line 13) → 18-questlog (set on window, line 114) |
| `renderCook` | 01c-materials-owned-cooking (declared, line 38) → 21-gamedata (set on window, line 93) |
| `renderRefresh` | 01i-price-refresh (declared, line 1) → 31-price-robust (set on window, line 84) |
| `renderSoul` | 01h-soulbind-ui (declared, line 45) → 30-soulbind-tracker (set on window, line 85) |
| `save` | 01b-planner-core (declared, line 11) → 29-status (set on window, line 106) |

## Possibly unused

Top-level names that appear exactly once in all scripts and `page.html`, which is the declaration itself. Check each before deleting; a name used only through a string such as `window['name']` would be missed here.

- `CHAR_GRADE` (01e-character-lookup line 2)
- `dmgMid` (01f-damage-model line 88)
