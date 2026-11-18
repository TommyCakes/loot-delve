import { heroStats, log } from './engine';
import { HEROES, MAX_STARS } from './heroes';
import { FRAGMENTS_PER_SUMMON } from './minigames';
import { pick, weighted } from './rng';
import type { GameState, Rarity } from './types';

// Costs are in gems (premium currency).
export const PULL_COST = 100;
export const TEN_PULL_COST = 900; // one free pull's worth of discount

export const SUMMON_RATES: Record<Rarity, number> = {
  common: 55,
  rare: 30,
  epic: 11,
  legendary: 3.5,
  mythic: 0.5,
};

/** Every Nth pull without an Epic+ is guaranteed Epic or better. */
export const EPIC_PITY = 10;
/** Every Nth pull without a Legendary+ is guaranteed Legendary or better. */
export const LEGENDARY_PITY = 60;

const EPIC_PLUS: Record<Rarity, number> = { common: 0, rare: 0, epic: 11, legendary: 3.5, mythic: 0.5 };
const LEGENDARY_PLUS: Record<Rarity, number> = { common: 0, rare: 0, epic: 0, legendary: 3.5, mythic: 0.5 };

/** Gold returned for a duplicate of a hero already at max stars. */
export const MAXED_REFUND: Record<Rarity, number> = {
  common: 150,
  rare: 400,
  epic: 1000,
  legendary: 3000,
  mythic: 8000,
};

export interface SummonResult {
  heroId: string;
  rarity: Rarity;
  isNew: boolean;
  stars: number;
  refund: number;
}

const rollRarity = (state: GameState): Rarity => {
  const p = state.pity;
  if (p.sinceLegendary + 1 >= LEGENDARY_PITY) return weighted(LEGENDARY_PLUS);
  if (p.sinceEpic + 1 >= EPIC_PITY) return weighted(EPIC_PLUS);
  return weighted(SUMMON_RATES);
};

const pullOnce = (state: GameState): SummonResult => {
  const rarity = rollRarity(state);
  const def = pick(HEROES.filter((h) => h.rarity === rarity));

  const p = state.pity;
  const epicPlus = rarity !== 'common' && rarity !== 'rare';
  const legendaryPlus = rarity === 'legendary' || rarity === 'mythic';
  p.sinceEpic = epicPlus ? 0 : p.sinceEpic + 1;
  p.sinceLegendary = legendaryPlus ? 0 : p.sinceLegendary + 1;
  p.totalPulls++;

  const owned = state.roster[def.id];
  if (!owned) {
    state.roster[def.id] = { stars: 1 };
    return { heroId: def.id, rarity, isNew: true, stars: 1, refund: 0 };
  }
  if (owned.stars < MAX_STARS) {
    owned.stars++;
    return { heroId: def.id, rarity, isNew: false, stars: owned.stars, refund: 0 };
  }
  const refund = MAXED_REFUND[rarity];
  state.hero.gold += refund;
  return { heroId: def.id, rarity, isNew: false, stars: owned.stars, refund };
};

export const summonCost = (count: 1 | 10) => (count === 10 ? TEN_PULL_COST : PULL_COST);

/** One summon paid with mini-game fragments instead of gems. */
export const summonWithFragments = (state: GameState): SummonResult[] => {
  if (state.fragments < FRAGMENTS_PER_SUMMON) return [];
  state.fragments -= FRAGMENTS_PER_SUMMON;
  return [pullOnce(state)];
};

/** Spend gems and summon. Returns an empty list if the player can't afford it. */
export const summon = (state: GameState, count: 1 | 10): SummonResult[] => {
  const cost = summonCost(count);
  if (state.hero.gems < cost) return [];
  state.hero.gems -= cost;
  const results: SummonResult[] = [];
  for (let i = 0; i < count; i++) results.push(pullOnce(state));
  const best = results.filter((r) => r.isNew && (r.rarity === 'legendary' || r.rarity === 'mythic'));
  for (const r of best) {
    const def = HEROES.find((h) => h.id === r.heroId)!;
    log(state, 'loot', `A ${r.rarity} hero joins you: ${def.name}!`, r.rarity);
  }
  return results;
};

export const setActiveHero = (state: GameState, heroId: string) => {
  if (!state.roster[heroId]) return;
  const oldMax = heroStats(state).maxHp;
  state.hero.activeHeroId = heroId;
  const newMax = heroStats(state).maxHp;
  state.hero.hp = Math.min(newMax, (state.hero.hp / oldMax) * newMax);
};
