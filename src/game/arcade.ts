// Rules for the three mini-games. Pure rolls plus "claim" functions that
// apply results to the state. UI animates; this file decides.

import { RARITIES, monsterScale } from './balance';
import { addToBag, hatchEgg, log } from './engine';
import { generateItem } from './items';
import { grantBoost } from './minigames';
import { getPet } from './pets';
import { weighted } from './rng';
import { deepest } from './tiers';
import type { GameState, Item, Rarity } from './types';

/** Gold that a typical regular kill pays on the player's deepest floor. */
export const floorGold = (state: GameState) => monsterScale(deepest(state)).gold;

/** An item of exactly this rarity, by default at the player's deepest floor. */
export const exactItem = (state: GameState, rarity: Rarity, ilvl = deepest(state)): Item => {
  let item = generateItem(ilvl, false, 0, rarity);
  for (let i = 0; i < 40 && item.rarity !== rarity; i++) item = generateItem(ilvl, false, 0, rarity);
  item.rarity = rarity;
  return item;
};

/** What a game paid out, for the reward screen and the flings. */
export interface Payout {
  gold: number;
  gems: number;
  fragments: number;
  items: Item[];
  eggPetId?: string;
  boost?: 'luck' | 'gold' | 'drops';
  headline: string;
}

const emptyPayout = (headline: string): Payout => ({ gold: 0, gems: 0, fragments: 0, items: [], headline });

const applyPayout = (state: GameState, p: Payout) => {
  state.hero.gold += p.gold;
  state.hero.gems += p.gems;
  state.fragments += p.fragments;
  for (const item of p.items) addToBag(state, item);
  if (p.boost) grantBoost(state, p.boost);
};

// ======================================================================
// Delver's Wheel: stake a share of gold, spin for a multiplier or a prize.
// ======================================================================

export type WheelKind = 'bust' | 'mult' | 'fragments' | 'egg' | 'gems';

export interface WheelSegment {
  id: string;
  label: string;
  kind: WheelKind;
  /** Gold returned as a multiple of the stake (prizes also return the stake). */
  mult: number;
  weight: number;
}

export const WHEEL: WheelSegment[] = [
  { id: 'bust', label: 'Bust', kind: 'bust', mult: 0, weight: 30 },
  { id: 'x1.5', label: '1.5×', kind: 'mult', mult: 1.5, weight: 25 },
  { id: 'x2', label: '2×', kind: 'mult', mult: 2, weight: 18 },
  { id: 'frag', label: 'Shards', kind: 'fragments', mult: 1, weight: 4 },
  { id: 'x3', label: '3×', kind: 'mult', mult: 3, weight: 10 },
  { id: 'egg', label: 'Egg', kind: 'egg', mult: 1, weight: 3 },
  { id: 'x5', label: '5×', kind: 'mult', mult: 5, weight: 6 },
  { id: 'gems', label: 'Gems', kind: 'gems', mult: 1, weight: 2 },
  { id: 'x10', label: 'JACKPOT', kind: 'mult', mult: 10, weight: 2 },
];

export const WHEEL_STAKES = [0.1, 0.25, 0.5];
export const WHEEL_FRAGMENTS = 10;
export const WHEEL_GEMS = 60;

export const wheelStake = (state: GameState, share: number) => Math.floor(state.hero.gold * share);

/** Take the stake now and decide the outcome. The payout is claimed after the spin. */
export const spinWheel = (state: GameState, share: number): { segment: WheelSegment; stake: number } | null => {
  const stake = wheelStake(state, share);
  if (stake <= 0) return null;
  state.hero.gold -= stake;
  const id = weighted(Object.fromEntries(WHEEL.map((s) => [s.id, s.weight])) as Record<string, number>);
  return { segment: WHEEL.find((s) => s.id === id)!, stake };
};

export const claimWheel = (state: GameState, segment: WheelSegment, stake: number): Payout => {
  const p = emptyPayout(segment.kind === 'bust' ? 'Bust. The stake is gone.' : `${segment.label}!`);
  p.gold = Math.floor(stake * segment.mult);
  if (segment.kind === 'fragments') {
    p.fragments = WHEEL_FRAGMENTS;
    p.headline = `${WHEEL_FRAGMENTS} fragments, enough for a summon!`;
  }
  if (segment.kind === 'gems') {
    p.gems = WHEEL_GEMS;
    p.headline = `${WHEEL_GEMS} gems!`;
  }
  if (segment.id === 'x10') {
    p.boost = 'gold';
    p.headline = 'JACKPOT! Ten times the stake.';
  }
  applyPayout(state, p);
  if (segment.kind === 'egg') {
    const r = hatchEgg(state);
    p.eggPetId = r.petId;
    p.headline = `A pet egg hatched: ${getPet(r.petId)?.name}!`;
  }
  log(state, 'loot', `Wheel: ${p.headline}`);
  return p;
};

// ======================================================================
// The Descent: push your luck down a shaft. Bank the pot or lose it.
// ======================================================================

export interface DescentRun {
  depth: number;
  gold: number;
  fragments: number;
  items: Item[];
  collapsed: boolean;
  lastFind: string;
}

export const DESCENT_ITEM_DEPTHS: Record<number, Rarity> = { 5: 'rare', 10: 'epic', 15: 'legendary', 20: 'mythic' };

/** Chance the next step caves in, from the current depth. */
export const caveInChance = (depth: number) => Math.min(0.7, 0.05 + depth * 0.035);

export const newDescent = (): DescentRun => ({
  depth: 0,
  gold: 0,
  fragments: 0,
  items: [],
  collapsed: false,
  lastFind: 'The shaft yawns below. Every level down pays more, and shakes more.',
});

/** Take one step down. Mutates and returns the run. */
export const descend = (state: GameState, run: DescentRun): DescentRun => {
  if (run.collapsed) return run;
  if (Math.random() < caveInChance(run.depth)) {
    return { ...run, collapsed: true, lastFind: `Cave-in at level ${run.depth + 1}! The pot is buried.` };
  }
  const depth = run.depth + 1;
  const gold = Math.round(floorGold(state) * 6 * (1 + depth * 0.4));
  const frag = Math.random() < 0.4 ? 1 + (depth >= 8 ? 1 : 0) : 0;
  const items = [...run.items];
  let lastFind = `Level ${depth}: +${gold.toLocaleString()} gold${frag ? `, +${frag} fragment${frag > 1 ? 's' : ''}` : ''}.`;
  const rarity = DESCENT_ITEM_DEPTHS[depth];
  if (rarity) {
    const item = exactItem(state, rarity);
    items.push(item);
    lastFind = `Level ${depth}: a ${rarity} cache! ${item.name}.`;
  }
  return { ...run, depth, gold: run.gold + gold, fragments: run.fragments + frag, items, lastFind };
};

export const bankDescent = (state: GameState, run: DescentRun): Payout => {
  const p = emptyPayout(`Climbed out of level ${run.depth} with the pot.`);
  p.gold = run.gold;
  p.fragments = run.fragments;
  p.items = run.items;
  if (run.depth >= 12) p.boost = 'drops';
  applyPayout(state, p);
  log(state, 'loot', `Descent: banked ${run.gold.toLocaleString()} gold from level ${run.depth}.`);
  return p;
};

// ======================================================================
// Vault Cracking: skill timing; each pin upgrades the chest's rarity.
// ======================================================================

export const VAULT_PINS = 4; // pins 1..4 lift the chest Common -> Mythic
/** Sweet-zone width and needle speed for the pin being picked (index = pins already set). */
export const VAULT_ZONE = [0.24, 0.17, 0.12, 0.08];
export const VAULT_SPEED = [0.6, 0.8, 1.0, 1.25];

export const vaultRarity = (pins: number): Rarity => RARITIES[Math.min(pins, RARITIES.length - 1)];

const VAULT_FRAGMENTS: Record<Rarity, number> = { common: 1, rare: 3, epic: 5, legendary: 8, mythic: 12 };

export const openVault = (state: GameState, pins: number): Payout => {
  const rarity = vaultRarity(pins);
  const item = exactItem(state, rarity);
  const p = emptyPayout(`The ${rarity} chest opens!`);
  p.items = [item];
  p.fragments = VAULT_FRAGMENTS[rarity];
  p.gold = Math.round(floorGold(state) * 4 * (pins + 1));
  if (rarity === 'mythic') p.boost = 'luck';
  applyPayout(state, p);
  log(state, 'loot', `Vault: opened a ${rarity} chest with ${item.name}.`, rarity);
  return p;
};

/** A slipped pick jams the chest: a few fragments for the pins you did set. */
export const jamVault = (state: GameState, pins: number): Payout => {
  const p = emptyPayout('The pick slipped and the chest jammed.');
  p.fragments = pins;
  applyPayout(state, p);
  return p;
};

// ======================================================================
// Fishing: hold to lift the catch bar and keep the fish inside it.
// Progress fills while the fish is in the bar and drains while it is out.
// The fish's rarity sets how hard it fights and what it carries.
// ======================================================================

export interface FishDef {
  id: string;
  name: string;
  rarity: Rarity;
}

export const FISH: FishDef[] = [
  { id: 'minnow', name: 'Cave Minnow', rarity: 'common' },
  { id: 'mudskulker', name: 'Mudskulker', rarity: 'common' },
  { id: 'glowgill', name: 'Glowgill', rarity: 'rare' },
  { id: 'slatebream', name: 'Slate Bream', rarity: 'rare' },
  { id: 'lanterneel', name: 'Lantern Eel', rarity: 'epic' },
  { id: 'bonepike', name: 'Bonepike', rarity: 'legendary' },
  { id: 'deepking', name: 'Deepking Carp', rarity: 'mythic' },
];

export const FISH_ODDS: Record<Rarity, number> = { common: 50, rare: 28, epic: 14, legendary: 6, mythic: 2 };

export interface FishTuning {
  /** catch bar height, as a share of the water column */
  bar: number;
  /** fastest the fish swims, columns per second */
  speed: number;
  /** average seconds between darts to a new depth */
  dart: number;
  /** progress gained per second with the fish in the bar */
  fill: number;
  /** progress lost per second with the fish outside the bar */
  drain: number;
}

export const FISH_TUNING: Record<Rarity, FishTuning> = {
  common: { bar: 0.32, speed: 0.25, dart: 1.5, fill: 0.28, drain: 0.12 },
  rare: { bar: 0.28, speed: 0.36, dart: 1.2, fill: 0.24, drain: 0.15 },
  epic: { bar: 0.25, speed: 0.43, dart: 1.0, fill: 0.22, drain: 0.17 },
  legendary: { bar: 0.23, speed: 0.47, dart: 0.9, fill: 0.21, drain: 0.18 },
  mythic: { bar: 0.22, speed: 0.51, dart: 0.8, fill: 0.2, drain: 0.19 },
};

/** Catch-bar physics, shared by every fish. Columns per second (squared). */
export const REEL_LIFT = 2.4;
export const REEL_SINK = 1.9;
export const REEL_MAX_V = 1.3;
export const REEL_BOUNCE = 0.35;
export const REEL_START = 0.3;

export interface Reel {
  fish: FishDef;
  /** bottom of the catch bar, 0 (floor) .. 1 - bar */
  barY: number;
  barV: number;
  /** fish centre, 0..1 */
  fishY: number;
  fishTarget: number;
  /** seconds until the fish darts again */
  fishTimer: number;
  /** 0 = escaped, 1 = caught */
  progress: number;
  inside: boolean;
  state: 'reeling' | 'caught' | 'escaped';
}

/** Something bites: pick the fish. */
export const hookFish = (): FishDef => {
  const rarity = weighted(FISH_ODDS);
  const pool = FISH.filter((f) => f.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)];
};

export const newReel = (fish: FishDef): Reel => ({
  fish,
  barY: 0,
  barV: 0,
  fishY: 0.5,
  fishTarget: 0.5,
  fishTimer: 0.8,
  progress: REEL_START,
  inside: false,
  state: 'reeling',
});

/** Advance the reel by dt seconds. Pure: returns a new reel. */
export const stepReel = (reel: Reel, dt: number, holding: boolean, rand: () => number = Math.random): Reel => {
  if (reel.state !== 'reeling') return reel;
  const t = FISH_TUNING[reel.fish.rarity];
  dt = Math.min(dt, 0.05); // a dropped frame should not decide the catch

  // catch bar
  let barV = reel.barV + (holding ? REEL_LIFT : -REEL_SINK) * dt;
  barV = Math.max(-REEL_MAX_V, Math.min(REEL_MAX_V, barV));
  let barY = reel.barY + barV * dt;
  const top = 1 - t.bar;
  if (barY <= 0) {
    barY = 0;
    barV = barV < -0.2 ? -barV * REEL_BOUNCE : 0;
  } else if (barY >= top) {
    barY = top;
    barV = 0;
  }

  // fish: darts to a new depth now and then, swims there at up to its speed
  let { fishTarget, fishTimer } = reel;
  fishTimer -= dt;
  if (fishTimer <= 0) {
    fishTarget = 0.05 + rand() * 0.9;
    fishTimer = t.dart * (0.5 + rand());
  }
  const gap = fishTarget - reel.fishY;
  const move = Math.sign(gap) * Math.min(Math.abs(gap), t.speed * dt * (0.6 + 0.4 * Math.min(1, Math.abs(gap) * 4)));
  const fishY = Math.max(0.03, Math.min(0.97, reel.fishY + move));

  const inside = fishY >= barY && fishY <= barY + t.bar;
  const progress = Math.max(0, Math.min(1, reel.progress + (inside ? t.fill : -t.drain) * dt));
  const state = progress >= 1 ? 'caught' : progress <= 0 ? 'escaped' : 'reeling';
  return { ...reel, barY, barV, fishY, fishTarget, fishTimer, progress, inside, state };
};

const FISH_FRAGMENTS: Record<Rarity, number> = { common: 1, rare: 2, epic: 4, legendary: 6, mythic: 10 };
const FISH_TIER: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };

/** Landed: gold and fragments always; from Rare up the fish carries gear of its rarity. */
export const landFish = (state: GameState, fish: FishDef): Payout => {
  const tier = FISH_TIER[fish.rarity];
  const p = emptyPayout(`Landed a ${fish.name}!`);
  p.gold = Math.round(floorGold(state) * 4 * (tier + 1));
  p.fragments = FISH_FRAGMENTS[fish.rarity];
  if (tier >= 1) {
    const item = exactItem(state, fish.rarity);
    p.items = [item];
    p.headline = `Landed a ${fish.name}, with ${item.name} in its belly!`;
  }
  if (fish.rarity === 'mythic') p.boost = 'gold';
  applyPayout(state, p);
  log(state, 'loot', `Fishing: landed a ${fish.name}.`, tier >= 1 ? fish.rarity : undefined);
  return p;
};

/** Got away: a scale for your trouble, so a torch is never spent for nothing. */
export const loseFish = (state: GameState, fish: FishDef): Payout => {
  const p = emptyPayout(`The ${fish.name} slipped the hook.`);
  p.fragments = 1;
  applyPayout(state, p);
  return p;
};
