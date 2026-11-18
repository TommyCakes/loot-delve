import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../ui/Icon';
import { Button } from '../../ui/primitives';

const TIME = 15;
const CELLS = 12;

type Kind = 'gem' | 'coin' | 'skull';
interface Pop {
  id: number;
  cell: number;
  kind: Kind;
  until: number; // ms timestamp
}

interface Props {
  onFinish: (score: number) => void;
}

/** Reaction game: tap gems and coins as they pop up; skulls cost points. */
export const GemRush = ({ onFinish }: Props) => {
  const [pops, setPops] = useState<Pop[]>([]);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(TIME);
  const idRef = useRef(1);
  const done = left <= 0;

  useEffect(() => {
    if (done) return;
    const start = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      const remaining = Math.max(0, TIME - (now - start) / 1000);
      setLeft(remaining);
      setPops((ps) => {
        const alive = ps.filter((p) => p.until > now);
        // spawn faster as time runs down
        const target = remaining > 10 ? 2 : remaining > 5 ? 3 : 4;
        const free = [...Array(CELLS).keys()].filter((c) => !alive.some((p) => p.cell === c));
        while (alive.length < target && free.length) {
          const cell = free.splice(Math.floor(Math.random() * free.length), 1)[0];
          const r = Math.random();
          const kind: Kind = r < 0.5 ? 'gem' : r < 0.78 ? 'coin' : 'skull';
          alive.push({ id: idRef.current++, cell, kind, until: now + 700 + Math.random() * 500 });
        }
        return alive;
      });
    }, 100);
    return () => window.clearInterval(t);
  }, [done]);

  const hit = (p: Pop) => {
    if (done) return;
    setScore((s) => s + (p.kind === 'skull' ? -2 : 1));
    setPops((ps) => ps.filter((x) => x.id !== p.id));
  };

  return (
    <div className="mg mg-rush">
      <div className="mg-timer" aria-hidden>
        <div style={{ width: `${(left / TIME) * 100}%` }} />
      </div>
      <div className="rush-grid">
        {Array.from({ length: CELLS }, (_, cell) => {
          const p = pops.find((x) => x.cell === cell);
          return (
            <div key={cell} className="rush-cell">
              {p && (
                <button
                  type="button"
                  className={`rush-pop rush-${p.kind}`}
                  onPointerDown={() => hit(p)}
                  aria-label={p.kind}
                >
                  <Icon name={p.kind === 'gem' ? 'gem' : p.kind === 'coin' ? 'coin' : 'skull'} size={30} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="mg-status" aria-live="polite">
        {done ? `Time! Score ${score}.` : `Score ${score} · ${Math.ceil(left)}s`}
      </p>
      {done && (
        <Button variant="primary" onClick={() => onFinish(score)}>
          See rewards
        </Button>
      )}
    </div>
  );
};
