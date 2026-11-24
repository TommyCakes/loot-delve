// Difficulty tiers. A run is FLOORS_PER_TIER floors; beating the last floor's boss
// unlocks the next tier, which replays the floors at greater depth: Mortal floor 1
// fights like floor 101, so monsters, gold and item levels keep climbing, and each
// tier adds rarity luck on top.

import type { GameState } from './types';

export const FLOORS_PER_TIER = 100;

export interface TierDef {
  id: string;
  name: string;
  blurb: string;
  /** added to loot luck (rarer drops) on this tier */
  luck: number;
}

export const TIERS: TierDef[] = [
  { id: 'seraphic', name: 'Seraphic', blurb: 'The descent begins under a watchful light.', luck: 0 },
  { id: 'mortal', name: 'Mortal', blurb: 'No blessings now. The depths fight back.', luck: 0.25 },
  { id: 'fallen', name: 'Fallen', blurb: 'Grace is gone; the monsters remember you.', luck: 0.5 },
  { id: 'demonic', name: 'Demonic', blurb: 'The pit itself wants you dead. The loot is worth it.', luck: 0.8 },
];

export const tierDef = (state: GameState) => TIERS[Math.min(state.tier, TIERS.length - 1)];

/** Depth of a floor on a tier: what monsters, gold and item levels scale with. */
export const depthOf = (tier: number, floor: number) => tier * FLOORS_PER_TIER + floor;

/** Depth of the floor being fought. */
export const depth = (state: GameState) => depthOf(state.tier, state.floor);

/** Deepest depth ever reached on any tier: what shop and mini-game rewards scale with. */
export const deepest = (state: GameState) =>
  Math.max(1, ...state.tierBest.map((best, t) => (best > 0 ? depthOf(t, best) : 0)));

/** Record a new best floor on the current tier. */
export const reachFloor = (state: GameState, floor: number) => {
  state.maxFloor = Math.max(state.maxFloor, Math.min(floor, FLOORS_PER_TIER));
  state.tierBest[state.tier] = Math.max(state.tierBest[state.tier] ?? 0, state.maxFloor);
};

/** The last floor's boss fell: open the next tier if there is one. Returns its name. */
export const unlockNextTier = (state: GameState): string | null => {
  const next = state.tier + 1;
  if (next >= TIERS.length || state.tiersUnlocked > next) return null;
  state.tiersUnlocked = next + 1;
  return TIERS[next].name;
};

export const canEnterTier = (state: GameState, tier: number) => tier >= 0 && tier < state.tiersUnlocked;
