# Loot Delve

A number-heavy dungeon grinder. Your hero auto-battles floor after floor, while you make the decisions: gear, skills, enchantments. Minimal graphics on purpose; the game lives in the numbers.

## Core loop

1. **Auto-battle**: the hero fights monsters on the current floor automatically. Damage, HP and drops are shown as numbers and text.
2. **Loot**: monsters drop weapons and gear with rolled stats and rarities. Better gear lets you push deeper.
3. **Progress**: deeper floors bring tougher monsters and better loot.

## Systems

- **Weapons & gear**: rarity tiers and random stat rolls.
- **Skills**: active and passive abilities used automatically in combat.
- **Skill tree**: spend points earned from levelling to shape a build.
- **Enchantments**: add or reroll bonus effects on gear.
- **Idle mini-games**: short side activities you play to earn better drops, more gold and other boosts.

## Presentation

Mobile-first, text- and UI-driven: panels, bars, numbers, combat log. Static sprites are optional: anything without one shows a framed fallback. See [public/sprites/README.md](public/sprites/README.md).

## Tech

React + TypeScript + Vite. Game rules live in `src/game/` as plain TypeScript with no React, so balance can be simulated headless. All tunable numbers are in `src/game/balance.ts`.

```bash
npm install
npm run dev     # http://localhost:5180, also reachable from a phone on the same Wi-Fi
npm run build
```

## Status

v1 playable: auto-battle, floors with bosses every 10th fight, loot with 5 rarities and random affixes, equip/sell, 4 skills with ranks and 3 auto-cast slots, levelling, autosave.

Hero gacha: spend gold to summon from 13 heroes across the same 5 rarities as gear. One active hero gives stat bonuses and a perk. Duplicates add stars (max ★5, +10% bonuses each). Pity: Epic+ every 10 pulls, Legendary+ within 60. Heroes are defined in `src/game/heroes.ts`, rates and costs in `src/game/gacha.ts`.

Next up: skill tree, enchantments, salvage, door choices, idle mini-games.
