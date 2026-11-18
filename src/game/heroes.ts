import type { Rarity } from './types';

/** Bonuses a hero gives while active. All optional; values are at ★1. */
export interface HeroEffects {
  hpMult?: number; // +% max HP
  attackMult?: number; // +% attack
  defenseMult?: number; // +% defense (negative allowed)
  critChance?: number; // flat, 0..1
  critDamage?: number; // flat bonus multiplier
  attackSpeed?: number; // +% attack speed
  lifeSteal?: number; // flat, 0..1
  goldFind?: number; // +% gold from kills
  dropChance?: number; // flat added to item drop chance
  luck?: number; // +% weight on rare-or-better item rolls
  cooldownReduction?: number; // 0..1
  skillDamage?: number; // +% damage from damage skills
  healPower?: number; // +% healing from skills
  basicDamage?: number; // +% damage from basic attacks (negative allowed)
  petDamage?: number; // +% damage dealt by your pet
}

/** Sum several effect sets into one. */
export const mergeEffects = (...list: HeroEffects[]): HeroEffects => {
  const out: HeroEffects = {};
  for (const fx of list) {
    for (const [k, v] of Object.entries(fx) as [keyof HeroEffects, number][]) {
      out[k] = (out[k] ?? 0) + v;
    }
  }
  return out;
};

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  effects: HeroEffects;
  sprite?: string; // e.g. 'sprites/heroes/squire.png'
}

export const STARTER_HERO = 'squire';
export const MAX_STARS = 5;
export const STAR_BONUS = 0.1; // each star above ★1 strengthens effects by 10%

/** Shared portrait per rarity, used unless a hero sets its own `sprite`. Mythic has none yet. */
const RARITY_PORTRAIT: Partial<Record<Rarity, string>> = {
  common: 'sprites/heroes/common.png',
  rare: 'sprites/heroes/rare.png',
  epic: 'sprites/heroes/epic.png',
  legendary: 'sprites/heroes/legendary.png',
};

const HERO_LIST: HeroDef[] = [
  // Common
  { id: 'squire', name: 'Squire', title: 'Eager Recruit', rarity: 'common', effects: { hpMult: 0.05, attackMult: 0.05 } },
  { id: 'scavenger', name: 'Scavenger', title: 'Pocket Picker', rarity: 'common', effects: { goldFind: 0.15 } },
  { id: 'archer', name: 'Militia Archer', title: 'Quick Draw', rarity: 'common', effects: { attackSpeed: 0.1 } },
  { id: 'brawler', name: 'Tavern Brawler', title: 'Thick Skull', rarity: 'common', effects: { hpMult: 0.12 } },
  // Rare
  { id: 'shieldbearer', name: 'Shieldbearer', title: 'Wall of Oak', rarity: 'rare', effects: { defenseMult: 0.25, hpMult: 0.1 } },
  { id: 'duelist', name: 'Duelist', title: 'First Blood', rarity: 'rare', effects: { critChance: 0.08, critDamage: 0.15 } },
  { id: 'hedgewitch', name: 'Hedge Witch', title: 'Kindler', rarity: 'rare', effects: { skillDamage: 0.25, cooldownReduction: 0.05 } },
  // Epic
  { id: 'berserker', name: 'Berserker', title: 'Red Mist', rarity: 'epic', effects: { attackMult: 0.3, attackSpeed: 0.1, defenseMult: -0.15 } },
  { id: 'bloodpriest', name: 'Bloodpriest', title: 'The Thirsting', rarity: 'epic', effects: { lifeSteal: 0.06, healPower: 0.3 } },
  { id: 'treasurehunter', name: 'Treasure Hunter', title: 'Nose for Gold', rarity: 'epic', effects: { luck: 0.4, dropChance: 0.08, goldFind: 0.2 } },
  // Legendary
  { id: 'emberknight', name: 'Ember Knight', title: 'Oath of Cinders', rarity: 'legendary', effects: { attackMult: 0.25, skillDamage: 0.3, cooldownReduction: 0.15 } },
  { id: 'gravewarden', name: 'Grave Warden', title: 'Keeper of the Dead', rarity: 'legendary', effects: { hpMult: 0.4, defenseMult: 0.2, healPower: 0.5 } },
  // Mythic
  {
    id: 'firstdelver',
    name: 'The First Delver',
    title: 'Who Went Down First',
    rarity: 'mythic',
    effects: { hpMult: 0.25, attackMult: 0.25, defenseMult: 0.25, critChance: 0.05, luck: 0.5 },
  },
];

export const HEROES: HeroDef[] = HERO_LIST.map((h) => ({
  ...h,
  sprite: h.sprite ?? RARITY_PORTRAIT[h.rarity],
}));

const BY_ID: Record<string, HeroDef> = Object.fromEntries(HEROES.map((h) => [h.id, h]));

export const getHero = (id: string): HeroDef => BY_ID[id] ?? BY_ID[STARTER_HERO];

/** A hero's effects at a given star level. */
export const scaledEffects = (def: HeroDef, stars: number): HeroEffects => {
  const mult = 1 + STAR_BONUS * (stars - 1);
  const out: HeroEffects = {};
  for (const [k, v] of Object.entries(def.effects) as [keyof HeroEffects, number][]) {
    // penalties don't grow with stars
    out[k] = v < 0 ? v : v * mult;
  }
  return out;
};

const pct = (n: number) => `${n > 0 ? '+' : ''}${Math.round(n * 100)}%`;

export const EFFECT_LABEL: Record<keyof HeroEffects, (v: number) => string> = {
  hpMult: (v) => `${pct(v)} max HP`,
  attackMult: (v) => `${pct(v)} attack`,
  defenseMult: (v) => `${pct(v)} defense`,
  critChance: (v) => `${pct(v)} crit chance`,
  critDamage: (v) => `${pct(v)} crit damage`,
  attackSpeed: (v) => `${pct(v)} attack speed`,
  lifeSteal: (v) => `${pct(v)} life steal`,
  goldFind: (v) => `${pct(v)} gold found`,
  dropChance: (v) => `${pct(v)} item drop chance`,
  luck: (v) => `${pct(v)} loot luck`,
  cooldownReduction: (v) => `${pct(-v)} skill cooldowns`,
  skillDamage: (v) => `${pct(v)} skill damage`,
  healPower: (v) => `${pct(v)} skill healing`,
  basicDamage: (v) => `${pct(v)} basic attack damage`,
  petDamage: (v) => `${pct(v)} pet damage`,
};

export const describeEffects = (effects: HeroEffects): string[] =>
  (Object.entries(effects) as [keyof HeroEffects, number][]).map(([k, v]) => EFFECT_LABEL[k](v));
