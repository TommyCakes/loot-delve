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

Hero gacha: spend **gems** (premium currency, earned from bosses, first floor clears and level-ups; no real-money purchases) to summon from 13 heroes across the same 5 rarities as gear. A summoning-circle animation tints to the best rarity pulled. One active hero gives stat bonuses and a perk. Duplicates add stars (max ★5, +10% bonuses each). Pity: Epic+ every 10 pulls, Legendary+ within 60. Heroes are in `src/game/heroes.ts`, rates and costs in `src/game/gacha.ts`.

Pets: hatch eggs with gold (bosses sometimes drop one). The active pet attacks every 2s and gives a passive bonus; level it with gold. Defined in `src/game/pets.ts`.

Passive tree: a wheel of 8 classes (Warrior, Berserker, Thief, Ranger, Mage, Warlock, Necromancer, Paladin) around a shared start. Each branch has small nodes, a notable and a keystone with a drawback; hybrid nodes join neighbouring classes. One point per level, full reset for gold. Defined in `src/game/tree.ts`.

Monsters: one theme per 5 floors (Troll Warrens, Crypts, Serpent Depths, Infernal Forge, The Abyss), boss on every 10th fight. No humans.

Room choice: after each boss (with auto-advance on), pick one of 3 rooms for the next floor: Treasure Vault, Elite Den, Shrine of Might, Shrine of Warding, Training Grounds, Gem Cache, Wyrm Nest, Cursed Altar. Risky rooms make monsters tougher for bigger rewards. Effects last until you leave the floor. If you don't choose within 12s, the first safe room is picked. Defined in `src/game/rooms.ts`.

Mini-games (Games tab), all wager or push-your-luck: Delver's Wheel (stake 10/25/50% of your gold; bust, multipliers up to a 10x jackpot, fragments, eggs, gems), The Descent (each level fattens the pot; climb out or lose it to a cave-in; item caches at levels 5/10/15/20) and Vault Cracking (each pin you set lifts the chest a rarity; open it or risk the next). Each play costs a torch (3 max, one back every 15 minutes); Back before committing refunds it. Fragments: 10 buy a hero summon. Rules in `src/game/arcade.ts`.

Also: floating damage numbers, a 1x/2x/4x speed button on the Fight tab, and a developer console (tap the title 5 times, then the wrench).

Next up: more active skills, enchantments, salvage, a Mythic portrait, a balance pass, then a visual redesign. See `CLAUDE.md` for the full handoff.
