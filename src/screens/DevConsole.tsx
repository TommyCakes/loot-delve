import {
  DEV_RARITIES,
  devAddFragments,
  devAddGems,
  devAddGold,
  devAddLevels,
  devAddSkillPoints,
  devClearBoosts,
  devFullHeal,
  devGiveItem,
  devRefillTorches,
  devSetMaxFloor,
  devUnlockTiers,
  devSetSpeed,
  devDie,
  devToggleGod,
  devUnlockHeroes,
  devUnlockPets,
} from '../game/dev';
import type { GameState } from '../game/types';
import { RARITY_LABEL } from '../ui/labels';
import { Button } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
  onClose: () => void;
}

/** Testing tools. Opened from the wrench in the top bar when dev mode is on. */
export const DevConsole = ({ state, act, onClose }: Props) => {
  const btn = (label: string, fn: (s: GameState) => void, extra = '') => (
    <Button size="sm" className={extra} onClick={() => act(fn)}>
      {label}
    </Button>
  );

  return (
    <Sheet title="Developer console" subtitle="Testing tools. Changes save like normal play." onClose={onClose}
      actions={<Button onClick={onClose}>Close</Button>}>
      <div className="dev-grid">
        <span className="dev-label">Currency</span>
        {btn('+10,000 gold', (s) => devAddGold(s, 10_000))}
        {btn('+1,000,000 gold', (s) => devAddGold(s, 1_000_000))}
        {btn('+1,000 gems', (s) => devAddGems(s, 1000))}
        {btn('+50 fragments', (s) => devAddFragments(s, 50))}
        {btn('Refill torches', devRefillTorches)}
        {btn('Clear boosts', devClearBoosts)}

        <span className="dev-label">Hero</span>
        {btn('Full heal', devFullHeal)}
        {btn('Die (end the run)', devDie)}
        {btn(state.devGod ? 'God mode: on' : 'God mode: off', devToggleGod, state.devGod ? 'dev-on' : '')}
        {btn('+1 level', (s) => devAddLevels(s, 1))}
        {btn('+10 levels', (s) => devAddLevels(s, 10))}
        {btn('+10 skill points', (s) => devAddSkillPoints(s, 10))}
        {btn('Best floor +10', (s) => devSetMaxFloor(s, s.maxFloor + 10))}
        {btn('Unlock all tiers', devUnlockTiers)}

        <span className="dev-label">Collection</span>
        {btn('All heroes, max stars', devUnlockHeroes)}
        {btn('All pets, max level', devUnlockPets)}

        <span className="dev-label">Give item</span>
        {DEV_RARITIES.map((r) => (
          <Button key={r} size="sm" className={r === 'mythic' ? 'wide' : ''} onClick={() => act((s) => devGiveItem(s, r))}>
            <span className={`t-${r}`}>{RARITY_LABEL[r]}</span>
          </Button>
        ))}

        <span className="dev-label">Speed (now {state.speed}×)</span>
        {[1, 2, 4, 8, 16].map((sp) => (
          <Button
            key={sp}
            size="sm"
            className={state.speed === sp ? 'dev-on' : ''}
            onClick={() => act((s) => devSetSpeed(s, sp))}
          >
            {sp}×
          </Button>
        ))}
      </div>
    </Sheet>
  );
};
