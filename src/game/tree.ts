// Passive tree: a wheel of 8 classes around a shared centre. Each class branch
// has small nodes, a forked loop, a notable and a keystone at the tip.
// Hybrid nodes join neighbouring classes so builds can cross between them.

import type { HeroEffects } from './heroes';
import { mergeEffects } from './heroes';
import type { GameState } from './types';

export type NodeKind = 'root' | 'small' | 'notable' | 'keystone';
export type ClassId =
  | 'warrior'
  | 'berserker'
  | 'thief'
  | 'ranger'
  | 'mage'
  | 'warlock'
  | 'necromancer'
  | 'paladin';
export type NodeClass = 'root' | 'hybrid' | ClassId;

export interface TreeNode {
  id: string;
  name: string;
  kind: NodeKind;
  cls: NodeClass;
  effects: HeroEffects;
  x: number;
  y: number;
}

export const ROOT = 'root';
export const RESPEC_COST_PER_LEVEL = 100; // gold
export const OUTER_RADIUS = 400; // keystone ring

// Branch shape, in polar coords relative to the branch angle.
// key, radius, angle offset (deg), kind, links (keys in the same branch; 'root' allowed)
const SHAPE: [string, number, number, NodeKind, string[]][] = [
  ['s1', 80, 0, 'small', ['root']],
  ['s2', 140, 0, 'small', ['s1']],
  ['a1', 195, -10, 'small', ['s2']],
  ['b1', 195, 10, 'small', ['s2']],
  ['n1', 215, 0, 'notable', ['s2']],
  ['a2', 265, -11, 'small', ['a1']],
  ['b2', 265, 11, 'small', ['b1']],
  ['s3', 285, 0, 'small', ['n1']],
  ['s4', 340, 0, 'small', ['s3', 'a2', 'b2']],
  ['k', OUTER_RADIUS, 0, 'keystone', ['s4']],
];

type Node = { name: string; effects: HeroEffects };
type BranchFx = Record<'s1' | 's2' | 'a1' | 'b1' | 'n1' | 'a2' | 'b2' | 's3' | 's4' | 'k', Node>;

export interface ClassDef {
  id: ClassId;
  name: string;
  blurb: string;
  angle: number;
  fx: BranchFx;
}

// Clockwise from the top. Neighbours share a hybrid node.
export const CLASSES: ClassDef[] = [
  {
    id: 'warrior',
    name: 'Warrior',
    blurb: 'HP, defence and steady attack.',
    angle: -90,
    fx: {
      s1: { name: 'Toughness', effects: { hpMult: 0.06 } },
      s2: { name: 'Might', effects: { attackMult: 0.04 } },
      a1: { name: 'Guard', effects: { defenseMult: 0.05 } },
      b1: { name: 'Might', effects: { attackMult: 0.04 } },
      n1: { name: 'Iron Body', effects: { hpMult: 0.15, defenseMult: 0.1 } },
      a2: { name: 'Toughness', effects: { hpMult: 0.06 } },
      b2: { name: 'Guard', effects: { defenseMult: 0.05 } },
      s3: { name: 'Guard', effects: { defenseMult: 0.05 } },
      s4: { name: 'Might', effects: { attackMult: 0.05 } },
      k: { name: 'Juggernaut', effects: { hpMult: 0.4, defenseMult: 0.25, attackSpeed: -0.1 } },
    },
  },
  {
    id: 'berserker',
    name: 'Berserker',
    blurb: 'Raw attack, speed and life steal; gives up defence.',
    angle: -45,
    fx: {
      s1: { name: 'Fury', effects: { attackMult: 0.05 } },
      s2: { name: 'Frenzy', effects: { attackSpeed: 0.03 } },
      a1: { name: 'Bloodlust', effects: { lifeSteal: 0.01 } },
      b1: { name: 'Fury', effects: { attackMult: 0.05 } },
      n1: { name: 'Bloodrage', effects: { attackMult: 0.12, lifeSteal: 0.02 } },
      a2: { name: 'Frenzy', effects: { attackSpeed: 0.03 } },
      b2: { name: 'Savagery', effects: { critDamage: 0.1 } },
      s3: { name: 'Fury', effects: { attackMult: 0.05 } },
      s4: { name: 'Bloodlust', effects: { lifeSteal: 0.01 } },
      k: { name: 'Rampage', effects: { attackMult: 0.5, attackSpeed: 0.1, defenseMult: -0.25 } },
    },
  },
  {
    id: 'thief',
    name: 'Thief',
    blurb: 'Gold, loot luck and quick crits.',
    angle: 0,
    fx: {
      s1: { name: 'Pickpocket', effects: { goldFind: 0.08 } },
      s2: { name: 'Backstab', effects: { critChance: 0.02 } },
      a1: { name: 'Light Fingers', effects: { dropChance: 0.02 } },
      b1: { name: 'Nimble', effects: { attackSpeed: 0.03 } },
      n1: { name: 'Shadowstep', effects: { critChance: 0.04, attackSpeed: 0.06 } },
      a2: { name: 'Pickpocket', effects: { goldFind: 0.08 } },
      b2: { name: 'Backstab', effects: { critChance: 0.02 } },
      s3: { name: 'Fence', effects: { luck: 0.1 } },
      s4: { name: 'Cutpurse', effects: { critDamage: 0.12 } },
      k: { name: 'Master Thief', effects: { goldFind: 0.5, luck: 0.4, dropChance: 0.05, hpMult: -0.1 } },
    },
  },
  {
    id: 'ranger',
    name: 'Ranger',
    blurb: 'Attack speed and big critical hits.',
    angle: 45,
    fx: {
      s1: { name: 'Quickness', effects: { attackSpeed: 0.04 } },
      s2: { name: 'Precision', effects: { critChance: 0.02 } },
      a1: { name: 'Cruelty', effects: { critDamage: 0.1 } },
      b1: { name: 'Precision', effects: { critChance: 0.02 } },
      n1: { name: 'Eagle Eye', effects: { critChance: 0.04, critDamage: 0.2 } },
      a2: { name: 'Quickness', effects: { attackSpeed: 0.04 } },
      b2: { name: 'Cruelty', effects: { critDamage: 0.1 } },
      s3: { name: 'Quickness', effects: { attackSpeed: 0.04 } },
      s4: { name: 'Cruelty', effects: { critDamage: 0.12 } },
      k: { name: 'Deadeye', effects: { critChance: 0.08, critDamage: 0.5, hpMult: -0.15 } },
    },
  },
  {
    id: 'mage',
    name: 'Mage',
    blurb: 'Skill damage and shorter cooldowns.',
    angle: 90,
    fx: {
      s1: { name: 'Spark', effects: { skillDamage: 0.08 } },
      s2: { name: 'Focus', effects: { cooldownReduction: 0.03 } },
      a1: { name: 'Spark', effects: { skillDamage: 0.08 } },
      b1: { name: 'Focus', effects: { cooldownReduction: 0.03 } },
      n1: { name: 'Arcane Flow', effects: { cooldownReduction: 0.08, skillDamage: 0.1 } },
      a2: { name: 'Spark', effects: { skillDamage: 0.08 } },
      b2: { name: 'Mending', effects: { healPower: 0.1 } },
      s3: { name: 'Spark', effects: { skillDamage: 0.08 } },
      s4: { name: 'Focus', effects: { cooldownReduction: 0.03 } },
      k: { name: 'Archmage', effects: { skillDamage: 0.6, cooldownReduction: 0.1, basicDamage: -0.3 } },
    },
  },
  {
    id: 'warlock',
    name: 'Warlock',
    blurb: 'Dark skills that drain life; pays in HP.',
    angle: 135,
    fx: {
      s1: { name: 'Hex', effects: { skillDamage: 0.06 } },
      s2: { name: 'Siphon', effects: { lifeSteal: 0.01 } },
      a1: { name: 'Hex', effects: { skillDamage: 0.06 } },
      b1: { name: 'Dark Pact', effects: { hpMult: 0.04 } },
      n1: { name: 'Soul Siphon', effects: { lifeSteal: 0.02, skillDamage: 0.1 } },
      a2: { name: 'Malice', effects: { critDamage: 0.1 } },
      b2: { name: 'Siphon', effects: { lifeSteal: 0.01 } },
      s3: { name: 'Hex', effects: { skillDamage: 0.06 } },
      s4: { name: 'Doom', effects: { cooldownReduction: 0.03 } },
      k: { name: 'Blood Pact', effects: { skillDamage: 0.5, lifeSteal: 0.04, hpMult: -0.2 } },
    },
  },
  {
    id: 'necromancer',
    name: 'Necromancer',
    blurb: 'Empowers your pet as an undead minion.',
    angle: 180,
    fx: {
      s1: { name: 'Bone Call', effects: { petDamage: 0.15 } },
      s2: { name: 'Unholy Vigor', effects: { hpMult: 0.04 } },
      a1: { name: 'Bone Call', effects: { petDamage: 0.15 } },
      b1: { name: 'Decay', effects: { skillDamage: 0.05 } },
      n1: { name: 'Army of Bones', effects: { petDamage: 0.4 } },
      a2: { name: 'Corpse Feast', effects: { healPower: 0.1 } },
      b2: { name: 'Bone Call', effects: { petDamage: 0.15 } },
      s3: { name: 'Leech', effects: { lifeSteal: 0.01 } },
      s4: { name: 'Grave Bond', effects: { petDamage: 0.2 } },
      k: { name: 'Lord of Bones', effects: { petDamage: 1.0, basicDamage: -0.25 } },
    },
  },
  {
    id: 'paladin',
    name: 'Paladin',
    blurb: 'Holy defence and strong healing.',
    angle: -135,
    fx: {
      s1: { name: 'Faith', effects: { defenseMult: 0.05 } },
      s2: { name: 'Grace', effects: { healPower: 0.1 } },
      a1: { name: 'Devotion', effects: { hpMult: 0.05 } },
      b1: { name: 'Faith', effects: { defenseMult: 0.05 } },
      n1: { name: 'Holy Shield', effects: { defenseMult: 0.15, healPower: 0.2 } },
      a2: { name: 'Grace', effects: { healPower: 0.1 } },
      b2: { name: 'Devotion', effects: { hpMult: 0.05 } },
      s3: { name: 'Faith', effects: { defenseMult: 0.05 } },
      s4: { name: 'Zeal', effects: { attackMult: 0.04 } },
      k: { name: 'Avatar of Light', effects: { hpMult: 0.25, defenseMult: 0.2, healPower: 0.5, attackSpeed: -0.15 } },
    },
  },
];

// One hybrid between each pair of neighbours (index i joins CLASSES[i] and CLASSES[i+1]).
const HYBRIDS: Node[] = [
  { name: 'Brawler', effects: { attackMult: 0.03, hpMult: 0.03 } }, // warrior–berserker
  { name: 'Cutthroat', effects: { attackSpeed: 0.03, critDamage: 0.06 } }, // berserker–thief
  { name: 'Skirmisher', effects: { critChance: 0.02, attackSpeed: 0.02 } }, // thief–ranger
  { name: 'Spellshot', effects: { critChance: 0.02, skillDamage: 0.05 } }, // ranger–mage
  { name: 'Occultist', effects: { skillDamage: 0.05, cooldownReduction: 0.02 } }, // mage–warlock
  { name: 'Defiler', effects: { petDamage: 0.1, skillDamage: 0.04 } }, // warlock–necromancer
  { name: 'Twilight', effects: { hpMult: 0.04, petDamage: 0.1 } }, // necromancer–paladin
  { name: 'Templar', effects: { defenseMult: 0.04, hpMult: 0.04 } }, // paladin–warrior
];

const rad = (deg: number) => (deg * Math.PI) / 180;
const round = (n: number) => Math.round(n * 10) / 10;

const build = () => {
  const nodes: TreeNode[] = [{ id: ROOT, name: 'Start', kind: 'root', cls: 'root', effects: {}, x: 0, y: 0 }];
  const edges: [string, string][] = [];

  for (const c of CLASSES) {
    for (const [key, r, off, kind, links] of SHAPE) {
      const a = rad(c.angle + off);
      const node = c.fx[key as keyof BranchFx];
      nodes.push({
        id: `${c.id}_${key}`,
        name: node.name,
        kind,
        cls: c.id,
        effects: node.effects,
        x: round(r * Math.cos(a)),
        y: round(r * Math.sin(a)),
      });
      for (const l of links) edges.push([`${c.id}_${key}`, l === ROOT ? ROOT : `${c.id}_${l}`]);
    }
  }

  HYBRIDS.forEach((h, i) => {
    const left = CLASSES[i];
    const right = CLASSES[(i + 1) % CLASSES.length];
    const a = rad(left.angle + 22.5);
    const id = `hybrid_${left.id}_${right.id}`;
    nodes.push({ id, name: h.name, kind: 'small', cls: 'hybrid', effects: h.effects, x: round(230 * Math.cos(a)), y: round(230 * Math.sin(a)) });
    edges.push([id, `${left.id}_b1`], [id, `${right.id}_a1`]);
  });

  return { nodes, edges };
};

const built = build();
export const TREE_NODES: TreeNode[] = built.nodes;
export const TREE_EDGES: [string, string][] = built.edges;

export const NODE_BY_ID: Record<string, TreeNode> = Object.fromEntries(TREE_NODES.map((n) => [n.id, n]));

const ADJ: Record<string, string[]> = {};
for (const [a, b] of TREE_EDGES) {
  (ADJ[a] ??= []).push(b);
  (ADJ[b] ??= []).push(a);
}

export const allocatedSet = (state: GameState) => new Set([ROOT, ...state.tree]);

/** One passive point per level after the first. */
export const passivePoints = (state: GameState) => state.hero.level - 1 - state.tree.length;

export const isReachable = (state: GameState, id: string) => {
  const have = allocatedSet(state);
  return !have.has(id) && (ADJ[id] ?? []).some((n) => have.has(n));
};

export const canAllocate = (state: GameState, id: string) =>
  !!NODE_BY_ID[id] && passivePoints(state) > 0 && isReachable(state, id);

export const treeEffects = (state: GameState): HeroEffects =>
  mergeEffects(...state.tree.map((id) => NODE_BY_ID[id]?.effects ?? {}));

export const respecCost = (state: GameState) => state.hero.level * RESPEC_COST_PER_LEVEL;

/** Drop node ids that no longer exist (after a tree redesign). Points refund automatically. */
export const pruneTree = (state: GameState) => {
  state.tree = state.tree.filter((id) => NODE_BY_ID[id]);
};

/** How many points a build has in each class, for a summary line. */
export const classPoints = (state: GameState): Partial<Record<ClassId, number>> => {
  const out: Partial<Record<ClassId, number>> = {};
  for (const id of state.tree) {
    const cls = NODE_BY_ID[id]?.cls;
    if (cls && cls !== 'root' && cls !== 'hybrid') out[cls] = (out[cls] ?? 0) + 1;
  }
  return out;
};
