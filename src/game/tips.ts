// The guide: Ithra, a voice in the scrying ring, talks the player through the basics.
// A short intro on first launch, then one tip the first time each system matters.
// Seen tips live in state.tipsSeen; the guide can be skipped and replayed from Stats.

import { DUNGEON_UNLOCK } from './dungeons';
import type { GameState } from './types';

export const GUIDE_NAME = 'Ithra';
export const GUIDE_SPRITE = 'sprites/npc/ithra.png';

/** Tabs a tip can wait for (matches App's tab ids). */
export type GuideTab = 'fight' | 'gear' | 'skills' | 'heroes' | 'games' | 'stats';

export interface Tip {
  id: string;
  lines: string[];
  /** Shown once this holds... */
  when: (s: GameState) => boolean;
  /** ...and the player is on this tab (any tab if unset). */
  tab?: GuideTab;
}

export const TIPS: Tip[] = [
  {
    id: 'intro',
    when: () => true,
    lines: [
      'I am Ithra, the voice in this ring. I watch the delve through it, and now I watch you.',
      'You fight on your own: strike, wait, strike. Every monster you fell pays gold and experience.',
      'Monsters drop gear. Open the Gear tab and wear anything that shows a green number.',
      'Five fights make a floor, and the fifth is a boss. Thirty floors make a tier. Go deeper.',
    ],
  },
  {
    id: 'elite',
    when: (s) => !!s.run && !!s.monster.elite,
    tab: 'fight',
    lines: ['That one is an elite: one dark gift and a thicker hide. It pays triple and always drops loot.'],
  },
  {
    id: 'skills',
    when: (s) => s.hero.level >= 2,
    lines: [
      'You grew stronger. Each level gives a skill point: rank up active skills in the Skills tab, and they cast themselves.',
      'Each level also gives a passive point. The tree has eight classes; points in a class open its own skill.',
    ],
  },
  {
    id: 'camp',
    when: (s) => !s.run && !!s.lastRun?.killedBy,
    tab: 'fight',
    lines: [
      'Death is not the end here, only camp. Everything you carried is still yours.',
      'A new run starts at floor 1, or at a checkpoint every 15 floors once you reach it.',
    ],
  },
  {
    id: 'forge',
    when: (s) => s.inventory.length > 0 || Object.keys(s.hero.equipped).length > 0,
    tab: 'gear',
    lines: [
      'Open any item to reach the Blacksmith, who hammers base stats and reforges old gear, and the Enchanter, who reworks affixes.',
      'Salvage gear you will never wear: commons and rares give iron, epics and better give dust. The forge eats both.',
    ],
  },
  {
    id: 'heroes',
    when: () => true,
    tab: 'heroes',
    lines: [
      'Heroes answer a summons paid in gems; each lends you bonuses, and duplicates add stars.',
      'Pets hatch from eggs bought with gold. The one you set active fights beside you.',
    ],
  },
  {
    id: 'games',
    when: () => true,
    tab: 'games',
    lines: ['Torches light the games down here. They refill with time; spend them for gold, summon fragments and boosts.'],
  },
  {
    id: 'dungeons',
    when: (s) => !s.run && s.highestCleared >= DUNGEON_UNLOCK && s.keys > 0,
    tab: 'fight',
    lines: [
      'You hold a dungeon key. Spend it here at camp for ten fights and a boss, each dungeon with a reward of its own.',
      'Bosses and elites on the floors drop more keys.',
    ],
  },
  {
    id: 'tiers',
    when: (s) => !s.run && s.tiersUnlocked > 1,
    tab: 'fight',
    lines: ['A new tier is open. It replays the floors deeper: harder monsters, richer loot. Choose it before your next descent.'],
  },
];

/** The first unseen tip that applies right now, or null. */
export const pendingTip = (state: GameState, tab: GuideTab): Tip | null =>
  TIPS.find((t) => !state.tipsSeen.includes(t.id) && (!t.tab || t.tab === tab) && t.when(state)) ?? null;

export const markTip = (state: GameState, id: string) => {
  if (!state.tipsSeen.includes(id)) state.tipsSeen.push(id);
};

/** Turn the guide off: every tip counts as seen. */
export const skipGuide = (state: GameState) => {
  state.tipsSeen = TIPS.map((t) => t.id);
};

/** Hear the guide again from the start. */
export const replayGuide = (state: GameState) => {
  state.tipsSeen = [];
};
