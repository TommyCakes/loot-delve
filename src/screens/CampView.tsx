import { useState } from 'react';
import { RARITIES } from '../game/balance';
import { startRun } from '../game/engine';
import { ELITES } from '../game/monsters';
import { CHECKPOINT_EVERY, FLOORS_PER_TIER, TIERS, checkpointsFor } from '../game/tiers';
import type { GameState, RunSummary } from '../game/types';
import { RARITY_LABEL } from '../ui/labels';
import { Button, Gold } from '../ui/primitives';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const duration = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

/** Where the last run ended and what it brought back. */
const RunReport = ({ run }: { run: RunSummary }) => {
  const k = run.killedBy;
  const where = `${TIERS[run.tier]?.name ?? 'The dungeon'} · Floor ${run.endFloor}`;
  const lootTotal = RARITIES.reduce((n, r) => n + (run.loot[r] ?? 0), 0);
  return (
    <section className="card camp-report" aria-labelledby="camp-report-title">
      <div className="camp-report-head">
        <p className="t-caption t-muted">{k ? 'Fallen' : 'Returned'}</p>
        <h2 className="camp-report-title" id="camp-report-title">
          {where}
        </h2>
        <p className="t-caption">
          {k ? (
            <>
              Slain by <span className="t-warn">{k.name}</span>, level {k.level}
              {k.isBoss ? ' boss' : k.elite ? ` elite (${ELITES[k.elite].desc.replace(/\.$/, '').toLowerCase()})` : ''}.
            </>
          ) : (
            'You climbed back to camp on your own feet.'
          )}
        </p>
      </div>
      <ul className="stat-list card">
        <li>
          <span>Floors cleared</span>
          <span>
            {run.floorsCleared}
            <small className="t-muted"> · floor {run.startFloor} to {run.deepestFloor}</small>
          </span>
        </li>
        <li>
          <span>Kills</span>
          <span>
            {run.kills.toLocaleString()}
            <small className="t-muted">
              {' '}
              · {run.elites} elite · {run.bosses} boss
            </small>
          </span>
        </li>
        <li>
          <span>Gold</span>
          <Gold value={run.gold} />
        </li>
        <li>
          <span>Experience</span>
          <span>
            {run.xp.toLocaleString()}
            {run.levels > 0 && <small className="t-muted"> · +{run.levels} levels</small>}
          </span>
        </li>
        <li>
          <span>Loot</span>
          <span className="camp-loot">
            {lootTotal === 0
              ? 'None'
              : RARITIES.filter((r) => run.loot[r]).map((r) => (
                  <span key={r} className={`t-${r}`} title={RARITY_LABEL[r]}>
                    <span className="choice-dot" style={{ background: `var(--r-${r})` }} aria-hidden />
                    {run.loot[r]}
                    <span className="visually-hidden"> {RARITY_LABEL[r]}</span>
                  </span>
                ))}
          </span>
        </li>
        {run.bestDrop && (
          <li>
            <span>Best drop</span>
            <span className={`camp-best t-${run.bestDrop.rarity}`}>{run.bestDrop.name}</span>
          </li>
        )}
        <li>
          <span>Time</span>
          <span>{duration(run.endedAt - run.startedAt)}</span>
        </li>
      </ul>
    </section>
  );
};

/** Home between runs: the last run's report and where to start the next one. */
export const CampView = ({ state, act }: Props) => {
  const [tier, setTier] = useState(Math.min(state.tier, state.tiersUnlocked - 1));
  const checkpoints = checkpointsFor(state, tier);
  const [pick, setPick] = useState<number | null>(null);
  // default to the deepest checkpoint; a stale pick from another tier falls back to it
  const floor = pick !== null && checkpoints.includes(pick) ? pick : checkpoints[checkpoints.length - 1];

  return (
    <div className="view fight camp">
      <h1 className="camp-title">Camp</h1>
      {state.lastRun ? (
        <RunReport run={state.lastRun} />
      ) : (
        <p className="empty-note">Rest, then choose where the next descent begins.</p>
      )}

      <section className="card card-act camp-next" aria-labelledby="camp-next-title">
        <h2 className="section-title" id="camp-next-title">
          Next descent
        </h2>
        <div className="choice-row scroll" role="radiogroup" aria-label="Tier">
          <div className="choice-group">
            {TIERS.slice(0, state.tiersUnlocked).map((t, i) => (
              <button key={t.id} type="button" role="radio" aria-checked={tier === i} onClick={() => setTier(i)}>
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <div className="choice-row" role="radiogroup" aria-label="Start floor">
          <div className="choice-group">
            {checkpoints.map((f) => (
              <button key={f} type="button" role="radio" aria-checked={floor === f} onClick={() => setPick(f)}>
                Floor {f}
                {f > 1 && <small className="t-muted"> checkpoint</small>}
              </button>
            ))}
          </div>
        </div>
        <p className="t-caption t-muted">
          {TIERS[tier].blurb} Best floor {state.tierBest[tier] ?? 1} of {FLOORS_PER_TIER}. Reaching floor{' '}
          {CHECKPOINT_EVERY + 1} unlocks a checkpoint there.
        </p>
        <Button variant="primary" className="camp-go" onClick={() => act((s) => startRun(s, tier, floor))}>
          Descend to {TIERS[tier].name} floor {floor}
        </Button>
      </section>
    </div>
  );
};
