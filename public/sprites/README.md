# Sprites

Drop static images here (PNG recommended; pixel art is drawn crisp with no smoothing).

Suggested layout:

- `items/` for weapon and armour types, e.g. `items/sword.png`
- `monsters/` e.g. `monsters/cellar-rat.png`
- `skills/` e.g. `skills/fireball.png`
- `hero.png`

To use one, set `sprite` on the matching definition. The path is relative to `public/`:

- Item types: `BASE_TYPES` in `src/game/items.ts`, e.g. `{ name: 'Sword', sprite: 'sprites/items/sword.png' }`
- Monsters: `TIERS` in `src/game/monsters.ts`
- Skills: `SKILLS` in `src/game/skills.ts`

Anything without a sprite, or whose image fails to load, shows its initials in a rarity-coloured frame instead.
