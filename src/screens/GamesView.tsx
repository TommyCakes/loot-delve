import { useEffect, useState } from 'react';
import {
  BOOSTS,
  FRAGMENTS_PER_SUMMON,
  MINIGAMES,
  TORCH_MAX,
  activeBoosts,
  nextTorchIn,
  refreshTorches,
  refundTorch,
  spendTorch,
  type GameId,
} from '../game/minigames';
import type { GameState } from '../game/types';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/primitives';
import { Descent } from './games/Descent';
import { Fishing } from './games/Fishing';
import { Vault } from './games/Vault';
import { Wheel } from './games/Wheel';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const GAME_ICON = { wheel: 'wheel', descent: 'shaft', vault: 'lock', fish: 'fish' } as const;

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const GamesView = ({ state, act }: Props) => {
  const [playing, setPlaying] = useState<GameId | null>(null);

  // torches regenerate in real time
  useEffect(() => {
    act(refreshTorches);
  }, [act]);

  const now = Date.now();
  const boosts = activeBoosts(state, now);

  const play = (id: GameId) => {
    let ok = false;
    act((s) => {
      ok = spendTorch(s);
    });
    if (ok) setPlaying(id);
  };

  if (playing) {
    const def = MINIGAMES.find((g) => g.id === playing)!;
    const exit = () => setPlaying(null);
    const cancel = () => {
      act(refundTorch);
      setPlaying(null);
    };
    return (
      <div className="view games-play">
        <h1 className="game-title">{def.name}</h1>
        {playing === 'wheel' ? (
          <Wheel state={state} act={act} onExit={exit} onCancel={cancel} />
        ) : playing === 'descent' ? (
          <Descent state={state} act={act} onExit={exit} onCancel={cancel} />
        ) : playing === 'vault' ? (
          <Vault act={act} onExit={exit} onCancel={cancel} />
        ) : (
          <Fishing act={act} onExit={exit} onCancel={cancel} />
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
                <Icon key={i} name="flame" size={24} className={i < state.torches ? 'torch-lit' : 'torch-out'} />
              ))}
            </span>
            <span className="currency t-fragment">
              <Icon name="shard" size={14} />
              {state.fragments}/{FRAGMENTS_PER_SUMMON}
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
                    {' '}
                    · {BOOSTS[id].desc} · {mmss((state.boosts[id] ?? now) - now)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ul className="game-list">
        {MINIGAMES.map((g) => (
          <li key={g.id} className={`game game-${g.id}`}>
            <span className="game-medal" aria-hidden>
              <Icon name={GAME_ICON[g.id]} size={24} />
            </span>
            <div className="grow">
              <h2 className="game-name">{g.name}</h2>
              <p className="skill-desc">{g.blurb}</p>
              <p className="t-caption t-muted">{g.stakes}</p>
            </div>
            <Button size="sm" disabled={state.torches <= 0} onClick={() => play(g.id)}>
              <Icon name="flame" size={16} />
              Play
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
};
