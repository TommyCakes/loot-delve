# Loot Delve: working notes for Claude

Read this first on any machine (PC, Mac, phone/cloud session). It is the handoff between sessions; chat history does not sync, this file does. Keep it current when the state of the project changes.

## What it is

A mobile-first, number-driven dungeon grinder (auto-battle, loot, builds, gacha) in the spirit of Just Loot and LOOTFALL, but original. Product truth: `PRODUCT.md`. Visual system: being redesigned as "Scrying Ring" (direction contract in `.impeccable/surfaces/src-screens-fightview-tsx.md`); `DESIGN.md` still describes the old "Torchlit Tally" until the redesign finishes. Plan: web first, then iOS via TestFlight.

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
- Monsters: one theme per 20 floors (5 themes cover a tier's 100 floors), no human or jester enemies, trolls and ogres together.
- Difficulty tiers (`tiers.ts`): `floor` is 1-100 within `tier`; scale monsters, gold and item levels with `depth(state)` (tier*100+floor), and shop/mini-game rewards with `deepest(state)`. Never use `floor` or `maxFloor` for scaling.
- Rarity colours are sacred (gear, heroes, pets only). Torch Amber only marks the next action. No emoji/Unicode icons: add SVGs to `src/ui/Icon.tsx`.
- Don't copy names, art or levels from other games.
- Dev console: tap the "Loot Delve" title 5 times (any build) or run a dev build; the wrench in the top bar opens it.

## Status (update this)

Done: auto-battle and floors, loot and affixes, 4 active skills, passive tree (8 classes), hero gacha (gems, pity, stars, summon animation), pets, room choice, v0.1 UI on the design system, mini-games in the Fortune Mill vein (Delver’s Wheel: stake gold for multipliers/prizes; The Descent: push-your-luck shaft; Vault Cracking: pins lift chest rarity Common→Mythic; Underlake Angling: hold to keep the catch bar on the fish, rarity sets fight and prize, Rare+ fish carry gear of their rarity, tuning in `FISH_TUNING`, checked headless with a simulated player; each costs a torch, Back before committing refunds it; fragments buy summons; 10-min boosts), floating damage numbers, speed button (1x/2x/4x), developer console. Bag starts at 80 slots, +10 per upgrade (12 max, gold cost doubles). Shop (Gear tab → Shop, `src/game/shop.ts`): 3 gear pieces 3 item levels above your deepest floor, a torch and 2 random supplies (fragments, gold→gems, a boost, a pet egg); free restock every 4h or 20 gems; bag upgrades also sold there. Shop and bag checked at 375px. Difficulty tiers: Seraphic, Mortal, Fallen, Demonic; 100 floors each, themes 20 floors each; beating floor 100's boss opens the next tier; each tier replays deeper (Mortal floor 1 = depth 101) with extra loot luck; tier picker under the floor title. The bag list holds still while the Gear tab is open (combat loot joins at the bottom).

Next, in Tommy's order:
0. Fishing needs a real-phone feel test (hold response, difficulty of Legendary/Mythic).
1. More active skills: one per tree class, unlocked by level + 3 points in that class (`classPoints` in `tree.ts`); 4th skill slot at level 20 (the `loadGame` slot-count check must pad, not reject)
2. Enchantments
3. Salvage
4. Mythic hero portrait (Mythic heroes use the text fallback)
5. Balance pass (progress is fast early, gold piles up, pets max quickly), plus more gold sinks
6. Visual redesign "Scrying Ring" (chosen 2026-11-24 over Lit Glass and Foil Pull; Tommy wanted loot to feel good and less generic, and will supply some art). Phase 1 done: new tokens (void and slate), Marcellus + Barlow Semi Condensed via @fontsource, Fight screen as a carved circle (`ScryingRing.tsx`: enemy HP rim, floor notches, hit tracks, rarity drop flares; readouts; log behind a tap). Phase 2 done: shared components restyled (void top and tab bars, carved underline tabs, round icon buttons, outlined secondary buttons, sheet titles in Marcellus), Gear shows the hero at the centre of a carved ring with the four slots on its points, carved rings and rune ticks behind the passive tree (not yet seen on screen), summon glow retinted. Phase 3 (start in a fresh session): other screens and mini-games, check at 375px, rewrite DESIGN.md from the built world. Open: track colours must avoid rarity, gold and gem hues; art wanted from Tommy: monster portraits, a rune-ring texture.

Ideas to plan (Tommy, 2026-11-24, not yet designed):
- Dungeons: separate runs alongside the main floors (shape undecided: themed, timed, or keyed).
- Endless mode: floors past the cap that keep scaling, for leaderboards or bragging.

Before an App Store release: confirm the RLTiles sprite licence (the zip had none), then iOS via TestFlight.

Undecided: monetization (gems are earn-only), Android, cloud saves/accounts (saves are per-browser, so PC and phone progress are separate).
