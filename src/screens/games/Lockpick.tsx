import { useEffect, useRef, useState } from 'react';
import { Button } from '../../ui/primitives';

const PINS = 5;
// per pin: sweet-zone width (fraction of the track) and sweep speed (tracks per second)
const ZONE = [0.26, 0.21, 0.17, 0.13, 0.1];
const SPEED = [0.55, 0.7, 0.85, 1.0, 1.2];

interface Props {
  onFinish: (pins: number) => void;
}

/** Timing game: tap when the needle is inside the gold zone. One miss ends it. */
export const Lockpick = ({ onFinish }: Props) => {
  const [pin, setPin] = useState(0);
  const [pos, setPos] = useState(0); // 0..1
  const [zoneStart, setZoneStart] = useState(() => 0.2 + Math.random() * 0.5);
  const [result, setResult] = useState<'hit' | 'miss' | null>(null);
  const posRef = useRef(0);
  const dirRef = useRef(1);
  const done = result === 'miss' || pin >= PINS;

  useEffect(() => {
    if (done) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let p = posRef.current + dirRef.current * SPEED[pin] * dt;
      if (p >= 1) {
        p = 1;
        dirRef.current = -1;
      } else if (p <= 0) {
        p = 0;
        dirRef.current = 1;
      }
      posRef.current = p;
      setPos(p);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pin, done]);

  const zone = ZONE[Math.min(pin, PINS - 1)];

  const tap = () => {
    if (done) return;
    const p = posRef.current;
    if (p >= zoneStart && p <= zoneStart + zone) {
      setResult('hit');
      const next = pin + 1;
      setPin(next);
      if (next < PINS) setZoneStart(0.1 + Math.random() * (0.8 - ZONE[next]));
    } else {
      setResult('miss');
    }
  };

  return (
    <div className="mg mg-lockpick">
      <div className="pins" aria-label={`${pin} of ${PINS} pins picked`}>
        {Array.from({ length: PINS }, (_, i) => (
          <span key={i} className={`pin ${i < pin ? 'set' : ''} ${i === pin && !done ? 'current' : ''}`} />
        ))}
      </div>
      <button type="button" className="lock-track" onClick={tap} disabled={done} aria-label="Tap to set the pin">
        <span className="lock-zone" style={{ left: `${zoneStart * 100}%`, width: `${zone * 100}%` }} />
        <span className="lock-needle" style={{ left: `${pos * 100}%` }} />
      </button>
      <p className={`mg-status ${result === 'miss' ? 't-warn' : ''}`} aria-live="polite">
        {pin >= PINS
          ? 'All five pins set!'
          : result === 'miss'
            ? `The pick slipped. ${pin} pin${pin === 1 ? '' : 's'} set.`
            : result === 'hit'
              ? 'Click! Next pin is faster.'
              : 'Tap the track when the needle is in the gold zone.'}
      </p>
      {done && (
        <Button variant="primary" onClick={() => onFinish(pin)}>
          See rewards
        </Button>
      )}
    </div>
  );
};
