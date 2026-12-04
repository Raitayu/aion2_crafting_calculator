# Patch map

Made by `tools/patch_map.py`. Read-only overview of how the scripts in `src/scripts` depend on each other. Rebuild it any time with `python tools/patch_map.py`.

## Load order

| # | Script | Size | Lines |
|---|---|---|---|
| 1 | 00-speed-v8-pre.js | 0.4 KB | 7 |
| 2 | 01-Other.js | 178.8 KB | 666 |
| 3 | 02-paste-stats-v4.js | 9.8 KB | 67 |
| 4 | 03-ui-layout-v5.js | 3.6 KB | 43 |
| 5 | 04-ov-collapse-v6.js | 1.4 KB | 24 |
| 6 | 05-speed-v8.js | 2.8 KB | 35 |
| 7 | 06-soulbind-redistribution-v9.js | 6.0 KB | 151 |
| 8 | 07-soulbind-redistribution-v10-best.js | 0.7 KB | 20 |
| 9 | 08-char-json-full-v3.js | 121.6 KB | 111 |
| 10 | 09-upgrades-tab-v3.js | 33.3 KB | 390 |
| 11 | 10-upgrades-note-top-v1.js | 0.9 KB | 22 |
| 12 | 11-upgrades-open-soulbind-v1.js | 3.9 KB | 98 |
| 13 | 12-speed-v9.js | 5.3 KB | 78 |
| 14 | 13-passive-values-v1.js | 5.3 KB | 92 |
| 15 | 14-arcana-tab-v4.js | 16.7 KB | 194 |
| 16 | 15-char-page-v5.js | 13.7 KB | 171 |
| 17 | 16-char-pic-v1.js | 3.0 KB | 47 |
| 18 | 17-odyle-v2.js | 10.4 KB | 143 |
| 19 | 18-questlog-v4.js | 22.3 KB | 270 |
| 20 | 19-upgrades-v1.js | 2.5 KB | 46 |
| 21 | 20-recipes-v2.js | 81.8 KB | 168 |
| 22 | 21-gamedata-v1.js | 81.8 KB | 120 |
| 23 | 22-stones-v1.js | 1.4 KB | 23 |
| 24 | 23-owned-import-v2.js | 61.0 KB | 67 |
| 25 | 24-owned-sort-v1.js | 2.7 KB | 44 |
| 26 | 25-combat-buffs-v11.js | 17.2 KB | 225 |
| 27 | 25b-build-apply-v12.js | 2.0 KB | 61 |
| 28 | 26-tab-groups-v1.js | 5.2 KB | 85 |
| 29 | 27-crit-attack-flat-v1.js | 0.9 KB | 19 |
| 30 | 28-apply-stale-v1.js | 5.4 KB | 125 |
| 31 | 29-status-v1.js | 8.5 KB | 128 |
| 32 | 30-soulbind-tracker-v1.js | 6.2 KB | 92 |
| 33 | 31-price-robust-v1.js | 4.4 KB | 92 |
| 34 | 32-price-history-v1.js | 6.7 KB | 85 |
| 35 | 33-budget-filter-v1.js | 6.2 KB | 132 |
| 36 | 34-selftest-v1.js | 11.1 KB | 161 |

## Functions changed by more than one script

Read each row left to right: the first entry is the original, the others replace or wrap it, in load order. The last one is what actually runs.

| Function | Scripts, in load order |
|---|---|
| `dmgHtml` | 01-Other (declared, line 423) → 02-paste-stats-v4 (set on window, line 50) → 03-ui-layout-v5 (set on window, line 11) → 04-ov-collapse-v6 (set on window, line 11) → 05-speed-v8 (set on window, line 32) → 13-passive-values-v1 (set on window, line 53) → 25-combat-buffs-v11 (set on window, line 185) |
| `showTab` | 01-Other (declared, line 622) → 09-upgrades-tab-v3 (set on window, line 368) → 14-arcana-tab-v4 (set on window, line 181) → 17-odyle-v2 (set on window, line 138) → 18-questlog-v4 (set on window, line 265) → 28-apply-stale-v1 (set on window, line 67) |
| `applySnapshot` | 01-Other (declared, line 603) → 09-upgrades-tab-v3 (set on window, line 380) → 18-questlog-v4 (set on window, line 72) → 31-price-robust-v1 (set on window, line 39) → 32-price-history-v1 (set on window, line 20) |
| `renderChar` | 01-Other (declared, line 443) → 03-ui-layout-v5 (set on window, line 36) → 08-char-json-full-v3 (set on window, line 91) → 12-speed-v9 (set on window, line 74) → 15-char-page-v5 (set on window, line 161) |
| `dmgModelBase` | 01-Other (declared, line 353) → 02-paste-stats-v4 (set on window, line 9) → 25-combat-buffs-v11 (set on window, line 86) → 27-crit-attack-flat-v1 (set on window, line 8) |
| `dmgSheet` | 01-Other (declared, line 351) → 05-speed-v8 (set on window, line 12) → 13-passive-values-v1 (set on window, line 30) → 25-combat-buffs-v11 (set on window, line 77) |
| `dmgWire` | 01-Other (declared, line 439) → 02-paste-stats-v4 (set on window, line 59) → 03-ui-layout-v5 (set on window, line 30) → 04-ov-collapse-v6 (set on window, line 19) |
| `__v12LastRank` | 25b-build-apply-v12 (set on window, line 5) → 25b-build-apply-v12 (set on window, line 10) → 28-apply-stale-v1 (set on window, line 48) → 28-apply-stale-v1 (set on window, line 53) → 29-status-v1 (set on window, line 120) |
| `dmgApplyBase` | 01-Other (declared, line 363) → 02-paste-stats-v4 (set on window, line 19) → 25-combat-buffs-v11 (set on window, line 108) |
| `dmgApplyJson` | 02-paste-stats-v4 (set on window, line 32) → 15-char-page-v5 (set on window, line 167) → 25-combat-buffs-v11 (set on window, line 121) |
| `dmgRank` | 01-Other (declared, line 409) → 25b-build-apply-v12 (set on window, line 7) → 28-apply-stale-v1 (set on window, line 61) |
| `dmgSkillFactor` | 01-Other (declared, line 323) → 05-speed-v8 (set on window, line 10) → 25-combat-buffs-v11 (set on window, line 97) |
| `doRender` | 01-Other (declared, line 67) → 18-questlog-v4 (set on window, line 132) → 21-gamedata-v1 (set on window, line 55) |
| `fetchSnapshot` | 01-Other (declared, line 602) → 18-questlog-v4 (set on window, line 57) → 31-price-robust-v1 (set on window, line 21) |
| `renderCrafts` | 01-Other (declared, line 608) → 18-questlog-v4 (set on window, line 137) → 20-recipes-v2 (set on window, line 157) |
| `renderOwned` | 01-Other (declared, line 108) → 18-questlog-v4 (set on window, line 120) → 23-owned-import-v2 (set on window, line 18) |
| `__dmgDefer` | 00-speed-v8-pre (set on window, line 5) → 12-speed-v9 (set on window, line 72) |
| `__v12Apply` | 25b-build-apply-v12 (set on window, line 4) → 25b-build-apply-v12 (set on window, line 54) → 25b-build-apply-v12 (set on window, line 57) → 28-apply-stale-v1 (set on window, line 83) → 28-apply-stale-v1 (set on window, line 86) |
| `allMaterials` | 01-Other (declared, line 83) → 23-owned-import-v2 (set on window, line 13) |
| `cache` | 01-Other (declared, line 47) → 18-questlog-v4 (set on window, line 96) |
| `compute` | 01-Other (declared, line 54) → 21-gamedata-v1 (set on window, line 51) |
| `dmgApply` | 01-Other (declared, line 325) → 13-passive-values-v1 (set on window, line 38) |
| `dmgIsSkill` | 01-Other (declared, line 312) → 13-passive-values-v1 (set on window, line 47) |
| `dmgModel` | 01-Other (declared, line 324) → 13-passive-values-v1 (set on window, line 44) |
| `dmgRollout` | 01-Other (declared, line 368) → 05-speed-v8 (set on window, line 14) |
| `dmgSkillSteps` | 01-Other (declared, line 326) → 25-combat-buffs-v11 (set on window, line 168) |
| `fodderGroups` | 01-Other (declared, line 192) → 19-upgrades-v1 (set on window, line 16) |
| `readable` | 01-Other (declared, line 49) → 18-questlog-v4 (set on window, line 114) |
| `renderCook` | 01-Other (declared, line 120) → 21-gamedata-v1 (set on window, line 93) |
| `renderRefresh` | 01-Other (declared, line 597) → 31-price-robust-v1 (set on window, line 84) |
| `renderSoul` | 01-Other (declared, line 504) → 30-soulbind-tracker-v1 (set on window, line 85) |
| `save` | 01-Other (declared, line 47) → 29-status-v1 (set on window, line 106) |
| `soulOutcome` | 01-Other (declared, line 158) → 06-soulbind-redistribution-v9 (set on window, line 135) |
| `soulRuns` | 01-Other (declared, line 196) → 06-soulbind-redistribution-v9 (set on window, line 60) |
| `soulSim` | 01-Other (declared, line 134) → 06-soulbind-redistribution-v9 (set on window, line 108) |

## 01-Other.js outline

666 lines, 179 KB, 7 lines longer than 1,500 characters (hard to read on GitHub). Top-level functions and variables, in file order:

| Line | Name | Lines until next |
|---|---|---|
| 2 | `DATA` | 2 |
| 4 | `APP_VERSION` | 1 |
| 5 | `$` | 1 |
| 6 | `store` | 1 |
| 7 | `E` | 1 |
| 8 | `GROUPS` | 1 |
| 9 | `VENDOR_DEFAULT` | 1 |
| 10 | `COOK` | 16 |
| 26 | `KG` | 1 |
| 27 | `SOUL_BUILTIN` | 1 |
| 28 | `SOUL_EXTRA_POOLS` | 2 |
| 30 | `SOUL_ARMOR_POOLS` | 6 |
| 36 | `SOUL_LINES` | 1 |
| 37 | `cookingNames` | 1 |
| 38 | `defaultPack` | 1 |
| 39 | `validatePack` | 1 |
| 40 | `state` | 3 |
| 43 | `pack` | 1 |
| 44 | `catalog` | 0 |
| 44 | `server` | 1 |
| 45 | `normalize` | 2 |
| 47 | `cache` | 0 |
| 47 | `save` | 1 |
| 48 | `dt` | 1 |
| 49 | `readable` | 1 |
| 50 | `prices` | 1 |
| 51 | `recipes` | 1 |
| 52 | `info` | 1 |
| 53 | `choice` | 1 |
| 54 | `compute` | 8 |
| 62 | `fillStages` | 1 |
| 63 | `change` | 1 |
| 64 | `names` | 1 |
| 65 | `busyR` | 0 |
| 65 | `render` | 1 |
| 66 | `setInv` | 1 |
| 67 | `doRender` | 16 |
| 83 | `allMaterials` | 1 |
| 84 | `MAT_FACTION` | 1 |
| 85 | `matFaction` | 1 |
| 86 | `matFits` | 1 |
| 87 | `matGroup` | 1 |
| 88 | `matRows` | 5 |
| 93 | `MAT_RARITIES` | 1 |
| 94 | `matRarity` | 6 |
| 100 | `matChg` | 1 |
| 101 | `renderMat` | 7 |
| 108 | `renderOwned` | 9 |
| 117 | `vendorPrice` | 1 |
| 118 | `unitCost` | 1 |
| 119 | `listingsOf` | 1 |
| 120 | `renderCook` | 12 |
| 132 | `soulPools` | 1 |
| 133 | `pct` | 1 |
| 134 | `soulSim` | 2 |
| 136 | `soulKey` | 1 |
| 137 | `soulBis` | 1 |
| 138 | `SOUL_CLASSES` | 1 |
| 139 | `SOUL_HIGH` | 1 |
| 140 | `soulSkillKind` | 1 |
| 141 | `soulIsSkill` | 1 |
| 142 | `soulClassName` | 1 |
| 143 | `soulClassSelect` | 1 |
| 144 | `soulPoolFor` | 5 |
| 149 | `soulRateNote` | 5 |
| 154 | `soulGroup` | 1 |
| 155 | `soulOptions` | 2 |
| 157 | `soulLabel` | 1 |
| 158 | `soulOutcome` | 13 |
| 171 | `soulWantedOptions` | 6 |
| 177 | `LOCK_ICON` | 1 |
| 178 | `FODDER_LIST` | 1 |
| 179 | `FODDER_KEYS` | 1 |
| 180 | `FODDER_PLURAL` | 1 |
| 181 | `FODDER_BUNDLED` | 1 |
| 182 | `fodderStats` | 10 |
| 192 | `fodderGroups` | 1 |
| 193 | `fodderAt` | 1 |
| 194 | `fodderChoice` | 1 |
| 195 | `SOUL_RUNS_CACHE` | 1 |
| 196 | `soulRuns` | 22 |
| 218 | `soulCostInfo` | 4 |
| 222 | `soulCostStats` | 2 |
| 224 | `soulCostBlock` | 8 |
| 232 | `soulCostCompare` | 7 |
| 239 | `soulCostPanel` | 11 |
| 250 | `CHAR_SLOTS` | 1 |
| 251 | `CHAR_GRADE` | 1 |
| 252 | `charParseLink` | 2 |
| 254 | `charGet` | 3 |
| 257 | `charStatus` | 1 |
| 258 | `charPlain` | 1 |
| 259 | `charSelectOptions` | 3 |
| 262 | `charLookup` | 9 |
| 271 | `charLoad` | 9 |
| 280 | `charOpenInSoulbind` | 8 |
| 288 | `charLines` | 1 |
| 289 | `DMG_DEFAULT` | 1 |
| 290 | `DMG_FIELDS` | 1 |
| 291 | `DMG_TARGET` | 1 |
| 292 | `DMG_STEPS` | 3 |
| 295 | `DMG_SKILL_LIST` | 1 |
| 296 | `DMG_PASSIVES` | 13 |
| 309 | `DMG_PASSIVE_BY` | 3 |
| 312 | `dmgIsSkill` | 1 |
| 313 | `DMG_KEEP` | 0 |
| 313 | `dmgCurSlot` | 1 |
| 314 | `dmgLocked` | 3 |
| 317 | `DMG_SKILL_BY` | 2 |
| 319 | `dmgSkillByName` | 2 |
| 321 | `DMG_G` | 1 |
| 322 | `dmgSkillHit` | 1 |
| 323 | `dmgSkillFactor` | 1 |
| 324 | `dmgModel` | 1 |
| 325 | `dmgApply` | 1 |
| 326 | `dmgSkillSteps` | 1 |
| 327 | `dmgSkillWarn` | 1 |
| 328 | `dmgSkillHtml` | 7 |
| 335 | `DMG_SHEETS_KEY` | 1 |
| 336 | `DMG_CORE` | 1 |
| 337 | `dmgCharKey` | 1 |
| 338 | `dmgSheetsLoad` | 1 |
| 339 | `dmgSheetsSave` | 1 |
| 340 | `dmgSyncChar` | 5 |
| 345 | `dmgSrc` | 1 |
| 346 | `dmgBanner` | 1 |
| 347 | `dmgAutoAI` | 4 |
| 351 | `dmgSheet` | 2 |
| 353 | `dmgModelBase` | 10 |
| 363 | `dmgApplyBase` | 1 |
| 364 | `dmgNum` | 1 |
| 365 | `dmgMid` | 1 |
| 366 | `DMG_ROLL_CACHE` | 1 |
| 367 | `dmgRng` | 1 |
| 368 | `dmgRollout` | 15 |
| 383 | `dmgMax` | 1 |
| 384 | `dmgMaxText` | 1 |
| 385 | `dmgLineVal` | 1 |
| 386 | `DMG_OV_KEY` | 1 |
| 387 | `dmgOvLoad` | 1 |
| 388 | `dmgOvSig` | 1 |
| 389 | `dmgOvSet` | 1 |
| 390 | `dmgOvGet` | 1 |
| 391 | `dmgLines` | 4 |
| 395 | `dmgOvHtml` | 6 |
| 401 | `dmgOvRefresh` | 8 |
| 409 | `dmgRank` | 14 |
| 423 | `dmgHtml` | 16 |
| 439 | `dmgWire` | 4 |
| 443 | `renderChar` | 17 |
| 460 | `renderSoulComparison` | 35 |
| 495 | `soulAdviceMulti` | 9 |
| 504 | `renderSoul` | 68 |
| 572 | `setSoul` | 4 |
| 576 | `missingSoulSlots` | 1 |
| 577 | `poolDraft` | 1 |
| 578 | `poolChoices` | 1 |
| 579 | `poolStatus` | 1 |
| 580 | `poolRows` | 3 |
| 583 | `syncSoulEditor` | 14 |
| 597 | `renderRefresh` | 4 |
| 601 | `required` | 1 |
| 602 | `fetchSnapshot` | 1 |
| 603 | `applySnapshot` | 2 |
| 605 | `refreshPrices` | 3 |
| 608 | `renderCrafts` | 9 |
| 617 | `verParts` | 1 |
| 618 | `isNewer` | 1 |
| 619 | `showBanner` | 1 |
| 620 | `checkUpdate` | 2 |
| 622 | `showTab` | 1 |
| 623 | `setSel` | 1 |
| 624 | `syncFees` | 1 |
| 625 | `applyUI` | 1 |
| 626 | `uiSet` | 1 |
| 627 | `setFee` | 12 |
| 639 | `parse` | 1 |
| 640 | `ingest` | 3 |
| 643 | `serverLabel` | 2 |
| 645 | `download` | 3 |
| 648 | `popFamilies` | 1 |
| 649 | `commit` | 1 |
| 650 | `parseInputs` | 1 |
| 651 | `renderEditor` | 1 |
| 652 | `doRenderEditor` | 15 |

## Possibly unused

Top-level names that appear exactly once in all scripts and `page.html`, which is the declaration itself. Check each before deleting; a name used only through a string such as `window['name']` would be missed here.

- none found
