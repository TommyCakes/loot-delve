import { useState } from 'react';
import {
  DESCENT_ITEM_DEPTHS,
  bankDescent,
  caveInChance,
  descend,
  newDescent,
  type DescentRun,
  type Payout,
} from '../../game/arcade';
import type { GameState } from '../../game/types';
import { useCountUp } from '../../ui/useCountUp';
import { Icon } from '../../ui/Icon';
import { Button } from '../../ui/primitives';
import { RewardCard } from './RewardCard';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
  onExit: () => void;
  /** leave before risking anything; the torch is refunded */
  onCancel: () => void;
}

const SHOWN_LEVELS = 6;

export const Descent = ({ state, act, onExit, onCancel }: Props) => {
  const [run, setRun] = useState<DescentRun>(newDescent);
  const [payout, setPayout] = useState<Payout | null>(null);
  const [shake, setShake] = useState(0);
  const gold = useCountUp(run.gold, 500);

  const deeper = () => {
    const next = descend(state, run);
    setRun(next);
    setShake((n) => n + 1);
  };

  const bank = () => {
    let out: Payout | null = null;
    act((s) => {
      out = bankDescent(s, run);
    });
    setPayout(out);
  };

  if (payout) return <RewardCard payout={payout} onDone={onExit} />;
  if (run.collapsed) {
    return (
      <RewardCard
        lost
        payout={{ gold: 0, gems: 0, fragments: 0, items: [], headline: run.lastFind }}
        onDone={onExit}
      />
    );
  }

  const risk = Math.round(caveInChance(run.depth) * 100);
  const first = Math.max(1, run.depth - SHOWN_LEVELS + 3);
  const levels = Array.from({ length: SHOWN_LEVELS }, (_, i) => first + i);
  const nextCache = Object.keys(DESCENT_ITEM_DEPTHS)
    .map(Number)
    .find((d) => d > run.depth);

  return (
    <div className="mg mg-descent">
      {run.depth === 0 && (
        <button type="button" className="link-btn mg-back" onClick={onCancel}>
          Back (keeps your torch)
        </button>
      )}
      <div className="pot">
        <div className="pot-main currency t-gold">
          <Icon name="coin" size={22} />
          <span className="pot-num">{gold.toLocaleString()}</span>
        </div>
        <div className="pot-side">
          <span className="currency t-fragment">
            <Icon name="shard" size={14} />
            {run.fragments}
          </span>
          {run.items.map((it) => (
            <span key={it.id} className={`pot-item t-${it.rarity}`} title={it.name}>
              <Icon name="star" size={12} />
            </span>
          ))}
        </div>
        <span className="t-caption t-muted">In the pot · lost on a cave-in</span>
      </div>

      <ol className="shaft" key={shake} aria-label={`Level ${run.depth}`}>
        {levels.map((lv) => {
          const cache = DESCENT_ITEM_DEPTHS[lv];
          return (
            <li
              key={lv}
              className={`shaft-level ${lv < run.depth ? 'passed' : ''} ${lv === run.depth ? 'here' : ''} ${
                lv === run.depth + 1 ? 'next' : ''
              }`}
            >
              <span className="shaft-depth">Level {lv}</span>
              {cache && <span className={`shaft-cache t-${cache}`}>{cache} cache</span>}
              {lv === run.depth && <span className="shaft-you">You</span>}
            </li>
          );
        })}
      </ol>

      <p className="mg-status" aria-live="polite">
        {run.lastFind}
      </p>

      <div className="descent-actions">
        <Button disabled={run.depth === 0} onClick={bank}>
          Climb out
        </Button>
        <Button variant="primary" onClick={deeper}>
          Go deeper · {risk}%
        </Button>
      </div>
      <p className="t-caption t-muted mg-note">
        The % is the chance the next level caves in.
        {nextCache ? ` Next cache at level ${nextCache}.` : ''} Reach level 12 for Hunter’s Eye.
      </p>
    </div>
  );
};
