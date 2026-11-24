// Developer console actions for testing. Not part of normal play.

import { TIERS, deepest, depth, reachFloor } from './tiers';
import { RARITIES, bagCap, xpToLevel } from './balance';
import { heroStats, log } from './engine';
import { HEROES, MAX_STARS } from './heroes';
import { generateItem } from './items';
import { TORCH_MAX } from './minigames';
import { PETS, PET_MAX_LEVEL } from './pets';
import type { GameState, Rarity } from './types';

const note = (state: GameState, text: string) => log(state, 'info', `[dev] ${text}`);

export const devAddGold = (s: GameState, n: number) => {
  s.hero.gold += n;
  note(s, `+${n.toLocaleString()} gold`);
};
export const devAddGems = (s: GameState, n: number) => {
  s.hero.gems += n;
  note(s, `+${n.toLocaleString()} gems`);
};
export const devAddFragments = (s: GameState, n: number) => {
  s.fragments += n;
  note(s, `+${n} fragments`);
};
export const devRefillTorches = (s: GameState) => {
  s.torches = TORCH_MAX;
  s.torchTime = Date.now();
  note(s, 'torches refilled');
};
export const devFullHeal = (s: GameState) => {
  s.hero.hp = heroStats(s).maxHp;
  note(s, 'full heal');
};
/** The current monster's next blow kills the hero, ending the run as a real death would. */
export const devDie = (s: GameState) => {
  s.devGod = false;
  s.monster.attack = Number.MAX_SAFE_INTEGER;
  note(s, 'the next blow is fatal');
};
export const devToggleGod = (s: GameState) => {
  s.devGod = !s.devGod;
  note(s, `god mode ${s.devGod ? 'on' : 'off'}`);
};
export const devAddLevels = (s: GameState, n: number) => {
  for (let i = 0; i < n; i++) {
    s.hero.level++;
    s.hero.skillPoints++;
  }
  s.hero.xp = Math.min(s.hero.xp, xpToLevel(s.hero.level) - 1);
  s.hero.hp = heroStats(s).maxHp;
  note(s, `+${n} levels (now ${s.hero.level})`);
};
export const devAddSkillPoints = (s: GameState, n: number) => {
  s.hero.skillPoints += n;
  note(s, `+${n} skill points`);
};
export const devGiveItem = (s: GameState, rarity: Rarity): void => {
  if (s.inventory.length >= bagCap(s)) s.inventory.pop();
  // generateItem treats rarity as a minimum; reroll until it's exact
  let item = generateItem(deepest(s), false, 0, rarity);
  for (let i = 0; i < 50 && item.rarity !== rarity; i++) item = generateItem(deepest(s), false, 0, rarity);
  item.rarity = rarity;
  s.inventory.unshift(item);
  note(s, `gave ${item.name}`);
};
export const devUnlockHeroes = (s: GameState) => {
  for (const h of HEROES) s.roster[h.id] = { stars: MAX_STARS };
  note(s, 'all heroes at max stars');
};
export const devUnlockPets = (s: GameState) => {
  for (const p of PETS) s.pets[p.id] = { level: PET_MAX_LEVEL };
  s.activePetId ??= PETS[0].id;
  note(s, 'all pets at max level');
};
export const devSetMaxFloor = (s: GameState, floor: number) => {
  reachFloor(s, floor);
  s.highestCleared = Math.max(s.highestCleared, depth(s) - 1);
  note(s, `best floor on this tier set to ${s.maxFloor}`);
};
export const devUnlockTiers = (s: GameState) => {
  s.tiersUnlocked = TIERS.length;
  note(s, 'all difficulty tiers unlocked');
};
export const devClearBoosts = (s: GameState) => {
  s.boosts = {};
  note(s, 'boosts cleared');
};
export const devSetSpeed = (s: GameState, speed: number) => {
  s.speed = speed;
};

export const DEV_RARITIES = RARITIES;
