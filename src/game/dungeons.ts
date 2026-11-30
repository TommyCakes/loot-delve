// Dungeons: short side runs started from camp with a key.
// Bosses and elites on the main floors drop keys. A dungeon is DUNGEON_FIGHTS fights
// and a boss in its own monster theme, scaled a little below the player's deepest
// depth, with no rooms and no checkpoints: death or the boss ends it. Each dungeon
// leans its rewards one way (iron, dust, gold, pets) and its boss always drops Epic+.

import { BOSS, monsterScale } from './balance';
import { pick } from './rng';
import type { DungeonId, Monster } from './types';

export const DUNGEON_FIGHTS = 10; // then the boss
export const DUNGEON_UNLOCK = 6; // deepest boss beaten before dungeons open
export const DUNGEON_DEPTH_BELOW = 2; // dungeons fight this far above your deepest depth
export const KEY_MAX = 10;
export const KEY_CHANCE = { boss: 0.15, elite: 0.03 };
export const DUNGEON_BOSS_LUCK = 0.5;

interface Foe {
  name: string;
  sprite: string;
}

export interface DungeonDef {
  id: DungeonId;
  name: string;
  blurb: string;
  /** What the dungeon is for, shown on its card. */
  reward: string;
  monsters: Foe[];
  boss: Foe;
  /** Iron or dust per kill, and on top for the boss. */
  iron?: { kill: number; boss: number };
  dust?: { kill: number; boss: number };
  /** Gold multiplier on every kill, and a hoard (in kills' worth of gold) for the boss. */
  gold?: { mult: number; hoardKills: number };
  /** Chance a kill hatches an egg, and eggs the boss always leaves. */
  eggs?: { killChance: number; boss: number };
}

const foe = (name: string, file: string): Foe => ({
  name,
  sprite: `sprites/dungeons/${file}.png`,
});

export const DUNGEONS: Record<DungeonId, DungeonDef> = {
  ironMine: {
    id: 'ironMine',
    name: 'Iron Mine',
    blurb: 'Abandoned shafts where the ore walks on its own.',
    reward: 'Iron for the Blacksmith',
    monsters: [
      foe('Rust Golem', 'rust-golem'),
      foe('Tunnel Borer', 'tunnel-borer'),
      foe('Slag Crawler', 'slag-crawler'),
    ],
    boss: foe('Forge Colossus', 'forge-colossus'),
    iron: { kill: 3, boss: 30 },
  },
  arcaneVault: {
    id: 'arcaneVault',
    name: 'Arcane Vault',
    blurb: 'A sealed library whose books still bite.',
    reward: 'Dust for the Enchanter',
    monsters: [
      foe('Rune Sentinel', 'rune-sentinel'),
      foe('Mana Wisp', 'mana-wisp'),
      foe('Grimoire Horror', 'grimoire-horror'),
    ],
    boss: foe('Vault Warden', 'vault-warden'),
    dust: { kill: 1, boss: 12 },
  },
  gildedHoard: {
    id: 'gildedHoard',
    name: 'Gilded Hoard',
    blurb: 'A dragon’s treasure, and everything that grew in it.',
    reward: 'Double gold and a hoard',
    monsters: [
      foe('Coin Mimic', 'coin-mimic'),
      foe('Gilded Scarab', 'gilded-scarab'),
      foe('Hoard Drake', 'hoard-drake'),
    ],
    boss: foe('Gold-Gorged Wyrm', 'gold-gorged-wyrm'),
    gold: { mult: 2, hoardKills: 60 },
  },
  beastDen: {
    id: 'beastDen',
    name: 'Beast Den',
    blurb: 'Warm caves full of teeth, and nests full of eggs.',
    reward: 'Pet eggs',
    monsters: [foe('Dire Wolf', 'dire-wolf'), foe('Cave Bear', 'cave-bear'), foe('Razorback', 'razorback')],
    boss: foe('Den Mother', 'den-mother'),
    eggs: { killChance: 0.06, boss: 2 },
  },
};

export const DUNGEON_IDS = Object.keys(DUNGEONS) as DungeonId[];

/** Depth a dungeon fights at, from the deepest depth reached. */
export const dungeonLevel = (deepest: number) => Math.max(1, deepest - DUNGEON_DEPTH_BELOW);

export const spawnDungeonMonster = (id: DungeonId, isBoss: boolean, level: number): Monster => {
  const def = DUNGEONS[id];
  const type = isBoss ? def.boss : pick(def.monsters);
  const s = monsterScale(level);
  const hp = Math.round(s.hp * (isBoss ? BOSS.hp : 1));
  return {
    name: type.name,
    isBoss,
    level,
    hp,
    maxHp: hp,
    attack: Math.round(s.attack * (isBoss ? BOSS.attack : 1)),
    defense: Math.round(s.defense),
    attackSpeed: isBoss ? 0.8 : 1,
    sprite: type.sprite,
  };
};
