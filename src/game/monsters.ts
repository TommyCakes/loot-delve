import { BOSS, monsterScale } from './balance';
import { pick } from './rng';
import type { Monster } from './types';

interface MonsterType {
  name: string;
  sprite?: string; // e.g. 'sprites/monsters/rat.png'
}

// A new set of monsters every 5 floors; the last tier repeats with bigger numbers.
// Sprites are 64x64 tiles cut from the RLTiles pack (see public/sprites/CREDITS.md).
const m = (name: string, file: string): MonsterType => ({ name, sprite: `sprites/monsters/${file}.png` });

const TIERS: { monsters: MonsterType[]; boss: MonsterType }[] = [
  {
    monsters: [m('Cave Dweller', 'cave-dweller'), m('Bog Troll', 'bog-troll'), m('Mad Jester', 'mad-jester')],
    boss: m('Ogre Chieftain', 'ogre-chieftain'),
  },
  {
    monsters: [m('Wraith', 'wraith'), m('Grave Witch', 'grave-witch'), m('Bone Knight', 'bone-knight')],
    boss: m('Gorgon Queen', 'gorgon-queen'),
  },
  {
    monsters: [m('Gloom Crawler', 'gloom-crawler'), m('Naga', 'naga'), m('Minotaur', 'minotaur')],
    boss: m('Stone Colossus', 'stone-colossus'),
  },
  {
    monsters: [m('Fire Fiend', 'fire-fiend'), m('Pit Imp', 'pit-imp'), m('Hellbeast', 'hellbeast')],
    boss: m('Cinder Dragon', 'cinder-dragon'),
  },
  {
    monsters: [m('Void Elemental', 'void-elemental'), m('Abyss Siren', 'abyss-siren'), m('Abyss Serpent', 'abyss-serpent')],
    boss: m('Dracolich', 'dracolich'),
  },
];

export const spawnMonster = (floor: number, isBoss: boolean): Monster => {
  const tier = TIERS[Math.min(Math.floor((floor - 1) / 5), TIERS.length - 1)];
  const type = isBoss ? tier.boss : pick(tier.monsters);
  const s = monsterScale(floor);
  const hp = Math.round(s.hp * (isBoss ? BOSS.hp : 1));
  return {
    name: type.name,
    isBoss,
    level: floor,
    hp,
    maxHp: hp,
    attack: Math.round(s.attack * (isBoss ? BOSS.attack : 1)),
    defense: Math.round(s.defense),
    attackSpeed: isBoss ? 0.8 : 1,
    sprite: type.sprite,
  };
};
