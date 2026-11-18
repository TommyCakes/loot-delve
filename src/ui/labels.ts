import type { Rarity, Slot } from '../game/types';

export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
  mythic: 'Mythic',
};

export const SLOT_LABEL: Record<Slot, string> = { weapon: 'Weapon', helm: 'Helm', chest: 'Chest', ring: 'Ring' };
