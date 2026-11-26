import type { HeroEffects } from './heroes';
import type { Rarity } from './types';

export interface PetDef {
  id: string;
  name: string;
  rarity: Rarity;
  /** Each pet attack deals this fraction of the hero's attack, at level 1. */
  attackPct: number;
  /** Passive bonus at level 1. */
  effects: HeroEffects;
  sprite?: string;
}

export const PET_MAX_LEVEL = 30;
export const PET_ATTACK_INTERVAL = 2; // seconds
export const EGG_COST = 3000; // gold
export const BOSS_EGG_CHANCE = 0.04;
export const DUPE_LEVELS = 2;

export const EGG_RATES: Record<Rarity, number> = {
  common: 60,
  rare: 28,
  epic: 10,
  legendary: 2,
  mythic: 0,
};

const COST_MULT: Record<Rarity, number> = { common: 1, rare: 1.5, epic: 2.2, legendary: 3, mythic: 4 };

/** Gold refunded for a duplicate of a pet already at max level. */
export const PET_MAXED_REFUND: Record<Rarity, number> = {
  common: 500,
  rare: 1000,
  epic: 2500,
  legendary: 6000,
  mythic: 10000,
};

const sprite = (file: string) => `sprites/pets/${file}.png`;

// Sprites are RLTiles tiles not used by monsters (see public/sprites/CREDITS.md).
export const PETS: PetDef[] = [
  { id: 'gloop', name: 'Gloop', rarity: 'common', attackPct: 0.15, effects: { hpMult: 0.05 }, sprite: sprite('gloop') },
  { id: 'mossdrake', name: 'Moss Drake', rarity: 'common', attackPct: 0.2, effects: { defenseMult: 0.05 }, sprite: sprite('moss-drake') },
  { id: 'griffon', name: 'Griffon', rarity: 'rare', attackPct: 0.25, effects: { attackSpeed: 0.05 }, sprite: sprite('griffon') },
  { id: 'direbeast', name: 'Dire Beast', rarity: 'rare', attackPct: 0.3, effects: { lifeSteal: 0.01 }, sprite: sprite('dire-beast') },
  { id: 'frostdrake', name: 'Frost Drake', rarity: 'epic', attackPct: 0.35, effects: { critChance: 0.03 }, sprite: sprite('frost-drake') },
  { id: 'tidedrake', name: 'Tide Drake', rarity: 'epic', attackPct: 0.35, effects: { healPower: 0.15, goldFind: 0.1 }, sprite: sprite('tide-drake') },
  { id: 'goldenwyrm', name: 'Golden Wyrm', rarity: 'legendary', attackPct: 0.45, effects: { luck: 0.3, goldFind: 0.2 }, sprite: sprite('golden-wyrm') },
  { id: 'emberserpent', name: 'Ember Serpent', rarity: 'legendary', attackPct: 0.55, effects: { skillDamage: 0.15 }, sprite: sprite('ember-serpent') },
];

const BY_ID: Record<string, PetDef> = Object.fromEntries(PETS.map((p) => [p.id, p]));
export const getPet = (id: string): PetDef | undefined => BY_ID[id];

export const petAttackPct = (def: PetDef, level: number) => def.attackPct * (1 + 0.08 * (level - 1));

export const petEffectsAt = (def: PetDef, level: number): HeroEffects => {
  const mult = 1 + 0.05 * (level - 1);
  const out: HeroEffects = {};
  for (const [k, v] of Object.entries(def.effects) as [keyof HeroEffects, number][]) out[k] = v * mult;
  return out;
};

// Pet prices follow the gold a regular kill pays on the player's deepest floor
// (`refGold`), like forge and shop prices, so pets stay a sink instead of maxing
// out once gold income outgrows fixed prices. The fixed numbers are the floors.

/** Gold for one egg. */
export const eggCost = (refGold: number) => Math.max(EGG_COST, Math.round(refGold * 40));

/** Gold to take a pet from `level` to the next. */
export const petUpgradeCost = (def: PetDef, level: number, refGold: number) =>
  Math.round(Math.max(150, refGold * 5) * Math.pow(1.15, level - 1) * COST_MULT[def.rarity]);

/** Gold back for a duplicate of a maxed pet. */
export const petMaxedRefund = (rarity: Rarity, refGold: number) =>
  Math.max(PET_MAXED_REFUND[rarity], Math.round(eggCost(refGold) * (PET_MAXED_REFUND[rarity] / EGG_COST)));
