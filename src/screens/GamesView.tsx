import { useEffect, useState } from 'react';
import {
  BOOSTS,
  FRAGMENTS_PER_SUMMON,
  MINIGAMES,
  TORCH_MAX,
  activeBoosts,
  claimReward,
  nextTorchIn,
  refreshTorches,
  rewardFor,
  startGame,
  type GameId,
  type Reward,
} from '../game/minigames';
import type { GameState } from '../game/types';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/primitives';
import { GemRush } from './games/GemRush';
import { Lockpick } from './games/Lockpick';
import { RuneMemory } from './games/RuneMemory';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const GamesView = ({ state, act }: Props) => {
  const [playing, setPlaying] = useState<GameId | null>(null);
  const [reward, setReward] = useState<Reward | null>(null);

  // torches regenerate in real time
  useEffect(() => {
    act(refreshTorches);
  }, [act]);

  const now = Date.now();
  const boosts = activeBoosts(state, now);
  const play = (id: GameId) => {
    let ok = false;
    act((s) => {
      ok = startGame(s);
    });
    if (ok) {
      setReward(null);
      setPlaying(id);
    }
  };

  const finish = (score: number, misses = 0) => {
    if (!playing) return;
    const game = playing;
    let r: Reward | null = null;
    act((s) => {
      r = rewardFor(s, game, score, misses);
      claimReward(s, r);
    });
    setReward(r);
  };

  if (playing) {
    const def = MINIGAMES.find((g) => g.id === playing)!;
    return (
      <div className="view games-play">
        <div className="row-between">
          <h1 className="floor-title">{def.name}</h1>
          {!reward && (
            <button type="button" className="link-btn" onClick={() => finish(0)}>
              Give up
            </button>
          )}
        </div>
        {reward ? (
          <RewardCard reward={reward} onDone={() => setPlaying(null)} />
        ) : playing === 'lockpick' ? (
          <Lockpick onFinish={(pins) => finish(pins)} />
        ) : playing === 'memory' ? (
          <RuneMemory onFinish={(pairs, misses) => finish(pairs, misses)} />
        ) : (
          <GemRush onFinish={(score) => finish(score)} />
        )}
      </div>
    );
  }

  return (
    <div className="view games">
      <section className="card games-status">
        <div className="grow">
          <div className="row-between">
            <span className="torches" aria-label={`${state.torches} of ${TORCH_MAX} torches`}>
              {Array.from({ length: TORCH_MAX }, (_, i) => (
                <Icon key={i} name="flame" size={22} className={i < state.torches ? 'torch-lit' : 'torch-out'} />
              ))}
            </span>
            <span className="currency t-fragment">
              <Icon name="shard" size={14} />
              {state.fragments}
              <span className="visually-hidden"> fragments</span>
            </span>
          </div>
          <p className="t-caption t-muted">
            {state.torches >= TORCH_MAX
              ? 'Torches full. Each game costs one.'
              : `Next torch in ${mmss(nextTorchIn(state, now))}. Each game costs one.`}{' '}
            {FRAGMENTS_PER_SUMMON} fragments buy a hero summon.
          </p>
          {boosts.length > 0 && (
            <ul className="boost-list">
              {boosts.map((id) => (
                <li key={id}>
                  <span className="t-title">{BOOSTS[id].name}</span>
                  <span className="t-caption t-muted">
                    {BOOSTS[id].desc} · {mmss((state.boosts[id] ?? now) - now)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ul className="game-list">
        {MINIGAMES.map((g) => (
          <li key={g.id} className="card game-card">
            <div className="grow">
              <h2 className="t-title">{g.name}</h2>
              <p className="skill-desc">{g.blurb}</p>
              <p className="t-caption t-muted">{g.rewardHint}</p>
            </div>
            <Button variant={state.torches > 0 ? 'primary' : 'default'} disabled={state.torches <= 0} onClick={() => play(g.id)}>
              <Icon name="flame" size={16} />
              Play
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
};

const RewardCard = ({ reward, onDone }: { reward: Reward; onDone: () => void }) => {
  const nothing = !reward.fragments && !reward.gold && !reward.gems && !reward.boost;
  return (
    <section className="card reward-card" aria-live="polite">
      <h2 className="t-title">{nothing ? 'No rewards this time' : 'Rewards'}</h2>
      {!nothing && (
        <ul className="reward-list">
          {reward.fragments > 0 && (
            <li className="currency t-fragment">
              <Icon name="shard" size={16} /> {reward.fragments} fragments
            </li>
          )}
          {reward.gold > 0 && (
            <li className="currency t-gold">
              <Icon name="coin" size={16} /> {reward.gold.toLocaleString()} gold
            </li>
          )}
          {reward.gems > 0 && (
            <li className="currency t-gem">
              <Icon name="gem" size={16} /> {reward.gems} gems
            </li>
          )}
          {reward.boost && (
            <li>
              <span className="t-title">{BOOSTS[reward.boost].name}</span>
              <span className="t-caption t-muted"> · {BOOSTS[reward.boost].desc} for 10 minutes</span>
            </li>
          )}
        </ul>
      )}
      <Button variant="primary" onClick={onDone}>
        Collect
      </Button>
    </section>
  );
};
