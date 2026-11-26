// Blacksmith and Enchanter: gold sinks that make gear stronger.
// Blacksmith: upgrade base stats (+1 to +10) and reforge old gear to the deepest item level.
// Enchanter: reroll an affix's value, replace an affix, add one enchantment line (Epic+).
// Every action works on bag or equipped items; nothing here can destroy or downgrade an item.

import { AFFIX_POOL, baseStatsFor, rollAffixValue } from './items';
import { RARITIES, RARITY_MULT, monsterScale } from './balance';
import { log } from './engine';
import { rand, pick } from './rng';
import { deepest } from './tiers';
import type { EnchantKey, GameState, Item, Materials, Rarity } from './types';

export const MAX_UPGRADE = 10;

// materials from salvage: iron for upgrades and reforging, dust for replacing affixes and enchanting
export const upgradeIron = (item: Item) => 2 * ((item.upgrade ?? 0) + 1); // +1 needs 2 ... +10 needs 20
export const REFORGE_IRON = 10;
const DUST_STEP: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 5 };
export const replaceDust = (item: Item) => DUST_STEP[item.rarity];
export const enchantDust = (item: Item) => DUST_STEP[item.rarity] + 1 + (item.rarity === 'mythic' ? 2 : 0); // epic 3, legendary 4, mythic 8

/** Chance an attempt to reach this upgrade level succeeds. A failure only costs the gold. */
export const upgradeChance = (target: number) => [1, 1, 1, 1, 1, 1, 0.85, 0.75, 0.6, 0.5, 0.4][target] ?? 0;

// how much rarer gear costs to work on
const RARITY_COST: Record<Rarity, number> = { common: 1, rare: 1.5, epic: 2.5, legendary: 4, mythic: 6 };

/** Gold a regular kill pays at this item level: the yardstick for every forge price. */
const killGold = (ilvl: number) => monsterScale(ilvl).gold;
const price = (item: Item, kills: number) => Math.round(killGold(item.itemLevel) * kills * RARITY_COST[item.rarity]);

export const upgradeCost = (item: Item) => Math.round(price(item, 20) * Math.pow(1.45, item.upgrade ?? 0));
export const reforgeCost = (state: GameState, item: Item) =>
  Math.round(killGold(deepest(state)) * 30 * RARITY_COST[item.rarity]);
export const rerollCost = (item: Item) => price(item, 8);
export const replaceCost = (item: Item) => price(item, 25);
export const enchantCost = (item: Item) => price(item, 40);

export const canReforge = (state: GameState, item: Item) => item.itemLevel < deepest(state);
export const canEnchant = (item: Item) => RARITIES.indexOf(item.rarity) >= RARITIES.indexOf('epic');

// enchantment lines: [min, max] at Epic, scaled up a little for Legendary and Mythic
export const ENCHANTS: Record<EnchantKey, [number, number]> = {
  goldFind: [0.1, 0.25],
  skillDamage: [0.08, 0.2],
  cooldownReduction: [0.04, 0.1],
  petDamage: [0.15, 0.35],
  healPower: [0.1, 0.25],
  luck: [0.1, 0.25],
};
const ENCHANT_RARITY: Partial<Record<Rarity, number>> = { epic: 1, legendary: 1.25, mythic: 1.6 };

export type ForgeResult = { ok: true; text: string } | { ok: false; text: string };

/** Every item the player owns, equipped first, so the forge can find one by id. */
const findItem = (state: GameState, id: string): Item | undefined =>
  Object.values(state.hero.equipped).find((i) => i?.id === id) ?? state.inventory.find((i) => i.id === id);

/** Can the player cover this price? Gold always; iron and dust when asked. */
export const affordable = (state: GameState, gold: number, mats: Partial<Materials> = {}) =>
  state.hero.gold >= gold && state.materials.iron >= (mats.iron ?? 0) && state.materials.dust >= (mats.dust ?? 0);

const pay = (state: GameState, gold: number, mats: Partial<Materials> = {}): boolean => {
  if (!affordable(state, gold, mats)) return false;
  state.hero.gold -= gold;
  state.materials.iron -= mats.iron ?? 0;
  state.materials.dust -= mats.dust ?? 0;
  return true;
};

const NOT_ENOUGH: ForgeResult = { ok: false, text: 'Not enough gold or materials.' };

// ---------- blacksmith ----------

export const upgradeItem = (state: GameState, id: string): ForgeResult | null => {
  const item = findItem(state, id);
  const level = item?.upgrade ?? 0;
  if (!item || level >= MAX_UPGRADE) return null;
  if (!pay(state, upgradeCost(item), { iron: upgradeIron(item) })) return NOT_ENOUGH;
  const target = level + 1;
  if (Math.random() >= upgradeChance(target)) {
    log(state, 'info', `The upgrade to +${target} failed. ${item.name} is unharmed.`);
    return { ok: false, text: `The hammer slipped: still +${level}. Only the gold is lost.` };
  }
  item.upgrade = target;
  log(state, 'loot', `${item.name} upgraded to +${target}.`, item.rarity);
  return { ok: true, text: `Upgraded to +${target}.` };
};

/** Bring an item up to the deepest item level, rolling its numbers afresh there; stats and upgrades stay. */
export const reforgeItem = (state: GameState, id: string): ForgeResult | null => {
  const item = findItem(state, id);
  if (!item || !canReforge(state, item)) return null;
  if (!pay(state, reforgeCost(state, item), { iron: REFORGE_IRON })) return NOT_ENOUGH;
  const ilvl = deepest(state);
  const mult = RARITY_MULT[item.rarity];
  item.itemLevel = ilvl;
  item.base = baseStatsFor(item.slot, ilvl, mult);
  item.affixes = item.affixes.map((a) => ({ stat: a.stat, value: rollAffixValue(a.stat, ilvl, mult) }));
  log(state, 'loot', `${item.name} reforged to item level ${ilvl}.`, item.rarity);
  return { ok: true, text: `Reforged to item level ${ilvl}.` };
};

// ---------- enchanter ----------

/** Reroll one affix's number, keeping its stat. */
export const rerollAffix = (state: GameState, id: string, index: number): ForgeResult | null => {
  const item = findItem(state, id);
  const affix = item?.affixes[index];
  if (!item || !affix) return null;
  if (!pay(state, rerollCost(item))) return NOT_ENOUGH;
  affix.value = rollAffixValue(affix.stat, item.itemLevel, RARITY_MULT[item.rarity]);
  return { ok: true, text: 'The runes settle on a new value.' };
};

/** Swap one affix for a stat the item doesn't already carry. */
export const replaceAffix = (state: GameState, id: string, index: number): ForgeResult | null => {
  const item = findItem(state, id);
  if (!item || !item.affixes[index]) return null;
  const taken = new Set(item.affixes.map((a) => a.stat));
  const pool = AFFIX_POOL.filter((s) => !taken.has(s));
  if (pool.length === 0) return null;
  if (!pay(state, replaceCost(item), { dust: replaceDust(item) })) return NOT_ENOUGH;
  const stat = pick(pool);
  item.affixes[index] = { stat, value: rollAffixValue(stat, item.itemLevel, RARITY_MULT[item.rarity]) };
  return { ok: true, text: 'A new rune takes the old one’s place.' };
};

/** Add (or replace) the item's enchantment line. */
export const enchantItem = (state: GameState, id: string): ForgeResult | null => {
  const item = findItem(state, id);
  if (!item || !canEnchant(item)) return null;
  if (!pay(state, enchantCost(item), { dust: enchantDust(item) })) return NOT_ENOUGH;
  const effect = pick(Object.keys(ENCHANTS) as EnchantKey[]);
  const [lo, hi] = ENCHANTS[effect];
  const value = Math.round(rand(lo, hi) * (ENCHANT_RARITY[item.rarity] ?? 1) * 1000) / 1000;
  item.enchant = { effect, value };
  log(state, 'loot', `${item.name} is enchanted.`, item.rarity);
  return { ok: true, text: 'The enchantment takes.' };
};
