// Mini-games: shared plumbing (torches, boosts, fragments, game list).
// The games' own rules live in arcade.ts. Every play costs a torch.

import type { HeroEffects } from './heroes';
import type { BoostId, GameState } from './types';

export const TORCH_MAX = 3;
export const TORCH_REGEN_MS = 15 * 60 * 1000;
export const FRAGMENTS_PER_SUMMON = 10;
export const BOOST_MS = 10 * 60 * 1000;

export type GameId = 'wheel' | 'descent' | 'vault' | 'fish';

export interface MinigameDef {
  id: GameId;
  name: string;
  blurb: string;
  stakes: string;
}

export const MINIGAMES: MinigameDef[] = [
  {
    id: 'wheel',
    name: 'Delver’s Wheel',
    blurb: 'Stake a share of your gold and spin. Multipliers, jackpots, eggs and fragments.',
    stakes: 'Risk: lose the stake on a bust.',
  },
  {
    id: 'descent',
    name: 'The Descent',
    blurb: 'Climb down a collapsing shaft. Every level fattens the pot; climb out to keep it.',
    stakes: 'Risk: a cave-in loses the whole pot.',
  },
  {
    id: 'vault',
    name: 'Vault Cracking',
    blurb: 'Each pin you crack upgrades the chest, Common to Mythic. Open it or push on.',
    stakes: 'Risk: a slip jams the chest.',
  },
  {
    id: 'fish',
    name: 'Underlake Angling',
    blurb: 'Hold to raise the catch bar and keep the fish inside it. Rarer fish fight harder and carry gear.',
    stakes: 'Risk: let it slip and it swims off.',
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

export const spendTorch = (state: GameState): boolean => {
  refreshTorches(state);
  if (state.torches <= 0) return false;
  if (state.torches >= TORCH_MAX) state.torchTime = Date.now(); // regen clock starts when you dip below max
  state.torches--;
  return true;
};

/** Give back a torch for a game that was left before anything was risked. */
export const refundTorch = (state: GameState) => {
  state.torches = Math.min(TORCH_MAX, state.torches + 1);
  if (state.torches >= TORCH_MAX) state.torchTime = Date.now();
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

/** Grant or extend a boost. */
export const grantBoost = (state: GameState, id: BoostId) => {
  const now = Date.now();
  state.boosts[id] = Math.max(now, state.boosts[id] ?? 0) + BOOST_MS;
};
