# Loot Delve: working notes for Claude

Read this first on any machine (PC, Mac, phone/cloud session). It is the handoff between sessions; chat history does not sync, this file does. Keep it current when the state of the project changes.

## What it is

A mobile-first, number-driven dungeon grinder (auto-battle, loot, builds, gacha) in the spirit of Just Loot and LOOTFALL, but original. Product truth: `PRODUCT.md`. Visual system: "Scrying Ring" in `DESIGN.md` (direction contract in `.impeccable/surfaces/src-screens-fightview-tsx.md`). Plan: web first, then iOS via TestFlight.

## Run it

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # type-check + production build
npm run lint
```

On Tommy's Windows PC, Node lives in WSL2 via nvm: run npm through `wsl -e bash -ic "..."` (interactive shell so nvm loads). The repo lives at `C:\Users\Tommy\Claude Projects\loot-delve`.

## Code map

- `src/game/`: all rules as plain TypeScript, no React. Simulate balance headless with `npx tsx` scripts.
  - `balance.ts` every tunable number; `engine.ts` tick, combat, kills, actions, save/load
  - `items.ts`, `monsters.ts`, `skills.ts`, `heroes.ts` + `gacha.ts`, `pets.ts`, `tree.ts` (8-class passive wheel), `tiers.ts` (difficulty tiers and depth), `rooms.ts` (room choice after bosses), `minigames.ts` (torches, boosts, game list), `arcade.ts` (wheel, descent, vault and fishing rules and payouts), `dev.ts` (developer console actions)
- `src/screens/`: one component per screen; `games/` holds the four mini-games
- `src/ui/`: shared primitives (Button, Sheet dialog, Gold/Gems, Stars, Tag, Delta, Icon set, Sprite, Bar, Segmented)
- `src/styles/`: `tokens.css` (all colours/sizes; names match DESIGN.md), `base.css`, `ui.css`, per-screen files
- `public/sprites/`: RLTiles monster/pet/room tiles + owner-supplied hero portraits (see `CREDITS.md`)

## Rules to keep

- Saves are localStorage. `normalizeSave()` in `engine.ts` fills missing fields with defaults; add new state fields there and in `newGame()`. Never gate loading on the version number alone; unreadable saves are backed up, never overwritten. `saveGame` refuses to write non-finite numbers and `normalizeSave` repairs them: a dev page hot-reloading new engine code keeps its old in-memory state (missing new fields), which once turned gold into NaN/null. Reload the page after adding state fields.
- Combat events (`state.events`) are transient and stripped from saves.
- Monsters: one theme per 6 floors (5 themes cover a tier's 30 floors), no human or jester enemies, trolls and ogres together.
- Difficulty tiers (`tiers.ts`): `floor` is 1-30 within `tier`; scale monsters, gold and item levels with `depth(state)` (tier*30+floor), and shop/mini-game rewards with `deepest(state)`. Never use `floor` or `maxFloor` for scaling.
- Rarity colours are sacred (gear, heroes, pets only). Torch Amber only marks the next action. No emoji/Unicode icons: add SVGs to `src/ui/Icon.tsx`.
- Don't copy names, art or levels from other games.
- Dev console: tap the "Loot Delve" title 5 times (any build) or run a dev build; the wrench in the top bar opens it.

## Status (update this)

Done: auto-battle and floors, loot and affixes, 4 active skills, passive tree (8 classes), hero gacha (gems, pity, stars, summon animation), pets, room choice, v0.1 UI on the design system, mini-games in the Fortune Mill vein (Delver’s Wheel: stake gold for multipliers/prizes; The Descent: push-your-luck shaft; Vault Cracking: pins lift chest rarity Common→Mythic; Underlake Angling: hold to keep the catch bar on the fish, rarity sets fight and prize, Rare+ fish carry gear of their rarity, tuning in `FISH_TUNING`, checked headless with a simulated player; each costs a torch, Back before committing refunds it; fragments buy summons; 10-min boosts), floating damage numbers, speed button (1x/2x/4x), developer console. Bag starts at 80 slots, +10 per upgrade (12 max, gold cost doubles). Shop (Gear tab → Shop, `src/game/shop.ts`): 3 gear pieces 3 item levels above your deepest floor, a torch and 2 random supplies (fragments, gold→gems, a boost, a pet egg); free restock every 4h or 20 gems; bag upgrades also sold there. Shop and bag checked at 375px. Runs (2026-11-24): a run starts at camp and ends on death or "Return to camp" (floor map sheet); death pauses everything and the Fight tab shows camp (`CampView.tsx`) with the run's report (floors, kills, elites, bosses, gold, XP, loot by rarity, best drop, time, killer); the next run starts on any unlocked tier at floor 1 or a checkpoint every 15 floors once reached (`checkpointsFor`); within a run the floor chevrons only step back to floors this run reached (`floorLimit`); tiers change only at camp. Elites (`monsters.ts`): non-boss fights roll an elite more often with depth (4% up to 30%) with one modifier (Armoured, Frenzied, Vampiric, Giant, Brutal), x1.6 HP, x3 gold and XP, always drop with extra luck. Dev console has "Die (end the run)". Difficulty tiers: Seraphic, Mortal, Fallen, Demonic, Voidborn, Oblivion; 30 floors each of 5 fights (the 5th is the boss), themes 6 floors each; beating floor 30's boss opens the next tier; each tier replays deeper (Mortal floor 1 = depth 31) with extra loot luck. Monster curve (2026-11-24) is polynomial times a mild exponential in depth so early floors bite and late tiers stay hard; `scripts/sim-balance.ts <hours>` runs a greedy headless player and prints time, level and deaths per depth, hourly snapshots and where the gold went; add `strong` to also hatch and level pets, salvage up to Epic, reforge, upgrade and enchant equipped gear and buy bag space (it keeps +3 gear and reforges it rather than swapping it for a slightly better drop); heal between fights is 6% (`REGEN_BETWEEN_FIGHTS`). Floor bar: "Seraphic · Floor 12" as one tappable title over a carved depth arc (`DepthTrack.tsx`: 30 floors in five theme bands, best floor, last-floor gate); tapping either opens the floor map and tier picker. Visual redesign "Scrying Ring" finished (chosen 2026-11-24 over Lit Glass and Foil Pull; `DESIGN.md` documents it): carved circle Fight screen, ledgers instead of stacked cards, slabs with bracket corners, every sprite in a ring medallion, Marcellus inscriptions and Barlow figures, combat tracks in bone/white-hot/frost (never rarity, gold or gem hues), damage numbers spread around the ring, one torch per view; the passive tree opens as the whole wheel (branch names lettered round the ring like a dial) and a tap zooms in on that spot; all screens and mini-games checked at 375px. The bag list holds still while the Gear tab is open (combat loot joins at the bottom). Bag filters: type, rarity, and sort (Newest, Rarity, Upgrade); view-only, not saved. A full bag never auto-sells unless the player sets the sell filter (Never/Common/Rare/Epic); Legendary and Mythic are never auto-sold and the bag can go over its cap.

What's left (2026-11-24). Working order now: 2, then 1, then 3; the rest after.
- [x] 2. Blacksmith and Enchanter (done 2026-11-24, `src/game/forge.ts`, `ForgeSheet.tsx`; opened from an item's sheet, bag or equipped). Blacksmith: upgrade +1 to +10 (base stats +8% each; +6 and up 85/75/60/50/40% chance, a miss only costs the gold), Reforge to the deepest item level (rerolls numbers, keeps stats, upgrade, enchantment). Enchanter: reroll an affix value, replace an affix with a stat the item lacks, one enchantment line on Epic+ (gold find, skill damage, cooldowns, pet damage, skill healing, loot luck; `gearEffects` in engine). All gold for now, priced in kills of gold at the item level x rarity; salvage (item 3) should add dust to Replace and Enchant.
- [x] 1. More active skills (done 2026-11-24, `skills.ts`): eight class skills, each needs level 10 + 3 points in its class (`skillLocked` in engine; a respec below 3 keeps the rank but it stops firing): Shield Wall (warrior, damage cut), Blood Frenzy (berserker, attack speed), Ambush (thief, sure crit), Volley (ranger, 5 arrows), Frost Nova (mage, freezes the monster's next blow), Drain Life (warlock, heals), Bone Spear (necromancer, scales with pet damage), Holy Light (paladin, heal + smite). Skills tab splits Core and Class skills. 4 slots stored, the 4th opens at level 20 (`SLOT_LEVELS`); `loadGame` pads old 3-slot saves and missing skills.
- [x] 3. Salvage (done 2026-11-24): `salvage`/`salvageUpTo`/`SALVAGE_YIELD` in engine; Common 1 iron, Rare 3 iron, Epic 2 dust, Legendary 6 dust, Mythic 20 dust (`state.materials`). Iron: every upgrade costs 2x the target level (+1 needs 2, +10 needs 20), reforge 10. Dust: Replace affix 1-5, Enchant 3-8 by rarity (`forge.ts`). Gear tab shows iron/dust, "Salvage commons", Salvage in the item sheet; the full-bag filter has a Sell/Salvage switch (`autoSalvage`), still never Legendary or Mythic.
- [ ] 0. Fishing feel test on a real phone (hold response, difficulty of Legendary/Mythic). Tommy only.
- [ ] 4. Mythic hero portrait (Mythic heroes use the text fallback).
- [x] 5. Balance pass (done 2026-11-26). Curve in `balance.ts`: hp 40 + 16·d^1.8·1.035^d, attack 8 + 2.6·d^1.3·1.035^d. Pet prices scale with kill gold at the deepest floor (`eggCost`, `petUpgradeCost` in `pets.ts`; egg 40 kills, level cost x1.15 per level). 12 h sims: strong player clears Seraphic in ~70 min (4 deaths by floor 10), Mortal in ~4 h, reaches depth 87-102 at 12 h (runs vary; one cleared Fallen at ~9.5 h), best pet ~20/30, and spends ~90% of its gold; the no-spend player walls around depth 70. Upgrades stay with the item they were hammered into (Tommy, 2026-11-26: no carry-over on swap; Reforge is how upgraded gear keeps up). Open: Demonic to Oblivion are untested beyond 12 h; re-run the sims after any big system change.
- [ ] Design review of UI added after the redesign (camp screen and run report, bag filters and sort, sell filter, elite label) against Scrying Ring, then document them in DESIGN.md.
- [x] 7. Dungeons (done 2026-11-30, `src/game/dungeons.ts`; camp ledger in `CampView.tsx`). Once floor 6's boss falls (`DUNGEON_UNLOCK`, first key free), main-floor bosses (15%) and elites (3%) drop keys (max 10, `state.keys`). A key opens one of four dungeons from camp: 10 fights + a boss at deepest depth - 2 (`run.dungeon`, `run.dungeonLevel`, `fightDepth` in engine), no rooms or checkpoints; death or the boss ends it, leaving keeps what was found. Iron Mine (3 iron a kill, +30 boss), Arcane Vault (1 dust a kill, +12 boss), Gilded Hoard (x2 gold, 60-kill hoard), Beast Den (6% egg a kill, 2 eggs boss); every boss drops Epic+ with extra luck. Strong sim (runs a dungeon when it dies with a key): ~8 dungeons in 4 h, about half cleared, main-floor pace unchanged. Monster sprites in `public/sprites/dungeons/` are code-drawn placeholders (`scripts/draw-dungeon-sprites.py`); `docs/art-prompts.md` has a prompt pack for real art (also the Mythic portrait and rune ring).
- [ ] 6. Scrying Ring art from Tommy when ready: monster portraits, a rune-ring texture (the code doesn't wait on them).

Ideas to plan (Tommy, 2026-11-24, not yet designed):
- Endless mode: floors past the cap that keep scaling, for leaderboards or bragging.

Before an App Store release: confirm the RLTiles sprite licence (the zip had none), then iOS via TestFlight.

Undecided: monetization (gems are earn-only), Android, cloud saves/accounts (saves are per-browser, so PC and phone progress are separate).
