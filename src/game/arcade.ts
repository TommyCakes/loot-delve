// Rules for the three mini-games. Pure rolls plus "claim" functions that
// apply results to the state. UI animates; this file decides.

import { INVENTORY_CAP, RARITIES, monsterScale } from './balance';
import { hatchEgg, log, sellValue } from './engine';
import { generateItem } from './items';
import { grantBoost } from './minigames';
import { getPet } from './pets';
import { weighted } from './rng';
import type { GameState, Item, Rarity } from './types';

/** Gold that a typical regular kill pays on the player's deepest floor. */
const floorGold = (state: GameState) => monsterScale(Math.max(1, state.maxFloor)).gold;

/** Put an item in the bag, or sell it if the bag is full. */
const giveItem = (state: GameState, item: Item) => {
  if (state.inventory.length < INVENTORY_CAP) state.inventory.unshift(item);
  else state.hero.gold += sellValue(item.rarity, item.itemLevel);
};

/** An item of exactly this rarity at the player's depth. */
const exactItem = (state: GameState, rarity: Rarity): Item => {
  let item = generateItem(Math.max(1, state.maxFloor), false, 0, rarity);
  for (let i = 0; i < 40 && item.rarity !== rarity; i++) item = generateItem(Math.max(1, state.maxFloor), false, 0, rarity);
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
  for (const item of p.items) giveItem(state, item);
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
