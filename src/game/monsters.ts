import { BOSS, monsterScale } from './balance';
import { pick } from './rng';
import type { EliteId, Monster } from './types';

interface MonsterType {
  name: string;
  sprite?: string; // e.g. 'sprites/monsters/rat.png'
}

// Five themes of 6 floors cover a tier's 30 floors; each difficulty tier replays them deeper.
// Sprites are 64x64 tiles cut from the RLTiles pack (see public/sprites/CREDITS.md).
const m = (name: string, file: string): MonsterType => ({ name, sprite: `sprites/monsters/${file}.png` });

// One theme per 6 floors. No humans: brutes, undead, reptiles, demons, abyss things.
export const FLOORS_PER_THEME = 6;
const THEMES: { theme: string; monsters: MonsterType[]; boss: MonsterType }[] = [
  {
    theme: 'Troll Warrens',
    monsters: [m('Bog Troll', 'bog-troll'), m('Stone Troll', 'stone-troll'), m('Horned Brute', 'horned-brute')],
    boss: m('Ogre Chieftain', 'ogre-chieftain'),
  },
  {
    theme: 'Crypts',
    monsters: [m('Wraith', 'wraith'), m('Bone Knight', 'bone-knight'), m('Death Knight', 'death-knight')],
    boss: m('Lich', 'lich'),
  },
  {
    theme: 'Serpent Depths',
    monsters: [m('Naga', 'naga'), m('Hydra', 'hydra'), m('Swamp Wyvern', 'swamp-wyvern')],
    boss: m('Elder Hydra', 'elder-hydra'),
  },
  {
    theme: 'Infernal Forge',
    monsters: [m('Fire Fiend', 'fire-fiend'), m('Pit Imp', 'pit-imp'), m('Flesh Fiend', 'flesh-fiend')],
    boss: m('Cinder Dragon', 'cinder-dragon'),
  },
  {
    theme: 'The Abyss',
    monsters: [m('Void Elemental', 'void-elemental'), m('Abyss Demon', 'abyss-demon'), m('Gloom Crawler', 'gloom-crawler')],
    boss: m('Dracolich', 'dracolich'),
  },
];

/** Theme name for a floor, e.g. "Crypts". */
const themeAt = (floor: number) => THEMES[Math.min(Math.floor((floor - 1) / FLOORS_PER_THEME), THEMES.length - 1)];

export const floorTheme = (floor: number) => themeAt(floor).theme;

/** A monster for a floor (1-30, picks the theme) at a depth (tier-adjusted, sets the numbers). */
export const spawnMonster = (floor: number, isBoss: boolean, depth = floor): Monster => {
  const theme = themeAt(floor);
  const type = isBoss ? theme.boss : pick(theme.monsters);
  const s = monsterScale(depth);
  const hp = Math.round(s.hp * (isBoss ? BOSS.hp : 1));
  return {
    name: type.name,
    isBoss,
    level: depth,
    hp,
    maxHp: hp,
    attack: Math.round(s.attack * (isBoss ? BOSS.attack : 1)),
    defense: Math.round(s.defense),
    attackSpeed: isBoss ? 0.8 : 1,
    sprite: type.sprite,
  };
};

// ---------- elites ----------
// Elites are ordinary monsters with one modifier, a tougher hide and a better purse.
// They turn up more often the deeper you go.

export interface EliteDef {
  id: EliteId;
  name: string; // prefixed to the monster's name
  desc: string;
}

export const ELITES: Record<EliteId, EliteDef> = {
  armoured: { id: 'armoured', name: 'Armoured', desc: 'Triple defense.' },
  frenzied: { id: 'frenzied', name: 'Frenzied', desc: 'Attacks 70% faster.' },
  vampiric: { id: 'vampiric', name: 'Vampiric', desc: 'Heals for 25% of the damage it deals.' },
  giant: { id: 'giant', name: 'Giant', desc: 'Two and a half times the health.' },
  brutal: { id: 'brutal', name: 'Brutal', desc: 'Hits 70% harder.' },
};

export const ELITE = {
  hp: 1.6, // on top of the modifier
  reward: 3, // xp and gold
  luck: 0.6, // added loot luck; elites always drop
  vampiric: 0.25,
};

/** Chance that a non-boss fight at this depth is an elite. */
export const eliteChance = (depth: number) => Math.min(0.3, 0.04 + depth * 0.002);

/** Turn a freshly spawned monster into an elite. */
export const makeElite = (m: Monster, id: EliteId): Monster => {
  let hp = m.maxHp * ELITE.hp;
  if (id === 'giant') hp *= 2.5;
  const out: Monster = { ...m, elite: id, name: `${ELITES[id].name} ${m.name}` };
  out.maxHp = out.hp = Math.round(hp);
  if (id === 'armoured') out.defense = Math.round(m.defense * 3 + 20);
  if (id === 'frenzied') out.attackSpeed = m.attackSpeed * 1.7;
  if (id === 'brutal') out.attack = Math.round(m.attack * 1.7);
  return out;
};

export const ELITE_IDS = Object.keys(ELITES) as EliteId[];
