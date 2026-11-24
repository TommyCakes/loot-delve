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

Done: auto-battle and floors, loot and affixes, 4 active skills, passive tree (8 classes), hero gacha (gems, pity, stars, summon animation), pets, room choice, v0.1 UI on the design system, mini-games in the Fortune Mill vein (Delver’s Wheel: stake gold for multipliers/prizes; The Descent: push-your-luck shaft; Vault Cracking: pins lift chest rarity Common→Mythic; Underlake Angling: hold to keep the catch bar on the fish, rarity sets fight and prize, Rare+ fish carry gear of their rarity, tuning in `FISH_TUNING`, checked headless with a simulated player; each costs a torch, Back before committing refunds it; fragments buy summons; 10-min boosts), floating damage numbers, speed button (1x/2x/4x), developer console. Bag starts at 80 slots, +10 per upgrade (12 max, gold cost doubles). Shop (Gear tab → Shop, `src/game/shop.ts`): 3 gear pieces 3 item levels above your deepest floor, a torch and 2 random supplies (fragments, gold→gems, a boost, a pet egg); free restock every 4h or 20 gems; bag upgrades also sold there. Shop and bag checked at 375px. Runs (2026-11-24): a run starts at camp and ends on death or "Return to camp" (floor map sheet); death pauses everything and the Fight tab shows camp (`CampView.tsx`) with the run's report (floors, kills, elites, bosses, gold, XP, loot by rarity, best drop, time, killer); the next run starts on any unlocked tier at floor 1 or a checkpoint every 15 floors once reached (`checkpointsFor`); within a run the floor chevrons only step back to floors this run reached (`floorLimit`); tiers change only at camp. Elites (`monsters.ts`): non-boss fights roll an elite more often with depth (4% up to 30%) with one modifier (Armoured, Frenzied, Vampiric, Giant, Brutal), x1.6 HP, x3 gold and XP, always drop with extra luck. Dev console has "Die (end the run)". Difficulty tiers: Seraphic, Mortal, Fallen, Demonic, Voidborn, Oblivion; 30 floors each of 5 fights (the 5th is the boss), themes 6 floors each; beating floor 30's boss opens the next tier; each tier replays deeper (Mortal floor 1 = depth 31) with extra loot luck. Monster curve (2026-11-24) is polynomial times a mild exponential in depth so early floors bite and late tiers stay hard; `scripts/sim-balance.ts <hours>` runs a greedy headless player (no pets, heroes or shop) and prints time, level and deaths per depth: add `strong` to also hatch and level pets; heal between fights is 6% (`REGEN_BETWEEN_FIGHTS`); currently both die by floor 5, Seraphic takes about an hour with 7-9 deaths, Mortal several hours, Fallen not reached in 8 h. Floor bar: "Seraphic · Floor 12" as one tappable title over a carved depth arc (`DepthTrack.tsx`: 30 floors in five theme bands, best floor, last-floor gate); tapping either opens the floor map and tier picker. Visual redesign "Scrying Ring" finished (chosen 2026-11-24 over Lit Glass and Foil Pull; `DESIGN.md` documents it): carved circle Fight screen, ledgers instead of stacked cards, slabs with bracket corners, every sprite in a ring medallion, Marcellus inscriptions and Barlow figures, combat tracks in bone/white-hot/frost (never rarity, gold or gem hues), damage numbers spread around the ring, one torch per view; the passive tree opens as the whole wheel (branch names lettered round the ring like a dial) and a tap zooms in on that spot; all screens and mini-games checked at 375px. The bag list holds still while the Gear tab is open (combat loot joins at the bottom). Bag filters: type, rarity, and sort (Newest, Rarity, Upgrade); view-only, not saved. A full bag never auto-sells unless the player sets the sell filter (Never/Common/Rare/Epic); Legendary and Mythic are never auto-sold and the bag can go over its cap.

Next, in Tommy's order:
0. Fishing needs a real-phone feel test (hold response, difficulty of Legendary/Mythic).
1. More active skills: one per tree class, unlocked by level + 3 points in that class (`classPoints` in `tree.ts`); 4th skill slot at level 20 (the `loadGame` slot-count check must pad, not reject)
2. Blacksmith and Enchanter (planned 2026-11-24, not built; Tommy to confirm the open questions): Blacksmith upgrades gear +1 to +10 (base stats +8% each, gold, +6 and up can fail but never destroys or downgrades) and Reforges old gear up to the deepest item level; Enchanter rerolls an affix value (gold), replaces an affix with others locked (dust), and adds one enchantment line on Epic+ using existing effect keys (gold find, skill damage, cooldown, pet damage). Build order: blacksmith upgrades, then salvage + dust, then Enchanter. Item gains `upgrade`, `enchant`; `heroStats` and `itemScore` read them.
3. Salvage (feeds the Enchanter: Common/Rare give iron, Epic+ give arcane dust)
4. Mythic hero portrait (Mythic heroes use the text fallback)
5. Balance pass (progress is fast early, gold piles up, pets max quickly), plus more gold sinks
6. Scrying Ring art from Tommy when ready: monster portraits, a rune-ring texture (the code doesn't wait on them).

Ideas to plan (Tommy, 2026-11-24, not yet designed):
- Dungeons: separate side runs alongside the main floors (shape undecided: themed, timed, or keyed).
- Endless mode: floors past the cap that keep scaling, for leaderboards or bragging.

Before an App Store release: confirm the RLTiles sprite licence (the zip had none), then iOS via TestFlight.

Undecided: monetization (gems are earn-only), Android, cloud saves/accounts (saves are per-browser, so PC and phone progress are separate).
