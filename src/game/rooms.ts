// Room choice: after each boss, pick one of three rooms for the next floor.
// A room's effects last until you leave that floor.

import type { HeroEffects } from './heroes';
import { weighted } from './rng';

export type RoomId =
  | 'treasure'
  | 'elite'
  | 'might'
  | 'warding'
  | 'training'
  | 'gems'
  | 'nest'
  | 'cursed';

export interface RoomMods {
  monsterHp?: number; // multiplier, e.g. 1.6
  monsterAttack?: number;
  goldMult?: number;
  xpMult?: number;
  dropBonus?: number; // added to drop chance
  luck?: number; // added to loot luck
  gemMult?: number; // boss gems
  eggChance?: number; // replaces the boss egg chance
  bossEpicPlus?: boolean; // boss item is at least epic
}

export interface RoomDef {
  id: RoomId;
  name: string;
  desc: string;
  risky: boolean;
  weight: number;
  /** Shown on the floor badge after entering, when it differs from `desc`. */
  activeText?: string;
  /** Bonuses to the hero while on the floor. */
  hero?: HeroEffects;
  mods?: RoomMods;
  sprite: string;
}

const icon = (f: string) => `sprites/rooms/${f}.png`;

export const ROOMS: Record<RoomId, RoomDef> = {
  treasure: {
    id: 'treasure',
    name: 'Treasure Vault',
    desc: 'A chest waits inside: a lucky item and a pile of gold right away.',
    activeText: 'Chest looted.',
    risky: false,
    weight: 10,
    sprite: icon('treasure'),
  },
  elite: {
    id: 'elite',
    name: 'Elite Den',
    desc: 'Tougher monsters (+60% HP, +40% attack). +75% gold and XP, more and better drops.',
    risky: true,
    weight: 9,
    mods: { monsterHp: 1.6, monsterAttack: 1.4, goldMult: 1.75, xpMult: 1.75, dropBonus: 0.15, luck: 0.5 },
    sprite: icon('elite'),
  },
  might: {
    id: 'might',
    name: 'Shrine of Might',
    desc: '+25% attack and +10% attack speed on this floor.',
    risky: false,
    weight: 10,
    hero: { attackMult: 0.25, attackSpeed: 0.1 },
    sprite: icon('might'),
  },
  warding: {
    id: 'warding',
    name: 'Shrine of Warding',
    desc: '+30% max HP and +25% defence on this floor.',
    risky: false,
    weight: 10,
    hero: { hpMult: 0.3, defenseMult: 0.25 },
    sprite: icon('warding'),
  },
  training: {
    id: 'training',
    name: 'Training Grounds',
    desc: 'Double XP on this floor.',
    risky: false,
    weight: 8,
    mods: { xpMult: 2 },
    sprite: icon('training'),
  },
  gems: {
    id: 'gems',
    name: 'Gem Cache',
    desc: 'Double gems from this floor’s boss.',
    risky: false,
    weight: 5,
    mods: { gemMult: 2 },
    sprite: icon('gems'),
  },
  nest: {
    id: 'nest',
    name: 'Wyrm Nest',
    desc: 'Monsters hit 20% harder, but the boss has a 35% chance to drop a pet egg.',
    risky: true,
    weight: 4,
    mods: { monsterAttack: 1.2, eggChance: 0.35 },
    sprite: icon('nest'),
  },
  cursed: {
    id: 'cursed',
    name: 'Cursed Altar',
    desc: 'Monsters +40% HP and attack. The boss drops an Epic-or-better item and 50% more gems.',
    risky: true,
    weight: 4,
    mods: { monsterHp: 1.4, monsterAttack: 1.4, bossEpicPlus: true, gemMult: 1.5 },
    sprite: icon('cursed'),
  },
};

export const ROOM_CHOICES = 3;
/** Seconds before a safe room is picked automatically (idle-friendly). */
export const ROOM_CHOICE_SECONDS = 12;
/** Treasure Vault: gold equal to this many boss kills on the floor. */
export const TREASURE_GOLD_BOSSES = 2;
export const TREASURE_LUCK = 1.5;

/** Three different rooms, weighted. */
export const rollRooms = (): RoomId[] => {
  const weights = Object.fromEntries(Object.values(ROOMS).map((r) => [r.id, r.weight])) as Record<RoomId, number>;
  const out: RoomId[] = [];
  while (out.length < ROOM_CHOICES) {
    const id = weighted(weights);
    out.push(id);
    weights[id] = 0;
  }
  return out;
};

/** The room picked if the player doesn't choose: the first safe one. */
export const defaultRoom = (options: RoomId[]): RoomId =>
  options.find((id) => !ROOMS[id].risky) ?? options[0];
