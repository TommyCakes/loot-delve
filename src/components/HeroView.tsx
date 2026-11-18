import { heroEffects, heroStats } from '../game/engine';
import { describeEffects, getHero } from '../game/heroes';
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
  const stats = heroStats(state);
  const def = getHero(state.hero.activeHeroId);
  return (
    <div className="view hero-view">
      <h2>Overview</h2>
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
      <h2>Hero bonuses</h2>
      <ul className="stat-list card">
        {describeEffects(heroEffects(state)).map((line) => (
          <li key={line}>
            <span>{line}</span>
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
