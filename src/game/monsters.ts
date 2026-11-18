import { BOSS, monsterScale } from './balance';
import { pick } from './rng';
import type { Monster } from './types';

interface MonsterType {
  name: string;
  sprite?: string; // e.g. 'sprites/monsters/rat.png'
}

// A new set of monsters every 5 floors; the last tier repeats with bigger numbers.
const TIERS: { monsters: MonsterType[]; boss: MonsterType }[] = [
  {
    monsters: [{ name: 'Cellar Rat' }, { name: 'Damp Slime' }, { name: 'Lost Goblin' }],
    boss: { name: 'Rat King' },
  },
  {
    monsters: [{ name: 'Skeleton' }, { name: 'Grave Bat' }, { name: 'Ghoul' }],
    boss: { name: 'Bone Warden' },
  },
  {
    monsters: [{ name: 'Cave Troll' }, { name: 'Fungal Shambler' }, { name: 'Gloom Spider' }],
    boss: { name: 'Brood Mother' },
  },
  {
    monsters: [{ name: 'Ember Imp' }, { name: 'Magma Hound' }, { name: 'Ash Cultist' }],
    boss: { name: 'Cinder Lord' },
  },
  {
    monsters: [{ name: 'Void Wisp' }, { name: 'Hollow Knight' }, { name: 'Abyss Watcher' }],
    boss: { name: 'The Drowned One' },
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
