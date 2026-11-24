import {
  BOSS_RARITY_WEIGHT,
  RARITY_AFFIXES,
  RARITY_MULT,
  RARITY_WEIGHT,
} from './balance';
import { pick, rand, uid, weighted } from './rng';
import type { Affix, Item, Rarity, Slot, StatKey } from './types';

interface BaseType {
  name: string;
  sprite?: string; // e.g. 'sprites/items/sword.png' once art exists
}

const BASE_TYPES: Record<Slot, BaseType[]> = {
  weapon: [{ name: 'Sword' }, { name: 'Axe' }, { name: 'Dagger' }, { name: 'Mace' }, { name: 'Spear' }],
  helm: [{ name: 'Cap' }, { name: 'Helm' }, { name: 'Hood' }, { name: 'Crown' }],
  chest: [{ name: 'Tunic' }, { name: 'Mail' }, { name: 'Plate' }, { name: 'Robe' }],
  ring: [{ name: 'Ring' }, { name: 'Band' }, { name: 'Signet' }, { name: 'Loop' }],
};

const AFFIX_NAMES: Record<StatKey, string[]> = {
  maxHp: ['Sturdy', 'Hale', 'Stalwart'],
  attack: ['Keen', 'Brutal', 'Savage'],
  defense: ['Warded', 'Ironclad', 'Bulwark'],
  critChance: ['Precise', 'Deadeye', 'Lucky'],
  critDamage: ['Cruel', 'Vicious', 'Rending'],
  attackSpeed: ['Swift', 'Hasty', 'Frenzied'],
  lifeSteal: ['Vampiric', 'Leeching', 'Thirsting'],
};

const SUFFIXES: Partial<Record<Rarity, string[]>> = {
  legendary: ['of the Deep', 'of Embers', 'of the Hollow King'],
  mythic: ['of the Abyss', 'of Endless Night', 'of the First Delver'],
};

export const AFFIX_POOL: StatKey[] = [
  'maxHp',
  'attack',
  'defense',
  'critChance',
  'critDamage',
  'attackSpeed',
  'lifeSteal',
];

/** Roll a single stat value for an affix, scaled by item level and rarity. */
export const rollAffixValue = (stat: StatKey, ilvl: number, mult: number): number => {
  const r = rand(0.7, 1.15) * mult;
  switch (stat) {
    case 'maxHp':
      return Math.round((8 + ilvl * 4) * r);
    case 'attack':
      return Math.round((2 + ilvl * 1.2) * r);
    case 'defense':
      return Math.round((2 + ilvl * 0.9) * r);
    case 'critChance':
      return round3(0.01 + 0.02 * r);
    case 'critDamage':
      return round3(0.05 + 0.08 * r);
    case 'attackSpeed':
      return round3(0.03 + 0.05 * r);
    case 'lifeSteal':
      return round3(0.01 + 0.015 * r);
  }
};

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export const baseStatsFor = (slot: Slot, ilvl: number, mult: number): Affix[] => {
  const r = rand(0.9, 1.1) * mult;
  switch (slot) {
    case 'weapon':
      return [{ stat: 'attack', value: Math.round((4 + ilvl * 2) * r) }];
    case 'helm':
      return [{ stat: 'maxHp', value: Math.round((15 + ilvl * 6) * r) }];
    case 'chest':
      return [
        { stat: 'defense', value: Math.round((3 + ilvl * 1.5) * r) },
        { stat: 'maxHp', value: Math.round((8 + ilvl * 3) * r) },
      ];
    case 'ring':
      return [{ stat: 'critChance', value: round3(0.02 + 0.01 * r) }];
  }
};

const ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

/**
 * `luck` boosts the weight of every rarity above common, e.g. 0.4 = +40%.
 * `minRarity` rules out anything below it.
 */
export const generateItem = (ilvl: number, boss = false, luck = 0, minRarity: Rarity = 'common'): Item => {
  const weights = { ...(boss ? BOSS_RARITY_WEIGHT : RARITY_WEIGHT) };
  for (const r of ['rare', 'epic', 'legendary', 'mythic'] as const) weights[r] *= 1 + luck;
  for (const r of ORDER) if (ORDER.indexOf(r) < ORDER.indexOf(minRarity)) weights[r] = 0;
  const rarity = weighted(weights);
  const slot = pick<Slot>(['weapon', 'helm', 'chest', 'ring']);
  const base = pick(BASE_TYPES[slot]);
  const mult = RARITY_MULT[rarity];

  const pool = [...AFFIX_POOL];
  const affixes: Affix[] = [];
  for (let i = 0; i < RARITY_AFFIXES[rarity]; i++) {
    const stat = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    affixes.push({ stat, value: rollAffixValue(stat, ilvl, mult) });
  }

  let name = base.name;
  if (affixes.length > 0) name = `${pick(AFFIX_NAMES[affixes[0].stat])} ${name}`;
  const suffixes = SUFFIXES[rarity];
  if (suffixes) name = `${name} ${pick(suffixes)}`;

  return {
    id: uid(),
    name,
    slot,
    rarity,
    itemLevel: ilvl,
    base: baseStatsFor(slot, ilvl, mult),
    affixes,
    sprite: base.sprite,
  };
};

export const STAT_LABEL: Record<StatKey, string> = {
  maxHp: 'Max HP',
  attack: 'Attack',
  defense: 'Defense',
  critChance: 'Crit Chance',
  critDamage: 'Crit Damage',
  attackSpeed: 'Attack Speed',
  lifeSteal: 'Life Steal',
};

const PERCENT_STATS: StatKey[] = ['critChance', 'critDamage', 'lifeSteal'];

export const formatStat = (stat: StatKey, value: number, signed = true): string => {
  const sign = signed && value >= 0 ? '+' : '';
  if (PERCENT_STATS.includes(stat)) return `${sign}${(value * 100).toFixed(1)}%`;
  if (stat === 'attackSpeed') return `${sign}${value.toFixed(2)}/s`;
  return `${sign}${Math.round(value)}`;
};

/** Each blacksmith upgrade level adds this share to an item's base stats. */
export const UPGRADE_STEP = 0.08;

const roundStat = (stat: StatKey, v: number) => (PERCENT_STATS.includes(stat) || stat === 'attackSpeed' ? round3(v) : Math.round(v));

/** An item's base stats after its blacksmith upgrades. */
export const upgradedBase = (item: Item): Affix[] => {
  const mult = 1 + UPGRADE_STEP * (item.upgrade ?? 0);
  return item.base.map((a) => ({ stat: a.stat, value: roundStat(a.stat, a.value * mult) }));
};

/** Every stat line the item gives the hero: upgraded base, then affixes. */
export const itemStats = (item: Item): Affix[] => [...upgradedBase(item), ...item.affixes];

/** "+3 Keen Sword" once upgraded. */
export const itemLabel = (item: Item) => (item.upgrade ? `+${item.upgrade} ${item.name}` : item.name);

// rough worth of an enchantment line in item-score points per 1.0 of value
const ENCHANT_SCORE: Record<string, number> = {
  skillDamage: 120,
  cooldownReduction: 200,
  petDamage: 60,
  healPower: 60,
  goldFind: 20,
  luck: 30,
};

/** Rough single number for comparing items. */
export const itemScore = (item: Item): number => {
  const weights: Record<StatKey, number> = {
    maxHp: 0.25,
    attack: 2,
    defense: 1.2,
    critChance: 150,
    critDamage: 60,
    attackSpeed: 120,
    lifeSteal: 200,
  };
  return Math.round(
    itemStats(item).reduce((s, a) => s + a.value * weights[a.stat], 0) +
      (item.enchant ? item.enchant.value * (ENCHANT_SCORE[item.enchant.effect] ?? 0) : 0),
  );
};
