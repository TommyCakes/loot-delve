// All tunable numbers live here so balancing doesn't mean hunting through logic.

import type { GameState, Rarity, Stats } from './types';

export const TICK_SECONDS = 0.1;

export const KILLS_PER_FLOOR = 5; // the 5th fight on a floor is a boss
// Bag: starts at 80 slots; each upgrade bought adds 10.
export const BAG_BASE = 80;
export const BAG_STEP = 10;
export const BAG_MAX_UPGRADES = 12;
export const bagCap = (state: GameState) => BAG_BASE + BAG_STEP * (state.bagUpgrades ?? 0);
/** Gold for the next bag upgrade, given how many are owned. */
export const bagUpgradeCost = (owned: number) => Math.round(1500 * Math.pow(2, owned));
export const SKILL_SLOTS = 4; // the 4th opens at level 20 (SLOT_LEVELS in skills.ts)
export const MAX_SKILL_RANK = 10;
export const RESPAWN_DELAY = 0.6;
export const REGEN_BETWEEN_FIGHTS = 0.06; // share of max HP healed after each kill

export const HERO_BASE: Stats = {
  maxHp: 100,
  attack: 10,
  defense: 5,
  critChance: 0.05,
  critDamage: 0.5,
  attackSpeed: 1,
  lifeSteal: 0,
};

export const PER_LEVEL = { maxHp: 12, attack: 2, defense: 1 };

export const xpToLevel = (level: number) => Math.floor(20 * Math.pow(1.22, level - 1));

export const monsterScale = (floor: number) => ({
  hp: 40 + 16 * floor ** 1.8 * Math.pow(1.035, floor),
  attack: 8 + 2.6 * floor ** 1.3 * Math.pow(1.035, floor),
  defense: 2 + floor * 2,
  xp: 6 * Math.pow(1.13, floor - 1),
  gold: 3 * Math.pow(1.15, floor - 1),
});

export const BOSS = { hp: 5, attack: 1.5, xp: 5, gold: 8 };

export const DROP_CHANCE = 0.35;

// Gems: premium currency, earned in play only.
export const START_GEMS = 300;
export const gemsPerBoss = (floor: number) => 5 + Math.floor(floor / 5);
export const FIRST_CLEAR_GEMS = 20;
export const LEVEL_UP_GEMS = 10;

export const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export const RARITY_WEIGHT: Record<Rarity, number> = {
  common: 60,
  rare: 28,
  epic: 9,
  legendary: 2.5,
  mythic: 0.5,
};

// Bosses roll rarity with these weights instead.
export const BOSS_RARITY_WEIGHT: Record<Rarity, number> = {
  common: 0,
  rare: 50,
  epic: 35,
  legendary: 12,
  mythic: 3,
};

export const RARITY_MULT: Record<Rarity, number> = {
  common: 1,
  rare: 1.3,
  epic: 1.7,
  legendary: 2.2,
  mythic: 3,
};

export const RARITY_AFFIXES: Record<Rarity, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
  mythic: 4,
};

export const SELL_VALUE: Record<Rarity, number> = {
  common: 1,
  rare: 3,
  epic: 8,
  legendary: 25,
  mythic: 80,
};

/** Defense reduces damage with diminishing returns. */
export const mitigate = (damage: number, defense: number) => damage * (100 / (100 + defense));
