// Game rules. Plain TypeScript, no React: functions mutate a GameState and the
// UI re-renders after each call. Keep it this way so balancing can be tested
// without a browser.

import {
  FLOORS_PER_TIER,
  TIERS,
  canEnterTier,
  checkpointsFor,
  deepest,
  depth,
  reachFloor,
  tierDef,
  unlockNextTier,
} from './tiers';
import {
  BOSS,
  DROP_CHANCE,
  FIRST_CLEAR_GEMS,
  HERO_BASE,
  LEVEL_UP_GEMS,
  START_GEMS,
  gemsPerBoss,
  bagCap,
  KILLS_PER_FLOOR,
  MAX_SKILL_RANK,
  PER_LEVEL,
  RARITIES,
  REGEN_BETWEEN_FIGHTS,
  RESPAWN_DELAY,
  SELL_VALUE,
  SKILL_SLOTS,
  mitigate,
  monsterScale,
  xpToLevel,
} from './balance';
import { STARTER_HERO, getHero, mergeEffects, scaledEffects, type HeroEffects } from './heroes';
import { generateItem, itemScore, itemStats } from './items';
import { TORCH_MAX, boostEffects } from './minigames';
import { ELITE, ELITE_IDS, eliteChance, makeElite, spawnMonster } from './monsters';
import {
  DUNGEONS,
  DUNGEON_BOSS_LUCK,
  DUNGEON_FIGHTS,
  DUNGEON_UNLOCK,
  KEY_CHANCE,
  KEY_MAX,
  dungeonLevel,
  spawnDungeonMonster,
} from './dungeons';
import {
  BOSS_EGG_CHANCE,
  DUPE_LEVELS,
  EGG_RATES,
  PETS,
  PET_ATTACK_INTERVAL,
  PET_MAX_LEVEL,
  eggCost,
  getPet,
  petAttackPct,
  petEffectsAt,
  petMaxedRefund,
  petUpgradeCost,
} from './pets';
import { weighted } from './rng';
import {
  ROOMS,
  ROOM_CHOICE_SECONDS,
  TREASURE_GOLD_BOSSES,
  TREASURE_LUCK,
  defaultRoom,
  rollRooms,
  type RoomId,
  type RoomMods,
} from './rooms';
import { CLASSES, canAllocate, classPoints, pruneTree, respecCost, treeEffects } from './tree';
import {
  BATTLE_CRY_DURATION,
  BLOOD_FRENZY_DURATION,
  CLASS_SKILL_POINTS,
  DRAIN_LIFE_HEAL,
  SECOND_WIND_THRESHOLD,
  SHIELD_WALL_DURATION,
  SKILLS,
  SKILL_ORDER,
  VOLLEY_ARROWS,
  ambushMult,
  battleCryMult,
  bloodFrenzySpeed,
  boneSpearMult,
  drainLifeMult,
  fireballMult,
  frostNovaFreeze,
  frostNovaMult,
  holyLightHeal,
  holyLightMult,
  powerStrikeMult,
  secondWindHeal,
  shieldWallCut,
  slotOpen,
  volleyMult,
} from './skills';
import type {
  AutoSellRarity,
  CombatEvent,
  GameState,
  Hero,
  Item,
  LogKind,
  Materials,
  Rarity,
  RunStats,
  SkillId,
  DungeonId,
  Stats,
} from './types';

export const SAVE_KEY = 'loot-delve-save';
const SAVE_VERSION = 6;
const LOG_LIMIT = 60;
const EVENT_LIMIT = 40;

// ---------- setup ----------

const newRun = (tier: number, floor: number): RunStats => ({
  tier,
  startFloor: floor,
  deepestFloor: floor,
  floorsCleared: 0,
  kills: 0,
  elites: 0,
  bosses: 0,
  gold: 0,
  xp: 0,
  levels: 0,
  loot: {},
  bestDrop: null,
  startedAt: Date.now(),
});

export const newGame = (): GameState => {
  const hero: Hero = {
    level: 1,
    xp: 0,
    hp: HERO_BASE.maxHp,
    gold: 0,
    gems: START_GEMS,
    skillPoints: 0,
    equipped: {},
    skills: Object.fromEntries(
      SKILL_ORDER.map((id) => [id, { rank: id === 'powerStrike' ? 1 : 0, cooldownLeft: 0 }]),
    ) as Hero['skills'],
    skillSlots: ['powerStrike', ...Array<null>(SKILL_SLOTS - 1).fill(null)],
    buff: null,
    activeHeroId: STARTER_HERO,
  };
  const state: GameState = {
    version: SAVE_VERSION,
    bagUpgrades: 0,
    autoSell: null,
    autoSalvage: false,
    materials: { iron: 0, dust: 0 },
    keys: 0,
    tipsSeen: [],
    shop: { offers: [], restockAt: 0 },
    fragments: 0,
    torches: TORCH_MAX,
    torchTime: Date.now(),
    boosts: {},
    speed: 1,
    events: [],
    nextEventId: 1,
    hero,
    floor: 1,
    maxFloor: 1,
    tier: 0,
    tierBest: [1],
    tiersUnlocked: 1,
    killsOnFloor: 0,
    autoAdvance: true,
    run: newRun(0, 1),
    lastRun: null,
    monster: spawnMonster(1, false),
    inventory: [],
    roster: { [STARTER_HERO]: { stars: 1 } },
    pity: { sinceEpic: 0, sinceLegendary: 0, totalPulls: 0 },
    pets: {},
    activePetId: null,
    petSwing: PET_ATTACK_INTERVAL,
    tree: [],
    highestCleared: 0,
    pendingRooms: null,
    currentRoom: null,
    roomTimer: 0,
    log: [],
    nextLogId: 1,
    heroSwing: 1,
    monsterSwing: 1,
    respawnTimer: 0,
  };
  log(state, 'info', 'You descend into the dungeon.');
  return state;
};

// ---------- stats ----------

/** Bonuses from the active hero at their current star level. */
export const heroEffects = (state: GameState): HeroEffects => {
  const id = state.hero.activeHeroId;
  return scaledEffects(getHero(id), state.roster[id]?.stars ?? 1);
};

/** Passive bonus from the active pet at its current level. */
export const petEffects = (state: GameState): HeroEffects => {
  const def = state.activePetId ? getPet(state.activePetId) : undefined;
  const owned = state.activePetId ? state.pets[state.activePetId] : undefined;
  return def && owned ? petEffectsAt(def, owned.level) : {};
};

/** Hero bonuses from the current room, if any. */
export const roomEffects = (state: GameState): HeroEffects =>
  (state.currentRoom && ROOMS[state.currentRoom].hero) || {};

const roomMods = (state: GameState): RoomMods =>
  (state.currentRoom && ROOMS[state.currentRoom].mods) || {};

/** Enchantment lines on equipped gear. */
export const gearEffects = (state: GameState): HeroEffects => {
  const out: HeroEffects = {};
  for (const item of Object.values(state.hero.equipped)) {
    if (item?.enchant) out[item.enchant.effect] = (out[item.enchant.effect] ?? 0) + item.enchant.value;
  }
  return out;
};

/** Everything that modifies the hero: active hero + pet + passive tree + room + mini-game boosts + enchantments. */
export const totalEffects = (state: GameState): HeroEffects =>
  mergeEffects(
    heroEffects(state),
    petEffects(state),
    treeEffects(state),
    roomEffects(state),
    boostEffects(state),
    gearEffects(state),
  );

/** Queue a floating number for the UI. */
const pushEvent = (state: GameState, target: CombatEvent['target'], amount: number, kind: CombatEvent['kind']) => {
  state.events.push({ id: state.nextEventId++, target, amount, kind });
  if (state.events.length > EVENT_LIMIT) state.events.splice(0, state.events.length - EVENT_LIMIT);
};

export const heroStats = (state: GameState): Stats => {
  const hero = state.hero;
  const fx = totalEffects(state);
  const s: Stats = { ...HERO_BASE };
  const lv = hero.level - 1;
  s.maxHp += PER_LEVEL.maxHp * lv;
  s.attack += PER_LEVEL.attack * lv;
  s.defense += PER_LEVEL.defense * lv;
  let speedBonus = 0;
  for (const item of Object.values(hero.equipped)) {
    if (!item) continue;
    for (const a of itemStats(item)) {
      if (a.stat === 'attackSpeed') speedBonus += a.value;
      else s[a.stat] += a.value;
    }
  }
  s.maxHp *= 1 + (fx.hpMult ?? 0);
  s.attack *= 1 + (fx.attackMult ?? 0);
  s.defense *= 1 + (fx.defenseMult ?? 0);
  s.critChance += fx.critChance ?? 0;
  s.critDamage += fx.critDamage ?? 0;
  s.lifeSteal += fx.lifeSteal ?? 0;
  speedBonus += fx.attackSpeed ?? 0;
  speedBonus += hero.haste?.speed ?? 0;
  s.attackSpeed *= 1 + speedBonus; // gear and hero attack speed are % bonuses
  s.attackSpeed = Math.max(0.2, s.attackSpeed);
  s.critChance = Math.min(s.critChance, 0.75);
  s.lifeSteal = Math.min(s.lifeSteal, 0.3);
  return s;
};

// ---------- log ----------

export const log = (state: GameState, kind: LogKind, text: string, rarity?: Rarity) => {
  state.log.push({ id: state.nextLogId++, kind, text, rarity });
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
};

// ---------- combat ----------

// >= so a fight count left over from longer floors (an old save or a hot reload) still reaches the boss
const isBossFight = (state: GameState) =>
  state.killsOnFloor >= (state.run?.dungeon ? DUNGEON_FIGHTS : KILLS_PER_FLOOR - 1);

/** Depth the current fight scales with: the floor's depth, or a dungeon's fixed level. */
export const fightDepth = (state: GameState) => state.run?.dungeonLevel ?? depth(state);

const nextFight = (state: GameState) => {
  const d = fightDepth(state);
  const dungeon = state.run?.dungeon;
  let m = dungeon ? spawnDungeonMonster(dungeon, isBossFight(state), d) : spawnMonster(state.floor, isBossFight(state), d);
  if (!m.isBoss && Math.random() < eliteChance(d)) {
    m = makeElite(m, ELITE_IDS[Math.floor(Math.random() * ELITE_IDS.length)]);
  }
  const mods = roomMods(state);
  m.maxHp = m.hp = Math.round(m.maxHp * (mods.monsterHp ?? 1));
  m.attack = Math.round(m.attack * (mods.monsterAttack ?? 1));
  state.monster = m;
  state.heroSwing = 0.5;
  state.monsterSwing = 1 / state.monster.attackSpeed;
  if (state.monster.isBoss) log(state, 'info', `A boss appears: ${state.monster.name}!`);
  else if (state.monster.elite) log(state, 'info', `An elite appears: ${state.monster.name}!`);
};

/** Hero deals damage and queues a floating number. Returns damage dealt. */
const heroHit = (state: GameState, mult: number, ignoreDefense: boolean, skill = false, forceCrit = false) => {
  const stats = heroStats(state);
  const buff = state.hero.buff ? state.hero.buff.attackMult : 1;
  let dmg = stats.attack * buff * mult;
  const crit = forceCrit || Math.random() < stats.critChance;
  if (crit) dmg *= 1 + stats.critDamage;
  if (!ignoreDefense) dmg = mitigate(dmg, state.monster.defense);
  dmg = Math.max(1, Math.round(dmg));
  state.monster.hp = Math.max(0, state.monster.hp - dmg);
  pushEvent(state, 'monster', dmg, crit ? 'crit' : skill ? 'skill' : 'hit');
  if (stats.lifeSteal > 0) {
    state.hero.hp = Math.min(stats.maxHp, state.hero.hp + dmg * stats.lifeSteal);
  }
  return { dmg, crit };
};

const tryCastSkill = (state: GameState): boolean => {
  const hero = state.hero;
  const stats = heroStats(state);
  const fx = totalEffects(state);
  const skillDmg = 1 + (fx.skillDamage ?? 0);
  for (const [slot, id] of hero.skillSlots.entries()) {
    if (!id || !slotOpen(hero.level, slot) || skillLocked(state, id)) continue;
    const skill = hero.skills[id];
    if (!skill || skill.rank <= 0 || skill.cooldownLeft > 0) continue;
    const def = SKILLS[id];
    switch (id) {
      case 'powerStrike': {
        const { dmg, crit } = heroHit(state, powerStrikeMult(skill.rank) * skillDmg, false, true);
        log(state, 'skill', `${def.name} hits for ${dmg}${crit ? ' (crit!)' : ''}.`);
        break;
      }
      case 'fireball': {
        const { dmg, crit } = heroHit(state, fireballMult(skill.rank) * skillDmg, true, true);
        log(state, 'skill', `${def.name} burns for ${dmg}${crit ? ' (crit!)' : ''}.`);
        break;
      }
      case 'secondWind': {
        if (hero.hp / stats.maxHp >= SECOND_WIND_THRESHOLD) continue;
        const heal = Math.round(stats.maxHp * secondWindHeal(skill.rank) * (1 + (fx.healPower ?? 0)));
        hero.hp = Math.min(stats.maxHp, hero.hp + heal);
        pushEvent(state, 'hero', heal, 'heal');
        log(state, 'heal', `${def.name} restores ${heal} HP.`);
        break;
      }
      case 'battleCry': {
        if (hero.buff) continue;
        hero.buff = { attackMult: battleCryMult(skill.rank), timeLeft: BATTLE_CRY_DURATION };
        log(state, 'skill', `${def.name}! Attack boosted.`);
        break;
      }
      case 'shieldWall': {
        if (hero.guard) continue;
        hero.guard = { cut: shieldWallCut(skill.rank), timeLeft: SHIELD_WALL_DURATION };
        log(state, 'skill', `${def.name}! Incoming blows are blunted.`);
        break;
      }
      case 'bloodFrenzy': {
        if (hero.haste) continue;
        hero.haste = { speed: bloodFrenzySpeed(skill.rank), timeLeft: BLOOD_FRENZY_DURATION };
        log(state, 'skill', `${def.name}! Your strikes quicken.`);
        break;
      }
      case 'ambush': {
        const { dmg } = heroHit(state, ambushMult(skill.rank) * skillDmg, false, true, true);
        log(state, 'skill', `${def.name} strikes for ${dmg} (crit!).`);
        break;
      }
      case 'volley': {
        let total = 0;
        for (let i = 0; i < VOLLEY_ARROWS && state.monster.hp > 0; i++) {
          total += heroHit(state, volleyMult(skill.rank) * skillDmg, false, true).dmg;
        }
        log(state, 'skill', `${def.name} lands for ${total}.`);
        break;
      }
      case 'frostNova': {
        const { dmg, crit } = heroHit(state, frostNovaMult(skill.rank) * skillDmg, true, true);
        state.monsterSwing += frostNovaFreeze(skill.rank);
        log(state, 'skill', `${def.name} hits for ${dmg}${crit ? ' (crit!)' : ''} and freezes ${state.monster.name}.`);
        break;
      }
      case 'drainLife': {
        const { dmg } = heroHit(state, drainLifeMult(skill.rank) * skillDmg, true, true);
        const heal = Math.round(dmg * DRAIN_LIFE_HEAL * (1 + (fx.healPower ?? 0)));
        hero.hp = Math.min(stats.maxHp, hero.hp + heal);
        pushEvent(state, 'hero', heal, 'heal');
        log(state, 'skill', `${def.name} drains ${dmg} and restores ${heal} HP.`);
        break;
      }
      case 'boneSpear': {
        const pet = 1 + Math.max(0, fx.petDamage ?? 0);
        const { dmg, crit } = heroHit(state, boneSpearMult(skill.rank) * pet * skillDmg, true, true);
        log(state, 'skill', `${def.name} pierces for ${dmg}${crit ? ' (crit!)' : ''}.`);
        break;
      }
      case 'holyLight': {
        const heal = Math.round(stats.maxHp * holyLightHeal(skill.rank) * (1 + (fx.healPower ?? 0)));
        hero.hp = Math.min(stats.maxHp, hero.hp + heal);
        pushEvent(state, 'hero', heal, 'heal');
        const { dmg } = heroHit(state, holyLightMult(skill.rank) * skillDmg, false, true);
        log(state, 'skill', `${def.name} restores ${heal} HP and smites for ${dmg}.`);
        break;
      }
    }
    skill.cooldownLeft = def.cooldown * (1 - Math.min(0.5, fx.cooldownReduction ?? 0));
    return true; // one skill per tick
  }
  return false;
};

const onKill = (state: GameState) => {
  const m = state.monster;
  const hero = state.hero;
  const d = fightDepth(state);
  const dungeon = state.run?.dungeon ? DUNGEONS[state.run.dungeon] : undefined;
  const s = monsterScale(d);
  const mods = roomMods(state);
  const eliteMult = (m.elite ? ELITE.reward : 1) * (dungeon?.gold?.mult ?? 1);
  const xp = Math.round(s.xp * (m.isBoss ? BOSS.xp : 1) * eliteMult * (mods.xpMult ?? 1));
  const fx = totalEffects(state);
  const gold = Math.round(
    s.gold * (m.isBoss ? BOSS.gold : 1) * eliteMult * (1 + (fx.goldFind ?? 0)) * (mods.goldMult ?? 1),
  );
  hero.xp += xp;
  hero.gold += gold;
  log(state, 'info', `${m.name} defeated. +${xp} XP, +${gold} gold.`);
  const run = state.run;
  if (run) {
    run.kills++;
    if (m.elite) run.elites++;
    if (m.isBoss) run.bosses++;
    run.gold += gold;
    run.xp += xp;
  }

  if (m.isBoss || m.elite || Math.random() < DROP_CHANCE + (fx.dropChance ?? 0) + (mods.dropBonus ?? 0)) {
    const minRarity = m.isBoss && (mods.bossEpicPlus || dungeon) ? 'epic' : 'common';
    const luck =
      (fx.luck ?? 0) + (mods.luck ?? 0) + tierDef(state).luck + (m.elite ? ELITE.luck : 0) + (m.isBoss && dungeon ? DUNGEON_BOSS_LUCK : 0);
    const item = generateItem(d, m.isBoss, luck, minRarity);
    if (run) {
      run.loot[item.rarity] = (run.loot[item.rarity] ?? 0) + 1;
      const score = itemScore(item);
      const best = run.bestDrop;
      const better =
        !best ||
        RARITIES.indexOf(item.rarity) > RARITIES.indexOf(best.rarity) ||
        (item.rarity === best.rarity && score > best.score);
      if (better) run.bestDrop = { name: item.name, rarity: item.rarity, score };
    }
    const sold = addToBag(state, item);
    const gone = (x: { item: Item; gold: number; salvaged?: string }) =>
      x.salvaged ? `salvaged ${x.item.name} for ${x.salvaged}` : `sold ${x.item.name} for ${x.gold} gold`;
    if (sold?.item === item) log(state, 'loot', `Bag full: ${gone(sold)}.`, item.rarity);
    else {
      log(state, 'loot', `Found ${item.name}!`, item.rarity);
      if (sold) log(state, 'loot', `Bag full: ${gone(sold)}.`, sold.item.rarity);
    }
  }

  while (hero.xp >= xpToLevel(hero.level)) {
    hero.xp -= xpToLevel(hero.level);
    hero.level++;
    if (run) run.levels++;
    hero.skillPoints++;
    hero.gems += LEVEL_UP_GEMS;
    hero.hp = heroStats(state).maxHp;
    log(
      state,
      'level',
      `Level up! You are now level ${hero.level}. +1 skill point, +1 passive point, +${LEVEL_UP_GEMS} gems.`,
    );
    for (const def of Object.values(SKILLS)) {
      if (def.unlockLevel === hero.level) log(state, 'level', `New skill available: ${def.name}.`);
    }
  }

  state.killsOnFloor++;
  if (dungeon) return dungeonKill(state, m.isBoss);
  // keys for the dungeons, once they are open
  if ((m.isBoss || m.elite) && state.highestCleared >= DUNGEON_UNLOCK && state.keys < KEY_MAX) {
    if (Math.random() < (m.isBoss ? KEY_CHANCE.boss : KEY_CHANCE.elite)) {
      state.keys++;
      log(state, 'loot', `${m.name} dropped a dungeon key. Use it from camp.`);
    }
  }
  if (m.isBoss) {
    state.killsOnFloor = 0;
    if (run) run.floorsCleared++;
    let gems = Math.round(gemsPerBoss(depth(state)) * (mods.gemMult ?? 1));
    if (depth(state) > state.highestCleared) {
      const opening = state.highestCleared < DUNGEON_UNLOCK && depth(state) >= DUNGEON_UNLOCK;
      state.highestCleared = depth(state);
      gems += FIRST_CLEAR_GEMS;
      if (opening) {
        state.keys = Math.max(state.keys, 1);
        log(state, 'level', 'Dungeons are open! Here is a key; bosses and elites drop more. Enter from camp.');
      }
    }
    hero.gems += gems;
    log(state, 'gem', `+${gems} gems.`);
    if (Math.random() < (mods.eggChance ?? BOSS_EGG_CHANCE)) {
      const r = hatchEgg(state);
      log(state, 'pet', `The boss dropped an egg: ${getPet(r.petId)!.name} hatched!`, r.rarity);
    }
    if (state.floor >= FLOORS_PER_TIER) {
      const opened = unlockNextTier(state);
      if (opened) log(state, 'level', `${tierDef(state).name} conquered! The ${opened} tier is open. Return to camp to enter it.`);
    } else if (state.autoAdvance) {
      state.floor++;
      reachFloor(state, state.floor);
      if (run) run.deepestFloor = Math.max(run.deepestFloor, state.floor);
      state.currentRoom = null; // the old floor's room ends here
      hero.hp = heroStats(state).maxHp;
      log(state, 'info', `You descend to floor ${state.floor}. Choose a room.`);
      state.pendingRooms = rollRooms();
      state.roomTimer = ROOM_CHOICE_SECONDS;
    }
  }
  // small regen between fights
  const stats = heroStats(state);
  hero.hp = Math.min(stats.maxHp, hero.hp + stats.maxHp * REGEN_BETWEEN_FIGHTS);
  state.respawnTimer = RESPAWN_DELAY;
};

/** Rest and dungeon rewards after a kill inside a dungeon; the boss ends the run. */
const dungeonKill = (state: GameState, boss: boolean) => {
  const run = state.run!;
  const def = DUNGEONS[run.dungeon!];
  const found = (run.found ??= { iron: 0, dust: 0, eggs: 0 });
  const hero = state.hero;
  if (def.iron) {
    const n = boss ? def.iron.boss + def.iron.kill : def.iron.kill;
    state.materials.iron += n;
    found.iron += n;
  }
  if (def.dust) {
    const n = boss ? def.dust.boss + def.dust.kill : def.dust.kill;
    state.materials.dust += n;
    found.dust += n;
  }
  const eggs = def.eggs ? (boss ? def.eggs.boss : Math.random() < def.eggs.killChance ? 1 : 0) : 0;
  for (let i = 0; i < eggs; i++) {
    const r = hatchEgg(state);
    found.eggs++;
    log(state, 'pet', `An egg in the den hatched: ${getPet(r.petId)!.name}!`, r.rarity);
  }
  if (boss) {
    if (def.gold) {
      const hoard = Math.round(monsterScale(run.dungeonLevel ?? 1).gold * def.gold.hoardKills);
      hero.gold += hoard;
      run.gold += hoard;
      log(state, 'loot', `The hoard is yours: +${hoard.toLocaleString()} gold.`);
    }
    run.floorsCleared = 1;
    log(state, 'level', `${def.name} cleared!`);
    endRun(state, null, true);
    return;
  }
  const stats = heroStats(state);
  hero.hp = Math.min(stats.maxHp, hero.hp + stats.maxHp * REGEN_BETWEEN_FIGHTS);
  state.respawnTimer = RESPAWN_DELAY;
};

/** End the current run: write its summary for the camp screen and stop fighting. */
const endRun = (state: GameState, killedBy: GameState['monster'] | null, cleared = false) => {
  const hero = state.hero;
  if (state.run) {
    state.lastRun = {
      ...state.run,
      cleared: state.run.dungeon ? cleared : undefined,
      endFloor: state.floor,
      endedAt: Date.now(),
      killedBy: killedBy && {
        name: killedBy.name,
        level: killedBy.level,
        isBoss: killedBy.isBoss,
        elite: killedBy.elite,
      },
    };
  }
  state.run = null;
  state.killsOnFloor = 0;
  state.currentRoom = null;
  state.pendingRooms = null;
  hero.hp = heroStats(state).maxHp;
  hero.buff = null;
  hero.guard = null;
  hero.haste = null;
  for (const s of Object.values(hero.skills)) s.cooldownLeft = 0;
};

const onDeath = (state: GameState) => {
  log(state, 'death', `You were slain by ${state.monster.name}. The run is over.`);
  endRun(state, state.monster);
};

/** Leave the dungeon on purpose: the run ends without a death. */
export const returnToCamp = (state: GameState) => {
  if (!state.run) return;
  log(state, 'info', 'You climb back to camp.');
  endRun(state, null);
};

/** Start a run from camp on an unlocked tier, at floor 1 or a reached checkpoint. */
export const startRun = (state: GameState, tier: number, floor: number) => {
  if (state.run || !canEnterTier(state, tier) || !checkpointsFor(state, tier).includes(floor)) return;
  state.tierBest[state.tier] = Math.max(state.tierBest[state.tier] ?? 0, state.maxFloor);
  state.tier = tier;
  state.maxFloor = Math.max(1, state.tierBest[tier] ?? 1);
  state.tierBest[tier] = state.maxFloor;
  state.floor = floor;
  state.killsOnFloor = 0;
  state.autoAdvance = true;
  state.run = newRun(tier, floor);
  state.hero.hp = heroStats(state).maxHp;
  state.respawnTimer = RESPAWN_DELAY;
  log(state, 'info', `You descend into ${TIERS[tier].name}, floor ${floor}.`);
};

export const dungeonsOpen = (state: GameState) => state.highestCleared >= DUNGEON_UNLOCK;

/** Spend a key to start a dungeon run from camp. */
export const startDungeon = (state: GameState, id: DungeonId) => {
  if (state.run || state.keys <= 0 || !dungeonsOpen(state) || !DUNGEONS[id]) return;
  state.keys--;
  state.killsOnFloor = 0;
  state.run = { ...newRun(state.tier, state.floor), dungeon: id, dungeonLevel: dungeonLevel(deepest(state)), found: { iron: 0, dust: 0, eggs: 0 } };
  state.hero.hp = heroStats(state).maxHp;
  state.respawnTimer = RESPAWN_DELAY;
  log(state, 'info', `You unlock the ${DUNGEONS[id].name}.`);
};

export const tick = (state: GameState, dt: number) => {
  const hero = state.hero;
  if (!state.run) return; // at camp: nothing fights until the next run starts

  for (const s of Object.values(hero.skills)) s.cooldownLeft = Math.max(0, s.cooldownLeft - dt);
  if (hero.buff) {
    hero.buff.timeLeft -= dt;
    if (hero.buff.timeLeft <= 0) hero.buff = null;
  }
  if (hero.guard) {
    hero.guard.timeLeft -= dt;
    if (hero.guard.timeLeft <= 0) hero.guard = null;
  }
  if (hero.haste) {
    hero.haste.timeLeft -= dt;
    if (hero.haste.timeLeft <= 0) hero.haste = null;
  }

  // fighting pauses while a room choice is waiting
  if (state.pendingRooms) {
    state.roomTimer -= dt;
    if (state.roomTimer <= 0) chooseRoom(state, defaultRoom(state.pendingRooms), true);
    return;
  }

  if (state.respawnTimer > 0) {
    state.respawnTimer -= dt;
    if (state.respawnTimer <= 0) nextFight(state);
    return;
  }

  tryCastSkill(state);
  if (state.monster.hp <= 0) return onKill(state);

  const stats = heroStats(state);
  state.heroSwing -= dt;
  if (state.heroSwing <= 0) {
    state.heroSwing += 1 / stats.attackSpeed;
    const basic = Math.max(0.1, 1 + (totalEffects(state).basicDamage ?? 0));
    const { dmg, crit } = heroHit(state, basic, false);
    log(state, crit ? 'crit' : 'hit', crit ? `Critical hit for ${dmg}!` : `You hit for ${dmg}.`);
    if (state.monster.hp <= 0) return onKill(state);
  }

  const pet = state.activePetId ? getPet(state.activePetId) : undefined;
  if (pet && state.pets[pet.id]) {
    state.petSwing -= dt;
    if (state.petSwing <= 0) {
      state.petSwing += PET_ATTACK_INTERVAL;
      const petMult = Math.max(0, 1 + (totalEffects(state).petDamage ?? 0));
      const raw = stats.attack * petAttackPct(pet, state.pets[pet.id].level) * petMult;
      const dmg = Math.max(1, Math.round(mitigate(raw, state.monster.defense)));
      state.monster.hp = Math.max(0, state.monster.hp - dmg);
      pushEvent(state, 'monster', dmg, 'pet');
      log(state, 'pet', `${pet.name} strikes for ${dmg}.`);
      if (state.monster.hp <= 0) return onKill(state);
    }
  }

  state.monsterSwing -= dt;
  if (state.monsterSwing <= 0) {
    state.monsterSwing += 1 / state.monster.attackSpeed;
    const guard = hero.guard ? 1 - hero.guard.cut : 1;
    const dmg = state.devGod ? 0 : Math.max(1, Math.round(mitigate(state.monster.attack, stats.defense) * guard));
    hero.hp = Math.max(0, hero.hp - dmg);
    pushEvent(state, 'hero', dmg, 'hurt');
    if (state.monster.elite === 'vampiric') {
      state.monster.hp = Math.min(state.monster.maxHp, state.monster.hp + Math.round(dmg * ELITE.vampiric));
    }
    if (hero.hp <= 0) onDeath(state);
  }
};

// ---------- player actions ----------

export const sellValue = (rarity: Rarity, ilvl: number) =>
  Math.round(SELL_VALUE[rarity] * (1 + ilvl * 0.5));

/** Does the player's full-bag filter allow selling this item? Never Legendary or Mythic. */
const autoSellable = (state: GameState, item: Item) =>
  state.autoSell !== null && RARITIES.indexOf(item.rarity) <= RARITIES.indexOf(state.autoSell);

/**
 * Put an item in the bag. Nothing is ever lost: when the bag is full, the player's
 * sell filter (if set) sells the new item, or makes room by selling the weakest
 * filtered item already in the bag; otherwise the bag goes over its cap.
 * Returns what was sold to make room, if anything.
 */
export const addToBag = (state: GameState, item: Item): { item: Item; gold: number; salvaged?: string } | null => {
  if (state.inventory.length < bagCap(state)) {
    state.inventory.unshift(item);
    return null;
  }
  let victim: Item | null = autoSellable(state, item) ? item : null;
  if (!victim) {
    for (const it of state.inventory) {
      if (!autoSellable(state, it)) continue;
      const worse =
        !victim ||
        RARITIES.indexOf(it.rarity) < RARITIES.indexOf(victim.rarity) ||
        (it.rarity === victim.rarity && it.itemLevel <= victim.itemLevel);
      if (worse) victim = it;
    }
  }
  if (victim !== item) state.inventory.unshift(item); // kept, even past the cap
  if (!victim) return null;
  if (victim !== item) state.inventory = state.inventory.filter((it) => it !== victim);
  if (state.autoSalvage) {
    const got = SALVAGE_YIELD[victim.rarity];
    state.materials[got.kind] += got.amount;
    return { item: victim, gold: 0, salvaged: `${got.amount} ${got.kind}` };
  }
  const gold = sellValue(victim.rarity, victim.itemLevel);
  state.hero.gold += gold;
  return { item: victim, gold };
};

export const setAutoSell = (state: GameState, rarity: AutoSellRarity | null) => {
  state.autoSell = rarity;
};

export const setAutoSalvage = (state: GameState, on: boolean) => {
  state.autoSalvage = on;
};

// ---------- salvage ----------

/** What breaking down an item yields: iron from Common and Rare, arcane dust from Epic and up. */
export const SALVAGE_YIELD: Record<Rarity, { kind: keyof Materials; amount: number }> = {
  common: { kind: 'iron', amount: 1 },
  rare: { kind: 'iron', amount: 3 },
  epic: { kind: 'dust', amount: 2 },
  legendary: { kind: 'dust', amount: 6 },
  mythic: { kind: 'dust', amount: 20 },
};

/** Break a bag item into materials. */
export const salvage = (state: GameState, itemId: string) => {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx < 0) return;
  const item = state.inventory[idx];
  const got = SALVAGE_YIELD[item.rarity];
  state.materials[got.kind] += got.amount;
  state.inventory.splice(idx, 1);
  log(state, 'loot', `Salvaged ${item.name}: +${got.amount} ${got.kind}.`, item.rarity);
};

/** Salvage every bag item at or below the given rarity. Returns what it yielded. */
export const salvageUpTo = (state: GameState, maxRarity: Rarity): Materials => {
  const limit = RARITIES.indexOf(maxRarity);
  const got: Materials = { iron: 0, dust: 0 };
  state.inventory = state.inventory.filter((item) => {
    if (RARITIES.indexOf(item.rarity) > limit) return true;
    const y = SALVAGE_YIELD[item.rarity];
    got[y.kind] += y.amount;
    return false;
  });
  state.materials.iron += got.iron;
  state.materials.dust += got.dust;
  return got;
};

export const equip = (state: GameState, itemId: string) => {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx < 0) return;
  const item = state.inventory[idx];
  const prev = state.hero.equipped[item.slot];
  const oldMax = heroStats(state).maxHp;
  state.hero.equipped[item.slot] = item;
  state.inventory.splice(idx, 1);
  if (prev) state.inventory.unshift(prev);
  // keep the same HP percentage when max HP changes
  const newMax = heroStats(state).maxHp;
  state.hero.hp = Math.min(newMax, (state.hero.hp / oldMax) * newMax);
};

export const sell = (state: GameState, itemId: string) => {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx < 0) return;
  const item = state.inventory[idx];
  state.hero.gold += sellValue(item.rarity, item.itemLevel);
  state.inventory.splice(idx, 1);
};

/** Sell every bag item at or below the given rarity. Returns gold earned. */
export const sellUpTo = (state: GameState, maxRarity: Rarity) => {
  const limit = RARITIES.indexOf(maxRarity);
  let gold = 0;
  state.inventory = state.inventory.filter((item) => {
    if (RARITIES.indexOf(item.rarity) > limit) return true;
    gold += sellValue(item.rarity, item.itemLevel);
    return false;
  });
  state.hero.gold += gold;
  return gold;
};

/** Why a skill can't be learned or used yet, or null when it can. */
export const skillLocked = (state: GameState, id: SkillId): string | null => {
  const def = SKILLS[id];
  if (state.hero.level < def.unlockLevel) return `Unlocks at level ${def.unlockLevel}`;
  if (def.cls && (classPoints(state)[def.cls] ?? 0) < CLASS_SKILL_POINTS) {
    const name = CLASSES.find((c) => c.id === def.cls)?.name ?? def.cls;
    return `Needs ${CLASS_SKILL_POINTS} ${name} points in the passive tree`;
  }
  return null;
};

export const canRankUp = (state: GameState, id: SkillId) =>
  state.hero.skillPoints > 0 && !skillLocked(state, id) && (state.hero.skills[id]?.rank ?? 0) < MAX_SKILL_RANK;

/** First open, empty slot, or -1. */
const emptySlot = (hero: Hero) => hero.skillSlots.findIndex((s, i) => s === null && slotOpen(hero.level, i));

export const rankUpSkill = (state: GameState, id: SkillId) => {
  const hero = state.hero;
  if (!canRankUp(state, id)) return;
  const wasNew = hero.skills[id].rank === 0;
  hero.skills[id].rank++;
  hero.skillPoints--;
  // drop newly learned skills into an empty slot automatically
  if (wasNew && !hero.skillSlots.includes(id)) {
    const empty = emptySlot(hero);
    if (empty >= 0) hero.skillSlots[empty] = id;
  }
};

export const toggleSkillSlot = (state: GameState, id: SkillId) => {
  const slots = state.hero.skillSlots;
  const at = slots.indexOf(id);
  if (at >= 0) {
    slots[at] = null;
    return;
  }
  if (state.hero.skills[id].rank <= 0) return;
  const empty = emptySlot(state.hero);
  if (empty >= 0) slots[empty] = id;
};

/** Deepest floor the player may step to now: within a run, only floors this run has reached. */
export const floorLimit = (state: GameState) => (state.run ? state.run.deepestFloor : state.maxFloor);

export const setFloor = (state: GameState, floor: number) => {
  if (!state.run || state.run.dungeon) return;
  const f = Math.max(1, Math.min(floorLimit(state), floor));
  if (f === state.floor) return;
  state.floor = f;
  state.killsOnFloor = 0;
  keepHpRatio(state, () => {
    state.currentRoom = null; // rooms only last for the floor they were chosen on
    state.pendingRooms = null;
  });
  state.respawnTimer = RESPAWN_DELAY;
  log(state, 'info', `Moved to floor ${f}.`);
};

export const setAutoAdvance = (state: GameState, on: boolean) => {
  state.autoAdvance = on;
};

/** Run a change that may alter max HP, keeping the hero's HP percentage. */
const keepHpRatio = (state: GameState, change: () => void) => {
  const oldMax = heroStats(state).maxHp;
  change();
  const newMax = heroStats(state).maxHp;
  state.hero.hp = Math.min(newMax, (state.hero.hp / oldMax) * newMax);
};

// ---------- rooms ----------

export const chooseRoom = (state: GameState, id: RoomId, auto = false) => {
  if (!state.pendingRooms?.includes(id)) return;
  const room = ROOMS[id];
  state.pendingRooms = null;
  keepHpRatio(state, () => (state.currentRoom = id));
  log(state, 'info', `${auto ? 'Auto-picked' : 'Entered'}: ${room.name}.`);
  if (id === 'treasure') {
    const gold = Math.round(monsterScale(depth(state)).gold * BOSS.gold * TREASURE_GOLD_BOSSES);
    state.hero.gold += gold;
    const item = generateItem(depth(state), false, (totalEffects(state).luck ?? 0) + TREASURE_LUCK + tierDef(state).luck, 'rare');
    addToBag(state, item);
    log(state, 'loot', `The chest holds ${item.name} and ${gold} gold!`, item.rarity);
  }
  state.respawnTimer = RESPAWN_DELAY;
};

// ---------- pets ----------

export interface HatchResult {
  petId: string;
  rarity: Rarity;
  isNew: boolean;
  level: number;
  refund: number;
}

/** Roll a pet from an egg (no cost; see buyEgg). First pet hatched becomes active. */
export const hatchEgg = (state: GameState): HatchResult => {
  const rarity = weighted(EGG_RATES);
  const pool = PETS.filter((p) => p.rarity === rarity);
  const def = pool[Math.floor(Math.random() * pool.length)];
  const owned = state.pets[def.id];
  let result: HatchResult;
  if (!owned) {
    state.pets[def.id] = { level: 1 };
    result = { petId: def.id, rarity, isNew: true, level: 1, refund: 0 };
  } else if (owned.level < PET_MAX_LEVEL) {
    keepHpRatio(state, () => (owned.level = Math.min(PET_MAX_LEVEL, owned.level + DUPE_LEVELS)));
    result = { petId: def.id, rarity, isNew: false, level: owned.level, refund: 0 };
  } else {
    const refund = petMaxedRefund(rarity, petGold(state));
    state.hero.gold += refund;
    result = { petId: def.id, rarity, isNew: false, level: owned.level, refund };
  }
  if (!state.activePetId) setActivePet(state, def.id);
  return result;
};

/** The yardstick pet prices scale with: a regular kill's gold on the deepest floor. */
export const petGold = (state: GameState) => monsterScale(deepest(state)).gold;
export const currentEggCost = (state: GameState) => eggCost(petGold(state));
export const currentPetCost = (state: GameState, petId: string) => {
  const def = getPet(petId);
  return def ? petUpgradeCost(def, state.pets[petId]?.level ?? 1, petGold(state)) : Infinity;
};

export const buyEgg = (state: GameState): HatchResult | null => {
  const cost = currentEggCost(state);
  if (state.hero.gold < cost) return null;
  state.hero.gold -= cost;
  return hatchEgg(state);
};

export const setActivePet = (state: GameState, petId: string | null) => {
  if (petId && !state.pets[petId]) return;
  keepHpRatio(state, () => (state.activePetId = petId));
  state.petSwing = PET_ATTACK_INTERVAL;
};

export const upgradePet = (state: GameState, petId: string) => {
  const def = getPet(petId);
  const owned = state.pets[petId];
  if (!def || !owned || owned.level >= PET_MAX_LEVEL) return;
  const cost = petUpgradeCost(def, owned.level, petGold(state));
  if (state.hero.gold < cost) return;
  state.hero.gold -= cost;
  keepHpRatio(state, () => owned.level++);
};

// ---------- passive tree ----------

export const allocateNode = (state: GameState, id: string) => {
  if (!canAllocate(state, id)) return;
  keepHpRatio(state, () => state.tree.push(id));
};

export const respecTree = (state: GameState) => {
  const cost = respecCost(state);
  if (state.tree.length === 0 || state.hero.gold < cost) return;
  state.hero.gold -= cost;
  keepHpRatio(state, () => (state.tree = []));
  log(state, 'info', `Passive tree reset for ${cost} gold.`);
};

// ---------- save / load ----------

/** True when the numbers a save can't recover from are all real numbers. */
const saneNumbers = (s: GameState) =>
  [s.hero.gold, s.hero.gems, s.hero.xp, s.hero.hp, s.hero.level, s.floor, s.monster.hp].every(Number.isFinite);

export const saveGame = (state: GameState) => {
  // never overwrite a good save with a broken one (a NaN serialises as null)
  if (!saneNumbers(state)) return;
  try {
    // combat events are transient: never persist them
    state.savedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, events: [] }));
  } catch {
    // storage unavailable (private mode etc.): play on without saving
  }
};

/**
 * Fill in anything an older save is missing. Field-by-field defaults (not
 * version gates) so a save can never be rejected just because the code and
 * the version number are briefly out of step.
 */
const normalizeSave = (s: GameState) => {
  s.hero.activeHeroId ??= STARTER_HERO;
  s.roster ??= { [STARTER_HERO]: { stars: 1 } };
  s.pity ??= { sinceEpic: 0, sinceLegendary: 0, totalPulls: 0 };
  s.hero.gems ??= START_GEMS;
  s.pets ??= {};
  s.activePetId ??= null;
  s.petSwing ??= PET_ATTACK_INTERVAL;
  s.tree ??= [];
  s.highestCleared ??= Math.max(0, s.maxFloor - 1);
  s.tier ??= 0;
  s.tiersUnlocked ??= 1;
  s.floor = Math.min(s.floor, FLOORS_PER_TIER);
  s.maxFloor = Math.min(s.maxFloor, FLOORS_PER_TIER);
  s.tierBest ??= [];
  // tiers were once 100 floors long: pull old bests (and the depth record) back inside the tier
  s.tierBest = s.tierBest.map((b) => Math.min(b ?? 0, FLOORS_PER_TIER));
  s.tierBest[s.tier] = Math.max(s.tierBest[s.tier] ?? 0, s.maxFloor);
  s.highestCleared = Math.min(s.highestCleared, deepest(s) - 1);
  // floors were once 10 fights: a fight count past the boss would never reach it
  if (!(s.killsOnFloor >= 0 && s.killsOnFloor < (s.run?.dungeon ? DUNGEON_FIGHTS + 1 : KILLS_PER_FLOOR))) s.killsOnFloor = 0;
  // saves from before runs existed: carry on as a run from where the hero stands
  if (s.run === undefined) s.run = newRun(s.tier, s.floor);
  if (s.run) s.run.deepestFloor = Math.max(s.run.deepestFloor, s.floor);
  s.lastRun ??= null;
  // skills added later (class skills) and the 4th slot: pad, never reject
  for (const id of SKILL_ORDER) s.hero.skills[id] ??= { rank: 0, cooldownLeft: 0 };
  s.hero.skillSlots = s.hero.skillSlots.slice(0, SKILL_SLOTS);
  while (s.hero.skillSlots.length < SKILL_SLOTS) s.hero.skillSlots.push(null);
  s.hero.guard ??= null;
  s.hero.haste ??= null;
  s.pendingRooms ??= null;
  s.currentRoom ??= null;
  s.roomTimer ??= 0;
  s.fragments ??= 0;
  s.bagUpgrades ??= 0;
  if (!['common', 'rare', 'epic'].includes(s.autoSell as string)) s.autoSell = null; // never Legendary+
  s.autoSalvage ??= false;
  s.materials ??= { iron: 0, dust: 0 };
  // saves from before the guide: a seasoned delver skips the intro but still hears the later tips
  if (!Array.isArray(s.tipsSeen)) s.tipsSeen = s.hero.level > 3 ? ['intro'] : [];
  s.keys = Math.max(0, Math.min(KEY_MAX, Number.isFinite(s.keys) ? s.keys : 0));
  s.shop ??= { offers: [], restockAt: 0 };
  s.torches ??= TORCH_MAX;
  s.torchTime ??= Date.now();
  s.boosts ??= {};
  s.speed ??= 1;
  s.events = [];
  s.nextEventId ??= 1;
  // repair numbers a past bug turned into null/NaN rather than refusing the save
  const fix = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  s.hero.gold = fix(s.hero.gold, 0);
  s.hero.gems = fix(s.hero.gems, START_GEMS);
  s.hero.xp = fix(s.hero.xp, 0);
  s.hero.level = fix(s.hero.level, 1);
  s.floor = fix(s.floor, 1);
  s.maxFloor = fix(s.maxFloor, s.floor);
  if (!Number.isFinite(s.monster?.hp) || !Number.isFinite(s.monster?.maxHp)) s.monster = spawnMonster(s.floor, false, depth(s));
  if (!Number.isFinite(s.hero.hp)) s.hero.hp = heroStats(s).maxHp;
  pruneTree(s); // nodes removed by a tree redesign refund their points
  s.version = Math.max(s.version ?? 1, SAVE_VERSION);
};

export const loadGame = (): GameState => {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GameState;
      if (Array.isArray(parsed?.hero?.skillSlots)) {
        normalizeSave(parsed);
        return parsed;
      }
      backupUnreadableSave(raw);
    }
  } catch {
    // corrupt or unavailable save: keep a copy (if we can read it) and start fresh
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) backupUnreadableSave(raw);
    } catch {
      // storage unavailable
    }
  }
  return newGame();
};

/** Never let autosave silently overwrite a save we couldn't load. */
const backupUnreadableSave = (raw: string) => {
  try {
    localStorage.setItem(`${SAVE_KEY}-backup-${Date.now()}`, raw);
  } catch {
    // storage full or unavailable
  }
};

/** Parse and normalize a save from JSON (e.g. a cloud copy); null if it isn't a save. */
export const parseSave = (raw: string): GameState | null => {
  try {
    const parsed = JSON.parse(raw) as GameState;
    if (!Array.isArray(parsed?.hero?.skillSlots)) return null;
    normalizeSave(parsed);
    return parsed;
  } catch {
    return null;
  }
};

/** Keep a copy of a save under a backup key, e.g. the side that lost a cloud conflict. */
export const backupSave = (raw: string, label = 'backup') => {
  try {
    localStorage.setItem(`${SAVE_KEY}-${label}-${Date.now()}`, raw);
  } catch {
    // storage full or unavailable
  }
};

export const resetGame = (): GameState => {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
  return newGame();
};
