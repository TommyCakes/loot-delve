import { useEffect } from 'react';
import type { Rarity } from '../game/types';

interface Props {
  /** Best rarity in the pull; tints the circle so big pulls are telegraphed. */
  rarity: Rarity;
  onDone: () => void;
}

const DURATION_MS = 2300;
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Full-screen summoning animation shown before the results. Tap to skip. */
export const SummonCircle = ({ rarity, onDone }: Props) => {
  useEffect(() => {
    if (reducedMotion()) {
      onDone();
      return;
    }
    const t = window.setTimeout(onDone, DURATION_MS);
    return () => window.clearTimeout(t);
  }, [onDone]);

  const big = rarity === 'legendary' || rarity === 'mythic';
  const runes = RUNES.repeat(2);

  return (
    <div className={`summon-overlay r-${rarity} ${big ? 'big' : ''}`} onClick={onDone} role="presentation">
      <svg viewBox="-200 -200 400 400" className="summon-svg" aria-hidden>
        <defs>
          <radialGradient id="sc-core">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="35%" stopColor="var(--sc)" />
            <stop offset="100%" stopColor="var(--sc)" stopOpacity="0" />
          </radialGradient>
          <path id="sc-rune-path" d="M 0,-150 a 150,150 0 1,1 -0.1,0" />
        </defs>

        {big &&
          Array.from({ length: 8 }, (_, i) => (
            <rect key={i} className="sc-beam" x="-6" y="-200" width="12" height="200" transform={`rotate(${i * 45})`} />
          ))}

        <g className="sc-ring sc-ring-outer">
          <circle r="170" className="sc-line" />
          <circle r="132" className="sc-line thin" />
          <text className="sc-runes">
            <textPath href="#sc-rune-path">{runes}</textPath>
          </text>
        </g>

        <g className="sc-ring sc-ring-inner">
          <polygon points={star(6, 110)} className="sc-line" />
          <polygon points={star(6, 110, 60)} className="sc-line" />
          <circle r="60" className="sc-line thin" />
        </g>

        {Array.from({ length: 14 }, (_, i) => (
          <circle
            key={i}
            className="sc-spark"
            r={2 + (i % 3)}
            cx={Math.cos(i * 2.4) * (40 + (i * 9) % 110)}
            cy={60 + (i * 13) % 80}
            style={{ animationDelay: `${(i * 0.11).toFixed(2)}s` }}
          />
        ))}

        <circle r="70" className="sc-core" fill="url(#sc-core)" />
      </svg>
      <div className="sc-flash" />
      <small className="sc-skip">Tap to skip</small>
    </div>
  );
};

/** Points of a regular polygon (used for the hexagram). */
const star = (n: number, r: number, rotDeg = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i * 360) / n + rotDeg - 90) * (Math.PI / 180);
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  })
    .filter((_, i) => i % 2 === 0)
    .join(' ');
