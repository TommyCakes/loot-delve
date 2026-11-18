// Mini-games: short active games that feed the idle loop.
// Plays cost a torch; torches regenerate in real time. Rewards are computed
// here so the UI only reports a score.

import type { HeroEffects } from './heroes';
import { monsterScale } from './balance';
import type { BoostId, GameState } from './types';

export const TORCH_MAX = 3;
export const TORCH_REGEN_MS = 15 * 60 * 1000;
export const FRAGMENTS_PER_SUMMON = 10;
export const BOOST_MS = 10 * 60 * 1000;

export type GameId = 'lockpick' | 'memory' | 'rush';

export interface MinigameDef {
  id: GameId;
  name: string;
  blurb: string;
  rewardHint: string;
  boost: BoostId;
}

export const MINIGAMES: MinigameDef[] = [
  {
    id: 'lockpick',
    name: 'Lockpick',
    blurb: 'Tap as the needle crosses the gold zone. Five pins, each faster.',
    rewardHint: 'Fragments. Pick all 5 for Lucky Streak.',
    boost: 'luck',
  },
  {
    id: 'memory',
    name: 'Rune Memory',
    blurb: 'Flip cards and match all six rune pairs before time runs out.',
    rewardHint: 'Fragments and gold. Few misses for Golden Touch.',
    boost: 'gold',
  },
  {
    id: 'rush',
    name: 'Gem Rush',
    blurb: 'Fifteen seconds: tap gems and coins, never skulls.',
    rewardHint: 'Fragments and a few gems. Score 20 for Hunter’s Eye.',
    boost: 'drops',
  },
];

export const BOOSTS: Record<BoostId, { name: string; desc: string; effects: HeroEffects }> = {
  luck: { name: 'Lucky Streak', desc: '+50% loot luck', effects: { luck: 0.5 } },
  gold: { name: 'Golden Touch', desc: '+50% gold found', effects: { goldFind: 0.5 } },
  drops: { name: 'Hunter’s Eye', desc: '+10% item drop chance', effects: { dropChance: 0.1 } },
};

// ---------- torches ----------

/** Add any torches earned since torchTime. Call before reading torches. */
export const refreshTorches = (state: GameState, now = Date.now()) => {
  if (state.torches >= TORCH_MAX) {
    state.torchTime = now;
    return;
  }
  const gained = Math.floor((now - state.torchTime) / TORCH_REGEN_MS);
  if (gained > 0) {
    state.torches = Math.min(TORCH_MAX, state.torches + gained);
    state.torchTime = state.torches >= TORCH_MAX ? now : state.torchTime + gained * TORCH_REGEN_MS;
  }
};

/** Milliseconds until the next torch, or 0 when full. */
export const nextTorchIn = (state: GameState, now = Date.now()) =>
  state.torches >= TORCH_MAX ? 0 : Math.max(0, state.torchTime + TORCH_REGEN_MS - now);

export const startGame = (state: GameState): boolean => {
  refreshTorches(state);
  if (state.torches <= 0) return false;
  if (state.torches >= TORCH_MAX) state.torchTime = Date.now(); // regen clock starts when you dip below max
  state.torches--;
  return true;
};

// ---------- boosts ----------

export const activeBoosts = (state: GameState, now = Date.now()): BoostId[] =>
  (Object.entries(state.boosts) as [BoostId, number][]).filter(([, until]) => until > now).map(([id]) => id);

export const boostEffects = (state: GameState, now = Date.now()): HeroEffects => {
  const out: HeroEffects = {};
  for (const id of activeBoosts(state, now)) {
    for (const [k, v] of Object.entries(BOOSTS[id].effects) as [keyof HeroEffects, number][]) {
      out[k] = (out[k] ?? 0) + v;
    }
  }
  return out;
};

// ---------- rewards ----------

export interface Reward {
  fragments: number;
  gold: number;
  gems: number;
  boost: BoostId | null;
}

/**
 * Score meaning per game:
 * - lockpick: pins picked (0..5)
 * - memory: pairs found (0..6), plus misses
 * - rush: points (gems and coins +1, skulls -2)
 */
export const rewardFor = (state: GameState, game: GameId, score: number, misses = 0): Reward => {
  const floorGold = monsterScale(Math.max(1, state.maxFloor)).gold;
  switch (game) {
    case 'lockpick':
      return {
        fragments: score + (score === 5 ? 3 : 0),
        gold: 0,
        gems: 0,
        boost: score === 5 ? 'luck' : null,
      };
    case 'memory':
      return {
        fragments: score,
        gold: Math.round(score * floorGold * 6),
        gems: 0,
        boost: score === 6 && misses <= 3 ? 'gold' : null,
      };
    case 'rush': {
      const s = Math.max(0, score);
      return {
        fragments: Math.min(7, Math.floor(s / 3)),
        gold: 0,
        gems: Math.floor(s / 4),
        boost: s >= 20 ? 'drops' : null,
      };
    }
  }
};

export const claimReward = (state: GameState, reward: Reward) => {
  state.fragments += reward.fragments;
  state.hero.gold += reward.gold;
  state.hero.gems += reward.gems;
  if (reward.boost) {
    const now = Date.now();
    // stacking the same boost extends it
    state.boosts[reward.boost] = Math.max(now, state.boosts[reward.boost] ?? 0) + BOOST_MS;
  }
};
