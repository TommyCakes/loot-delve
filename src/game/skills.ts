import type { SkillId } from './types';

export interface SkillDef {
  id: SkillId;
  name: string;
  unlockLevel: number;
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

const pct = (n: number) => `${Math.round(n * 100)}%`;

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
};

export const SKILL_ORDER: SkillId[] = ['powerStrike', 'secondWind', 'fireball', 'battleCry'];
