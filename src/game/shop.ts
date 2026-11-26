// The shop: a rotating stock of gear and supplies, plus permanent bag upgrades.
// Stock restocks for free every few hours, or early for gems.

import { deepest } from './tiers';
import { BAG_MAX_UPGRADES, bagCap, bagUpgradeCost } from './balance';
import { exactItem, floorGold } from './arcade';
import { addToBag, hatchEgg, log } from './engine';
import { BOOSTS, TORCH_MAX, grantBoost } from './minigames';
import { eggCost, getPet } from './pets';
import { uid, weighted } from './rng';
import type { BoostId, GameState, Rarity, ShopOffer } from './types';

export const SHOP_ROTATE_MS = 4 * 60 * 60 * 1000;
export const SHOP_REROLL_GEMS = 20;
/** Shop gear is a few item levels above what drops on your deepest floor. */
export const SHOP_ILVL_BONUS = 3;

const GEAR_WEIGHT: Record<Exclude<Rarity, 'common'>, number> = { rare: 50, epic: 33, legendary: 14, mythic: 3 };
/** Gear price as a multiple of one regular kill's gold on your deepest floor. Mythics cost gems. */
const GEAR_PRICE: Record<Rarity, number> = { common: 10, rare: 40, epic: 120, legendary: 350, mythic: 0 };
const MYTHIC_GEMS = 300;

const atLeast = (n: number, min: number) => Math.max(min, Math.round(n));

const gearOffer = (state: GameState): ShopOffer => {
  const rarity = weighted(GEAR_WEIGHT);
  const item = exactItem(state, rarity, deepest(state) + SHOP_ILVL_BONUS);
  const mythic = rarity === 'mythic';
  return {
    id: uid(),
    kind: 'item',
    item,
    left: 1,
    currency: mythic ? 'gems' : 'gold',
    price: mythic ? MYTHIC_GEMS : atLeast(floorGold(state) * GEAR_PRICE[rarity], 100),
  };
};

/** Roll a fresh stock: three pieces of gear, a torch, and two random supplies. */
export const rollShop = (state: GameState): ShopOffer[] => {
  const fg = floorGold(state);
  const supplies: ShopOffer[] = [
    { id: uid(), kind: 'fragments', amount: 3, left: 2, currency: 'gold', price: atLeast(fg * 60, 300) },
    { id: uid(), kind: 'gems', amount: 30, left: 2, currency: 'gold', price: atLeast(fg * 120, 600) },
    {
      id: uid(),
      kind: 'boost',
      boost: (['luck', 'gold', 'drops'] as BoostId[])[Math.floor(Math.random() * 3)],
      left: 1,
      currency: 'gold',
      price: atLeast(fg * 40, 200),
    },
    { id: uid(), kind: 'egg', left: 1, currency: 'gold', price: Math.round(eggCost(fg) * 0.6) },
  ];
  // shuffle and keep two
  for (let i = supplies.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [supplies[i], supplies[j]] = [supplies[j], supplies[i]];
  }
  return [
    gearOffer(state),
    gearOffer(state),
    gearOffer(state),
    { id: uid(), kind: 'torch', left: 2, currency: 'gold', price: atLeast(fg * 25, 150) },
    ...supplies.slice(0, 2),
  ];
};

/** Restock if the timer has run out (or the shop has never been stocked). */
export const refreshShop = (state: GameState, now = Date.now()) => {
  if (state.shop.offers.length > 0 && now < state.shop.restockAt) return;
  state.shop.offers = rollShop(state);
  state.shop.restockAt = now + SHOP_ROTATE_MS;
};

/** Pay gems to restock early. The free restock timer resets too. */
export const rerollShop = (state: GameState) => {
  if (state.hero.gems < SHOP_REROLL_GEMS) return;
  state.hero.gems -= SHOP_REROLL_GEMS;
  state.shop.offers = rollShop(state);
  state.shop.restockAt = Date.now() + SHOP_ROTATE_MS;
  log(state, 'info', 'The shop restocked.');
};

export const offerName = (o: ShopOffer): string => {
  switch (o.kind) {
    case 'item':
      return o.item!.name;
    case 'torch':
      return 'Torch';
    case 'fragments':
      return `${o.amount} fragments`;
    case 'gems':
      return `${o.amount} gems`;
    case 'boost':
      return BOOSTS[o.boost!].name;
    case 'egg':
      return 'Pet egg';
  }
};

export const offerDesc = (o: ShopOffer): string => {
  switch (o.kind) {
    case 'item':
      return `Item level ${o.item!.itemLevel}`;
    case 'torch':
      return 'One more mini-game play';
    case 'fragments':
      return 'Toward a hero summon';
    case 'gems':
      return 'Trade gold for gems';
    case 'boost':
      return `${BOOSTS[o.boost!].desc} for 10 minutes`;
    case 'egg':
      return 'Hatches a random pet';
  }
};

/** Why an offer can't be bought right now, or null if it can. */
export const cantBuy = (state: GameState, o: ShopOffer): string | null => {
  if (o.left <= 0) return 'Sold out';
  if (o.kind === 'torch' && state.torches >= TORCH_MAX) return 'Torches full';
  if (o.kind === 'item' && state.inventory.length >= bagCap(state)) return 'Bag full';
  const purse = o.currency === 'gold' ? state.hero.gold : state.hero.gems;
  if (purse < o.price) return o.currency === 'gold' ? 'Not enough gold' : 'Not enough gems';
  return null;
};

/** Buy an offer. Returns a short line describing what you got, or null if it couldn't be bought. */
export const buyOffer = (state: GameState, offerId: string): string | null => {
  const o = state.shop.offers.find((x) => x.id === offerId);
  if (!o || cantBuy(state, o)) return null;
  if (o.currency === 'gold') state.hero.gold -= o.price;
  else state.hero.gems -= o.price;
  o.left--;
  let line = `Bought ${offerName(o)}.`;
  switch (o.kind) {
    case 'item':
      addToBag(state, o.item!);
      log(state, 'loot', `Bought ${o.item!.name}.`, o.item!.rarity);
      break;
    case 'torch':
      state.torches = Math.min(TORCH_MAX, state.torches + 1);
      if (state.torches >= TORCH_MAX) state.torchTime = Date.now();
      break;
    case 'fragments':
      state.fragments += o.amount ?? 0;
      break;
    case 'gems':
      state.hero.gems += o.amount ?? 0;
      break;
    case 'boost':
      grantBoost(state, o.boost!);
      break;
    case 'egg': {
      const r = hatchEgg(state);
      line = `The egg hatched: ${getPet(r.petId)?.name ?? 'a pet'}!`;
      log(state, 'loot', line, r.rarity);
      break;
    }
  }
  return line;
};

// ---------- bag upgrades ----------

export const nextBagCost = (state: GameState): number | null =>
  state.bagUpgrades >= BAG_MAX_UPGRADES ? null : bagUpgradeCost(state.bagUpgrades);

export const buyBagUpgrade = (state: GameState) => {
  const cost = nextBagCost(state);
  if (cost === null || state.hero.gold < cost) return;
  state.hero.gold -= cost;
  state.bagUpgrades++;
  log(state, 'info', `Bag expanded to ${bagCap(state)} slots.`);
};
