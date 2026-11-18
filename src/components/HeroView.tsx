import { heroStats } from '../game/engine';
import { STAT_LABEL, formatStat } from '../game/items';
import type { GameState, StatKey } from '../game/types';

interface Props {
  state: GameState;
  onReset: () => void;
}

const ORDER: StatKey[] = [
  'maxHp',
  'attack',
  'defense',
  'critChance',
  'critDamage',
  'attackSpeed',
  'lifeSteal',
];

export const HeroView = ({ state, onReset }: Props) => {
  const stats = heroStats(state.hero);
  return (
    <div className="view hero-view">
      <h2>Hero</h2>
      <ul className="stat-list card">
        <li>
          <span>Level</span>
          <span>{state.hero.level}</span>
        </li>
        <li>
          <span>Gold</span>
          <span className="gold">{state.hero.gold.toLocaleString()}</span>
        </li>
        <li>
          <span>Deepest floor</span>
          <span>{state.maxFloor}</span>
        </li>
      </ul>
      <h2>Stats</h2>
      <ul className="stat-list card">
        {ORDER.map((k) => (
          <li key={k}>
            <span>{STAT_LABEL[k]}</span>
            <span>{formatStat(k, stats[k], false)}</span>
          </li>
        ))}
      </ul>
      <button
        className="btn danger"
        onClick={() => {
          if (window.confirm('Delete your save and start over?')) onReset();
        }}
      >
        Reset save
      </button>
    </div>
  );
};
