# AION2 EU Craft Planner

A local calculator for AION 2 (EU servers). It plans crafting costs, compares craft-versus-buy decisions, finds the cheapest route for graded materials, works out soulbind reroll and Arcana odds, ranks the cheapest upgrades for your own character, and compares your server with the World Market. Prices come from the Questlog auction house and character data from the official AION 2 site, both through a small relay that runs on your own computer.

## Install

### Option A: Windows program (no Python needed)

1. Open the **Releases** page of this repository and download the newest `AION2CraftPlanner-X.Y.zip`.
2. Extract the whole zip, then run `AION2CraftPlanner.exe`.
3. Your browser opens the calculator at http://127.0.0.1:8765/. Use the **Exit app** button to stop it.

Windows SmartScreen may warn because the program is not code-signed. Only run builds you trust.

### Option B: Python (any OS)

Requires Python 3.10+. No extra packages.

- Windows: extract the repository, then double-click `Start Calculator.bat`.
- Mac/Linux: run `python3 local_planner.py`.

Do not open `calculator.html` directly. Fetching prices and characters needs the included local relay.

## The tabs

The tab bar has two drop-down groups and one stand-alone tab.

### Crafting & Market

- **Crafting Prices**: Plans the Star, Dark and Ebony Dragon Lord evolution chains, including the 25% combo chance. Fetch Prices refreshes the selected chain or all supported chains. Owned materials reduce the totals, which show Cash to spend and Full material value. It also has a Balaur buy-or-craft table, a shopping list, and a recipe editor (edit quantities, add stages or families, export and import recipes). "No procs" mode gives a safe budget; Expected mode estimates savings.
- **Splendent Prices**: Craft versus buy for Artisan's Splendent items, worked out from the game's recipe data (materials, mastery success rates, the 25% combo roll). Shows the cheapest place to buy, the margin, and the profit after fees, and which side (your server or the World Market) is better to sell on.
- **Material Prices**: Current lowest price of every crafting and gathering material, with price changes since the last fetch.
- **Owned Materials**: Record what you own, filter and sort by value, and import your inventory. "Net if sold" subtracts the sale fee and the listing registration fee. Quantities feed the Planner.
- **Cooking**: Whether crafting food to sell is worth it, using market prices for market ingredients and editable vendor prices (Kina) for vendor ingredients.
- **Odyle Morphing**: The cheapest way to get each graded material: buy it, morph the same-grade Odyle, or break down a higher grade. Pick a cell to see the route step by step.
- **Server vs World Market**: Compares your server with the World Market for every item, for buying and for selling, after the sale tax (20% on the World Market) and the registration fee.

### Upgrades

- **Upgrades**: Ranks every enhancement, Amplify and soulbind reroll option for your loaded character by Kina per 1% damage, using your damage model. It groups steps when buying them together is cheaper, charts cumulative cost against damage, and has a budget filter (hide options above an amount, or keep only the best route up to a total; amounts accept K, M and B, for example 150K or 1.7M).
- **Soulbind Odds**: The reroll calculator. Pick the slot, the stat you want and your current lines, lock lines you want to keep, and see the odds. Set a fodder price and Sync Stones in the Reroll cost box for expected costs. A reroll tracker logs your rerolls per slot and item.
- **Soulbind Pools**: The stats each slot can roll, with odds, per class. Pools are editable and saved in your browser.
- **Arcana**: Odds for Arcana cards (Chalice, Parchment, Compass, Bell, Mirror). List the skills you are hunting and the level each one needs, and see the chance for one card and how many cards give a 50%, 90% or 99% chance.

### Character

Look up an EU character by name and server, paste a character link, or load the `characters.json` file that the Questlog app keeps on your PC. The tab shows equipment and soulbind lines and holds the damage model and reroll advice below.

## Prices and servers

- 46 EU servers are supported, 23 Elyos and 23 Asmodian. Prices are cached separately per server.
- The server menu also offers the EU Elyos and EU Asmodian **World Markets**. Tick "Use Global Market prices when cheaper" and every buying calculation uses the cheaper of your server and the World Market.
- Price history keeps up to 40 price points per item and server, with a chart and the biggest rises and drops. Open it from the **Price history** button at the bottom of the page.

## Damage model and reroll advice

The model ranks soulbind rerolls and upgrades by modeled damage. It is a comparison tool, not an exact damage predictor.

- It follows a community damage formula for PvE bosses and ignores Boss Defense, Power Shard and Attack Bonus. Every value is editable. The fields start with sample values, so replace them with your own stats.
- Critical hit chance is capped at 50%. Boss Critical Hit Resist defaults to an estimated 1,200 for Ludra on Global, so adjust it if your game shows a different chance.
- Combat Speed counts as extra hits per second, scaled by a "counts for" percentage (100% means all your damage speeds up).
- Skills (Gladiator for now) use per-level damage data. Enter each skill's total level and its share of your damage.
- Passives (Gladiator) convert each rank into the stats it gives. Buff uptimes are editable.
- Every line is compared at its maximum roll, both your current lines and the possible rerolls.
- Reroll ranking simulates your next rerolls (10 by default), including the fact that a removed stat returns to the pool. Ties go to the line with the lowest pool chance.
- Skill lines sitting exactly on a Specialty level (8, 12, 16 or 20) are never suggested for rerolling, and Move Speed on earrings and boots is never suggested either. Set "Protect Specialty levels and kept lines" to 0 to allow both.
- Specialty options are not valued by the model, and other classes' skills count as 0 until their data is added.

To add a class, add lines to `DMG_SKILL_LIST` (skills) in `src/scripts/01f-skill-data.js`, or to the passives table in the damage model. See [BUILD.md](BUILD.md) for how to rebuild after editing.

### Set my current lines

The official site can lag behind the game, so a line you just rolled may not show up yet. Under the reroll table, each equipped slot has an editor: pick the stat you rolled and the advice updates at once. A stat the item already has cannot be picked, because a reroll can never land on it. Edits are remembered in your browser per character and item, and they clear when the loaded data shows the same lines.

## Status, backup and updates

- The **Status** button (bottom left) shows whether every part of the page loaded, recent errors, and how much browser storage you use.
- Status also has **Download backup** and **Restore from backup**. They save and restore every setting stored in your browser for this address. Make a backup before you clear your browser or move to a new address.
- The **Self-test** button checks the calculations.
- The page checks the newest GitHub release and shows a banner when a newer version exists.

## Privacy and limits

- The relay listens on 127.0.0.1 only and accepts only requests from the calculator page.
- It contacts only Questlog (auction house prices and the item list) and the official AION 2 character pages, for EU servers only. Nothing is sent anywhere else.
- Character requests are spaced out and cached for 10 minutes; Questlog prices are cached for 2 minutes and the item list for an hour.
- Prices, owned items, recipe edits, model settings, line edits, price history and the reroll tracker are saved in your browser. Use Status, Download backup, and Export prices or Export recipes to keep copies.
- Initial Quai prices are an old snapshot. Click Fetch Prices before relying on them.
- Dragon Lord intermediates are not bought automatically. Balaur is the only material sub-recipe.

## For developers

The page is built from small files in `src/`. [BUILD.md](BUILD.md) explains how to edit, build, test and publish a release, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) lists the scripts in load order and which functions each one changes.
