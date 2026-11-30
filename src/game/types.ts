import type { RoomId } from './rooms';

// Core data types. Anything that can be drawn has an optional `sprite`:
// a path under /public (e.g. "sprites/items/sword.png"). When it is missing
// or fails to load, the UI falls back to a text label in a rarity frame.

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type Slot = 'weapon' | 'helm' | 'chest' | 'ring';

export type StatKey =
  | 'maxHp'
  | 'attack'
  | 'defense'
  | 'critChance' // 0..1
  | 'critDamage' // multiplier bonus, e.g. 0.5 = +50%
  | 'attackSpeed' // attacks per second
  | 'lifeSteal'; // 0..1 of damage dealt

export type Stats = Record<StatKey, number>;

export interface Affix {
  stat: StatKey;
  value: number;
}

export interface Item {
  id: string;
  name: string;
  slot: Slot;
  rarity: Rarity;
  itemLevel: number;
  base: Affix[];
  affixes: Affix[];
  sprite?: string;
  upgrade?: number; // blacksmith level, 0-10: each level adds to the base stats
  enchant?: Enchant; // enchanter's extra line (Epic and up)
}

/** Hero effect keys an enchantment can carry (see forge.ts). */
export type EnchantKey = 'goldFind' | 'skillDamage' | 'cooldownReduction' | 'petDamage' | 'healPower' | 'luck';

export interface Enchant {
  effect: EnchantKey;
  value: number;
}

export type SkillId =
  | 'powerStrike'
  | 'secondWind'
  | 'fireball'
  | 'battleCry'
  // class skills (need points in that passive-tree class)
  | 'shieldWall'
  | 'bloodFrenzy'
  | 'ambush'
  | 'volley'
  | 'frostNova'
  | 'drainLife'
  | 'boneSpear'
  | 'holyLight';

export interface SkillState {
  rank: number; // 0 = not learned
  cooldownLeft: number; // seconds
}

export interface Monster {
  name: string;
  isBoss: boolean;
  level: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  attackSpeed: number;
  sprite?: string;
  elite?: EliteId; // elites carry one modifier (see monsters.ts)
}

export type EliteId = 'armoured' | 'frenzied' | 'vampiric' | 'giant' | 'brutal';

/** What a run (one descent, from camp until death or return) has done so far. */
export interface RunStats {
  tier: number;
  startFloor: number;
  deepestFloor: number; // deepest floor reached this run; floor jumps stop here
  floorsCleared: number;
  kills: number;
  elites: number;
  bosses: number;
  gold: number;
  xp: number;
  levels: number;
  loot: Partial<Record<Rarity, number>>;
  bestDrop: { name: string; rarity: Rarity; score: number } | null;
  startedAt: number; // epoch ms
  dungeon?: DungeonId; // a dungeon run (see dungeons.ts) instead of the main floors
  dungeonLevel?: number; // the depth its monsters fight at
  found?: { iron: number; dust: number; eggs: number }; // dungeon rewards so far
}

export type DungeonId = 'ironMine' | 'arcaneVault' | 'gildedHoard' | 'beastDen';

export interface RunSummary extends RunStats {
  cleared?: boolean; // a dungeon whose boss fell
  endFloor: number;
  endedAt: number; // epoch ms
  killedBy: { name: string; level: number; isBoss: boolean; elite?: EliteId } | null; // null: returned to camp
}

export type LogKind = 'hit' | 'crit' | 'skill' | 'heal' | 'loot' | 'level' | 'death' | 'info' | 'pet' | 'gem';

export interface LogEntry {
  id: number;
  kind: LogKind;
  text: string;
  rarity?: Rarity;
}

export interface Buff {
  attackMult: number;
  timeLeft: number;
}

export interface Hero {
  level: number;
  xp: number;
  hp: number;
  gold: number;
  gems: number; // premium currency, earned in play; spent on hero summons
  skillPoints: number;
  equipped: Partial<Record<Slot, Item>>;
  skills: Record<SkillId, SkillState>;
  skillSlots: (SkillId | null)[]; // skills auto-cast in battle
  buff: Buff | null;
  guard?: { cut: number; timeLeft: number } | null; // Shield Wall: share of damage taken removed
  haste?: { speed: number; timeLeft: number } | null; // Blood Frenzy: attack speed bonus
  activeHeroId: string;
}

export interface OwnedHero {
  stars: number;
}

export interface OwnedPet {
  level: number;
}

export interface Pity {
  sinceEpic: number;
  sinceLegendary: number;
  totalPulls: number;
}

/** A short-lived combat event for floating damage numbers. Never saved. */
export interface CombatEvent {
  id: number;
  target: 'monster' | 'hero';
  amount: number;
  kind: 'hit' | 'crit' | 'skill' | 'pet' | 'heal' | 'hurt';
}

export type BoostId = 'luck' | 'gold' | 'drops';

export type ShopKind = 'item' | 'torch' | 'fragments' | 'gems' | 'boost' | 'egg';

export interface ShopOffer {
  id: string;
  kind: ShopKind;
  price: number;
  currency: 'gold' | 'gems';
  left: number; // purchases remaining this rotation
  amount?: number; // fragments or gems granted
  item?: Item;
  boost?: BoostId;
}

export interface ShopState {
  offers: ShopOffer[];
  restockAt: number; // epoch ms of the next free restock
}

export interface Materials {
  iron: number;
  dust: number;
}

/** Rarities the full-bag filter may sell. Legendary and Mythic are never auto-sold. */
export type AutoSellRarity = 'common' | 'rare' | 'epic';

export interface GameState {
  version: number;
  bagUpgrades: number; // bag expansions bought (+BAG_STEP slots each)
  autoSell: AutoSellRarity | null; // when the bag is full, sell drops up to this rarity (null: never)
  autoSalvage: boolean; // the full-bag filter salvages instead of selling
  materials: Materials; // from salvage: iron for the blacksmith, dust for the enchanter
  keys: number; // dungeon keys from bosses and elites
  tipsSeen: string[]; // guide tips already shown (see tips.ts)
  shop: ShopState;
  fragments: number; // summon fragments from mini-games
  torches: number; // mini-game plays available
  torchTime: number; // epoch ms the next torch regen is counted from
  boosts: Partial<Record<BoostId, number>>; // boost id -> expiry epoch ms
  speed: number; // game speed multiplier (1, 2, 4)
  devGod?: boolean; // developer console: hero takes no damage
  events: CombatEvent[]; // transient, stripped from saves
  savedAt?: number; // ms timestamp of the last local save (cloud sync compares these)
  nextEventId: number;
  hero: Hero;
  floor: number; // 1..30 within the current tier
  maxFloor: number; // best floor on the current tier
  tier: number; // difficulty tier index (see tiers.ts)
  tierBest: number[]; // best floor reached on each tier
  tiersUnlocked: number;
  killsOnFloor: number;
  autoAdvance: boolean;
  run: RunStats | null; // null: at camp, no fighting
  lastRun: RunSummary | null; // shown at camp
  monster: Monster;
  inventory: Item[];
  roster: Record<string, OwnedHero>;
  pity: Pity;
  pets: Record<string, OwnedPet>;
  activePetId: string | null;
  petSwing: number;
  tree: string[]; // allocated passive node ids (root is implicit)
  highestCleared: number; // deepest floor whose boss has been beaten
  pendingRooms: RoomId[] | null; // room choice waiting for the player
  currentRoom: RoomId | null; // active room for this floor
  roomTimer: number; // seconds left before a room is auto-picked
  log: LogEntry[];
  nextLogId: number;
  heroSwing: number; // seconds until next hero attack
  monsterSwing: number;
  respawnTimer: number; // pause between fights
}
