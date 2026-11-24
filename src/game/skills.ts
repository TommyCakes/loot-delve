import type { ClassId } from './tree';
import type { SkillId } from './types';

export interface SkillDef {
  id: SkillId;
  name: string;
  unlockLevel: number;
  /** class skills also need this many passive points in their class */
  cls?: ClassId;
  cooldown: number; // seconds
  describe: (rank: number) => string;
  sprite?: string; // e.g. 'sprites/skills/fireball.png'
}

export const powerStrikeMult = (rank: number) => 2 + 0.25 * (rank - 1);
export const secondWindHeal = (rank: number) => 0.2 + 0.04 * (rank - 1);
export const SECOND_WIND_THRESHOLD = 0.5;
export const fireballMult = (rank: number) => 1.5 + 0.3 * (rank - 1);
export const battleCryMult = (rank: number) => 1.3 + 0.08 * (rank - 1);
export const BATTLE_CRY_DURATION = 5;

// ---------- class skills: one per passive-tree class ----------

export const CLASS_SKILL_LEVEL = 10;
export const CLASS_SKILL_POINTS = 3;

export const shieldWallCut = (rank: number) => 0.4 + 0.03 * (rank - 1); // damage taken cut
export const SHIELD_WALL_DURATION = 4;
export const bloodFrenzySpeed = (rank: number) => 0.4 + 0.04 * (rank - 1); // attack speed bonus
export const BLOOD_FRENZY_DURATION = 5;
export const ambushMult = (rank: number) => 1.5 + 0.15 * (rank - 1); // always crits
export const volleyMult = (rank: number) => 0.3 + 0.04 * (rank - 1); // per arrow
export const VOLLEY_ARROWS = 5;
export const frostNovaMult = (rank: number) => 1.2 + 0.15 * (rank - 1);
export const frostNovaFreeze = (rank: number) => 2 + 0.1 * (rank - 1); // seconds the monster's next blow waits
export const drainLifeMult = (rank: number) => 1.4 + 0.15 * (rank - 1);
export const DRAIN_LIFE_HEAL = 0.5; // of damage dealt
export const boneSpearMult = (rank: number) => 1.2 + 0.12 * (rank - 1); // also scaled by pet damage bonuses
export const holyLightHeal = (rank: number) => 0.15 + 0.02 * (rank - 1);
export const holyLightMult = (rank: number) => 1 + 0.1 * (rank - 1);

const pct = (n: number) => `${Math.round(n * 100)}%`;

const cls = (id: SkillId, name: string, c: ClassId, cooldown: number, describe: (r: number) => string): SkillDef => ({
  id,
  name,
  unlockLevel: CLASS_SKILL_LEVEL,
  cls: c,
  cooldown,
  describe,
});

export const SKILLS: Record<SkillId, SkillDef> = {
  powerStrike: {
    id: 'powerStrike',
    name: 'Power Strike',
    unlockLevel: 1,
    cooldown: 4,
    describe: (r) => `Hit for ${pct(powerStrikeMult(r))} attack damage.`,
  },
  secondWind: {
    id: 'secondWind',
    name: 'Second Wind',
    unlockLevel: 3,
    cooldown: 12,
    describe: (r) =>
      `Below ${pct(SECOND_WIND_THRESHOLD)} HP, heal ${pct(secondWindHeal(r))} of max HP.`,
  },
  fireball: {
    id: 'fireball',
    name: 'Fireball',
    unlockLevel: 5,
    cooldown: 6,
    describe: (r) => `Deal ${pct(fireballMult(r))} attack damage, ignoring defense.`,
  },
  battleCry: {
    id: 'battleCry',
    name: 'Battle Cry',
    unlockLevel: 8,
    cooldown: 15,
    describe: (r) =>
      `Boost attack to ${pct(battleCryMult(r))} for ${BATTLE_CRY_DURATION}s.`,
  },
  shieldWall: cls('shieldWall', 'Shield Wall', 'warrior', 14, (r) =>
    `Take ${pct(shieldWallCut(r))} less damage for ${SHIELD_WALL_DURATION}s.`),
  bloodFrenzy: cls('bloodFrenzy', 'Blood Frenzy', 'berserker', 15, (r) =>
    `Attack ${pct(bloodFrenzySpeed(r))} faster for ${BLOOD_FRENZY_DURATION}s.`),
  ambush: cls('ambush', 'Ambush', 'thief', 7, (r) => `A certain critical strike for ${pct(ambushMult(r))} attack damage.`),
  volley: cls('volley', 'Volley', 'ranger', 9, (r) =>
    `Loose ${VOLLEY_ARROWS} arrows for ${pct(volleyMult(r))} attack damage each; each can crit.`),
  frostNova: cls('frostNova', 'Frost Nova', 'mage', 10, (r) =>
    `Deal ${pct(frostNovaMult(r))} attack damage, ignoring defense, and freeze the monster for ${frostNovaFreeze(r).toFixed(1)}s.`),
  drainLife: cls('drainLife', 'Drain Life', 'warlock', 8, (r) =>
    `Deal ${pct(drainLifeMult(r))} attack damage, ignoring defense, and heal for ${pct(DRAIN_LIFE_HEAL)} of it.`),
  boneSpear: cls('boneSpear', 'Bone Spear', 'necromancer', 7, (r) =>
    `Deal ${pct(boneSpearMult(r))} attack damage, ignoring defense; pet damage bonuses add to it.`),
  holyLight: cls('holyLight', 'Holy Light', 'paladin', 10, (r) =>
    `Heal ${pct(holyLightHeal(r))} of max HP and smite for ${pct(holyLightMult(r))} attack damage.`),
};

export const BASE_SKILLS: SkillId[] = ['powerStrike', 'secondWind', 'fireball', 'battleCry'];
export const CLASS_SKILLS: SkillId[] = [
  'shieldWall',
  'bloodFrenzy',
  'ambush',
  'volley',
  'frostNova',
  'drainLife',
  'boneSpear',
  'holyLight',
];
export const SKILL_ORDER: SkillId[] = [...BASE_SKILLS, ...CLASS_SKILLS];

// ---------- skill slots ----------

/** Level each slot opens at: three from the start, a fourth at level 20. */
export const SLOT_LEVELS = [1, 1, 1, 20];
export const slotOpen = (level: number, index: number) => level >= (SLOT_LEVELS[index] ?? Infinity);
