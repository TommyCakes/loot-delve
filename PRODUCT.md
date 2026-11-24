# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mobile players of idle/incremental loot games, the audience of games like Just Loot and LOOTFALL. They play in short sessions on a phone: check in, make a few decisions (gear, skills, rooms, summons), and let the hero keep fighting while they are away. The developer (solo, Tommy) is also a primary user during development, testing on desktop and phone.

## Product Purpose

Loot Delve is a number-driven dungeon grinder. A hero auto-battles floor after floor; the player's job is the decisions that make the numbers go up: equipping better loot, building a character, collecting heroes and pets, and choosing risk-or-reward rooms. Success is a loop that feels good in a two-minute check-in and still has depth after weeks.

## Positioning

Not a copy of Just Loot or LOOTFALL (mechanics are borrowed in spirit, never names, art or levels). It differentiates on all four of:

- **Build depth:** gear affixes, active skills, and an 8-class passive wheel (Warrior, Berserker, Thief, Ranger, Mage, Warlock, Necromancer, Paladin) with hybrid links, so builds mix classes.
- **Collection:** a hero gacha (13 heroes, 5 rarities, stars, pity) and pets that fight alongside the hero.
- **Mini-games:** short active games feeding the idle loop (summon fragments, better drops, gold). Planned, not built.
- **Run choices:** a room choice after every boss (shrines, treasure, elite and cursed rooms).

## Operating Context

- Played mostly on phones, portrait, one-handed, in short sessions; combat continues without input and the game autosaves locally.
- Distribution path: web version first, then iOS via TestFlight and the App Store (likely a wrapped web build). Android not yet decided.
- Developed in WSL2 (Node via nvm); dev server on port 5180; private repo TommyCakes/loot-delve.

## Capabilities and Constraints

Built (as of 2026-11-18):

- Auto-battle with floors, a boss every 5th fight, elites, runs that end on death with a run report at camp and checkpoints every 15 floors, auto-advance toggle.
- Loot: 4 gear slots, 5 rarities (Common, Rare, Epic, Legendary, Mythic) with random affixes; equip, sell, sell commons.
- 4 active skills with ranks and 3 auto-cast slots; 1 skill point and 1 passive point per level.
- Passive tree: 8-class wheel with notables, keystones with drawbacks, hybrid nodes; gold reset.
- Heroes: gacha paid in gems; one active hero gives bonuses; duplicates add stars (max 5); pity at 10 (Epic+) and 60 (Legendary+); summoning-circle animation.
- Pets: eggs bought with gold or dropped by bosses; one active pet attacks and gives a passive bonus; levels to 30.
- Rooms: 3 choices per new floor; effects last for the floor; a safe room auto-picks after 12s.
- Currencies: gold (common) and gems (premium, earned in play only).
- Saves in browser localStorage with versioned migrations; unreadable saves are backed up, never overwritten.

Technical constraints:

- React + TypeScript + Vite. Game rules live in `src/game/` as plain TypeScript with no React, so balance can be simulated headless; all tunables in `src/game/balance.ts`.
- Mobile-first layout, max column width 520px, safe-area insets respected; must work in a phone browser and inside a future iOS wrapper.
- Graphics are deliberately minimal: numbers, bars, panels and a combat log. Static sprites are optional per entity with a framed text fallback.

Undecided:

- Monetization (gems are earn-only for now; no payments wired).
- Android release; cloud saves or accounts.
- Mythic hero portrait (Mythic heroes use the fallback).

Planned: mini-games for summon fragments, more active skills (likely tied to the 8 classes), enchantments, salvage, more gold sinks, a balance pass.

## Brand Commitments

- Name: Loot Delve.
- Original game: no names, characters, art, music or levels from existing games.
- Monster rule: one theme per 5 floors (Troll Warrens, Crypts, Serpent Depths, Infernal Forge, The Abyss); no human or jester enemies; trolls and ogres belong together.
- Rarity ladder and colours are shared by gear, heroes and pets (Common, Rare, Epic, Legendary, Mythic).

## Evidence on Hand

- Monster, pet and room sprites: 64x64 tiles cut from the RLTiles pack (`public/sprites/monsters/`, `pets/`, `rooms/`), believed public domain; the downloaded zip had no licence file, so confirm the source before a store release.
- Hero portraits: four supplied by the owner, one per rarity Common to Legendary (`public/sprites/heroes/`).
- Credits: `public/sprites/CREDITS.md`.
- No players, reviews, metrics, store listing or press yet; do not invent any.

## Product Principles

1. **The numbers are the game.** Every system must change numbers the player can see and feel; clarity of numbers beats spectacle.
2. **Respect the short session.** Anything that waits on the player has an idle-safe default; progress never stalls because someone looked away.
3. **Choices over chores.** Add decisions (builds, rooms, collection), not taps for their own sake.
4. **Earnable, never pay-walled.** Everything, including premium currency, can be earned by playing; whatever monetization comes later must not break that.
5. **Art is optional, never blocking.** Every entity must read well with or without a sprite.
