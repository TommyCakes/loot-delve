import { heroEffects, heroStats, petEffects, roomEffects } from '../game/engine';
import { describeEffects, getHero } from '../game/heroes';
import { STAT_LABEL, formatStat } from '../game/items';
import { tierDef } from '../game/tiers';
import { treeEffects } from '../game/tree';
import type { GameState, StatKey } from '../game/types';
import { Button, Gems, Gold } from '../ui/primitives';

interface Props {
  state: GameState;
  onReset: () => void;
}

const ORDER: StatKey[] = ['maxHp', 'attack', 'defense', 'critChance', 'critDamage', 'attackSpeed', 'lifeSteal'];

export const StatsView = ({ state, onReset }: Props) => {
  const stats = heroStats(state);
  const def = getHero(state.hero.activeHeroId);
  const sources = [
    { label: def.name, fx: heroEffects(state) },
    { label: 'Pet', fx: petEffects(state) },
    { label: 'Passive tree', fx: treeEffects(state) },
    { label: 'Room', fx: roomEffects(state) },
  ];

  return (
    <div className="view stats">
      <h2 className="section-title">Overview</h2>
      <ul className="stat-list card">
        <li>
          <span>Active hero</span>
          <span className={`t-${def.rarity}`}>{def.name}</span>
        </li>
        <li>
          <span>Level</span>
          <span>{state.hero.level}</span>
        </li>
        <li>
          <span>Difficulty</span>
          <span>{tierDef(state).name}</span>
        </li>
        <li>
          <span>Best floor on this tier</span>
          <span>{state.maxFloor}</span>
        </li>
        <li>
          <span>Gold</span>
          <Gold value={state.hero.gold} />
        </li>
        <li>
          <span>Gems</span>
          <Gems value={state.hero.gems} />
        </li>
      </ul>

      <h2 className="section-title">Stats</h2>
      <ul className="stat-list card">
        {ORDER.map((k) => (
          <li key={k}>
            <span>{STAT_LABEL[k]}</span>
            <span>{formatStat(k, stats[k], false)}</span>
          </li>
        ))}
      </ul>

      <h2 className="section-title">Bonuses</h2>
      <ul className="stat-list card">
        {sources.map(({ label, fx }) => {
          const lines = describeEffects(fx);
          return (
            <li key={label} className="bonus-group">
              <span className="t-caption t-muted">{label}</span>
              <span className={lines.length ? '' : 't-muted'}>{lines.length ? lines.join(', ') : 'None'}</span>
            </li>
          );
        })}
      </ul>

      <Button
        variant="danger"
        className="reset-save"
        onClick={() => {
          if (window.confirm('Delete your save and start over? This cannot be undone.')) onReset();
        }}
      >
        Reset save
      </Button>
    </div>
  );
};
