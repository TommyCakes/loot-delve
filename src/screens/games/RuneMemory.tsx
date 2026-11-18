import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../ui/primitives';

const RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚷ'];
const TIME = 30; // seconds

interface Props {
  onFinish: (pairs: number, misses: number) => void;
}

const shuffle = <T,>(arr: T[]) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Memory game: match six rune pairs within 30 seconds. */
export const RuneMemory = ({ onFinish }: Props) => {
  const deck = useMemo(() => shuffle([...RUNES, ...RUNES]), []);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState(0);
  const [left, setLeft] = useState(TIME);
  const lockRef = useRef(false);
  const pairs = matched.size / 2;
  const done = pairs === RUNES.length || left <= 0;

  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => setLeft((l) => Math.max(0, l - 0.1)), 100);
    return () => window.clearInterval(t);
  }, [done]);

  const flip = (i: number) => {
    if (done || lockRef.current || matched.has(i) || open.includes(i)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    const [a, b] = next;
    if (deck[a] === deck[b]) {
      setMatched((m) => new Set([...m, a, b]));
      setOpen([]);
    } else {
      lockRef.current = true;
      setMisses((m) => m + 1);
      window.setTimeout(() => {
        setOpen([]);
        lockRef.current = false;
      }, 650);
    }
  };

  return (
    <div className="mg mg-memory">
      <div className="mg-timer" aria-hidden>
        <div style={{ width: `${(left / TIME) * 100}%` }} />
      </div>
      <div className="rune-grid">
        {deck.map((rune, i) => {
          const shown = open.includes(i) || matched.has(i);
          return (
            <button
              key={i}
              type="button"
              className={`rune-card ${shown ? 'shown' : ''} ${matched.has(i) ? 'matched' : ''}`}
              onClick={() => flip(i)}
              disabled={done || matched.has(i)}
              aria-label={shown ? `Rune ${rune}` : 'Hidden card'}
            >
              <span>{shown ? rune : ''}</span>
            </button>
          );
        })}
      </div>
      <p className="mg-status" aria-live="polite">
        {pairs === RUNES.length
          ? `All pairs matched with ${misses} miss${misses === 1 ? '' : 'es'}!`
          : left <= 0
            ? `Time! ${pairs} of ${RUNES.length} pairs.`
            : `${pairs} of ${RUNES.length} pairs · ${Math.ceil(left)}s · ${misses} misses`}
      </p>
      {done && (
        <Button variant="primary" onClick={() => onFinish(pairs, misses)}>
          See rewards
        </Button>
      )}
    </div>
  );
};
