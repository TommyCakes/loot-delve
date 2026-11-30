import { heroEffects, heroStats, petEffects, roomEffects } from '../game/engine';
import { describeEffects, getHero } from '../game/heroes';
import { STAT_LABEL, formatStat } from '../game/items';
import { tierDef } from '../game/tiers';
import { treeEffects } from '../game/tree';
import type { GameState, StatKey } from '../game/types';
import { cloudConfigured, type CloudStatus } from '../online/cloudSave';
import { Button, Gems, Gold } from '../ui/primitives';

interface Props {
  state: GameState;
  onReset: () => void;
  cloud: CloudStatus;
  onSyncNow: () => void;
  onReplayGuide: () => void;
}

const ORDER: StatKey[] = ['maxHp', 'attack', 'defense', 'critChance', 'critDamage', 'attackSpeed', 'lifeSteal'];

const cloudText = (c: CloudStatus) => {
  switch (c.kind) {
    case 'off':
      return 'Off: this save lives only on this device';
    case 'connecting':
      return 'Connecting…';
    case 'synced':
      return `Synced at ${new Date(c.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    case 'choosing':
      return 'Waiting for you to pick a save';
    case 'offline':
      return `Offline, saving on this device (${c.reason})`;
  }
};

export const StatsView = ({ state, onReset, cloud, onSyncNow, onReplayGuide }: Props) => {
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

      <h2 className="section-title">Cloud save</h2>
      <div className="card cloud-status">
        <p className={`grow ${cloud.kind === 'synced' ? '' : 't-muted'}`}>{cloudText(cloud)}</p>
        {cloudConfigured && (
          <Button size="sm" disabled={cloud.kind === 'connecting' || cloud.kind === 'choosing'} onClick={onSyncNow}>
            Sync now
          </Button>
        )}
      </div>

      <h2 className="section-title">Guide</h2>
      <div className="card">
        <p className="grow t-muted">Ithra walks you through the basics again, tip by tip.</p>
        <Button size="sm" onClick={onReplayGuide}>
          Replay the guide
        </Button>
      </div>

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
