import { BOSS, monsterScale } from './balance';
import { pick } from './rng';
import type { Monster } from './types';

interface MonsterType {
  name: string;
  sprite?: string; // e.g. 'sprites/monsters/rat.png'
}

// Five themes of 20 floors cover a tier's 100 floors; each difficulty tier replays them deeper.
// Sprites are 64x64 tiles cut from the RLTiles pack (see public/sprites/CREDITS.md).
const m = (name: string, file: string): MonsterType => ({ name, sprite: `sprites/monsters/${file}.png` });

// One theme per 20 floors. No humans: brutes, undead, reptiles, demons, abyss things.
export const FLOORS_PER_THEME = 20;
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

/** A monster for a floor (1-100, picks the theme) at a depth (tier-adjusted, sets the numbers). */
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
