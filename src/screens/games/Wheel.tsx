import { useEffect, useRef, useState } from 'react';
import { WHEEL, WHEEL_STAKES, claimWheel, spinWheel, wheelStake, type Payout, type WheelSegment } from '../../game/arcade';
import type { GameState } from '../../game/types';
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

const TOTAL = WHEEL.reduce((s, w) => s + w.weight, 0);
const R = 150;

/** Start and end angles (degrees clockwise from the top) for each segment. */
const ARCS = (() => {
  let a = 0;
  return WHEEL.map((seg) => {
    const span = (seg.weight / TOTAL) * 360;
    const arc = { seg, start: a, end: a + span, mid: a + span / 2, span };
    a += span;
    return arc;
  });
})();

const polar = (deg: number, r: number) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [r * Math.cos(rad), r * Math.sin(rad)];
};

const wedgePath = (start: number, end: number) => {
  const [x1, y1] = polar(start, R);
  const [x2, y2] = polar(end, R);
  const large = end - start > 180 ? 1 : 0;
  return `M0 0 L${x1} ${y1} A${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
};

const tone = (seg: WheelSegment, i: number) => {
  if (seg.kind === 'bust') return 'w-bust';
  if (seg.id === 'x10') return 'w-jackpot';
  if (seg.kind === 'fragments') return 'w-frag';
  if (seg.kind === 'egg') return 'w-egg';
  if (seg.kind === 'gems') return 'w-gems';
  return i % 2 ? 'w-mult-a' : 'w-mult-b';
};

export const Wheel = ({ state, act, onExit, onCancel }: Props) => {
  const [share, setShare] = useState(WHEEL_STAKES[1]);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [payout, setPayout] = useState<Payout | null>(null);
  const [lost, setLost] = useState(false);
  const pending = useRef<{ segment: WheelSegment; stake: number } | null>(null);

  // if the player leaves mid-spin, still pay out what the wheel landed on
  useEffect(
    () => () => {
      if (pending.current) {
        const p = pending.current;
        pending.current = null;
        act((s) => void claimWheel(s, p.segment, p.stake));
      }
    },
    [act],
  );

  const spin = () => {
    let result: { segment: WheelSegment; stake: number } | null = null;
    act((s) => {
      result = spinWheel(s, share);
    });
    if (!result) return;
    const { segment } = result as { segment: WheelSegment; stake: number };
    pending.current = result;
    const arc = ARCS.find((a) => a.seg.id === segment.id)!;
    const jitter = (Math.random() - 0.5) * arc.span * 0.7;
    const landing = arc.mid + jitter;
    // always spin forward several full turns, landing the segment under the pointer
    const current = ((angle % 360) + 360) % 360;
    const delta = 360 * 6 + ((360 - landing - current + 720) % 360);
    setAngle(angle + delta);
    setSpinning(true);
  };

  const onStop = () => {
    if (!pending.current) return;
    const p = pending.current;
    pending.current = null;
    let out: Payout | null = null;
    act((s) => {
      out = claimWheel(s, p.segment, p.stake);
    });
    setSpinning(false);
    setLost(p.segment.kind === 'bust');
    setPayout(out);
  };

  if (payout) return <RewardCard payout={payout} lost={lost} onDone={onExit} />;

  return (
    <div className="mg mg-wheel">
      {!spinning && (
        <button type="button" className="link-btn mg-back" onClick={onCancel}>
          Back (keeps your torch)
        </button>
      )}
      <div className="wheel-wrap">
        <span className="wheel-pointer" aria-hidden />
        <div
          className={`wheel-disc ${spinning ? 'spinning' : ''}`}
          style={{ transform: `rotate(${angle}deg)` }}
          onTransitionEnd={onStop}
        >
          <svg viewBox={`${-R - 18} ${-R - 18} ${2 * R + 36} ${2 * R + 36}`} aria-label="Wheel">
            <g className="wheel-runes" aria-hidden>
              {Array.from({ length: 60 }, (_, i) => {
                const [x0, y0] = polar(i * 6, R + 9);
                const [x1, y1] = polar(i * 6, R + (i % 5 === 0 ? 16 : 13));
                return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} className={i % 5 === 0 ? 'long' : ''} />;
              })}
            </g>
            <circle r={R + 4} className="wheel-rim" />
            {ARCS.map((a, i) => (
              <path key={a.seg.id} d={wedgePath(a.start, a.end)} className={`wheel-wedge ${tone(a.seg, i)}`} />
            ))}
            {ARCS.map((a) => {
              // labels run along the slice's radius; flip on the left half so none read upside down
              const [x, y] = polar(a.mid, R * 0.62);
              const rot = a.mid <= 180 ? a.mid - 90 : a.mid + 90;
              const thin = a.span < 15;
              return (
                <text
                  key={a.seg.id}
                  x={x}
                  y={y}
                  className={`wheel-label ${thin ? 'small' : ''} ${a.seg.id === 'x10' ? 'on-gold' : ''}`}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${rot} ${x} ${y})`}
                >
                  {a.seg.label}
                </text>
              );
            })}
            <circle r={26} className="wheel-hub" />
          </svg>
        </div>
      </div>

      <div className="stake-row" role="radiogroup" aria-label="Stake">
        {WHEEL_STAKES.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={share === s}
            className={`stake ${share === s ? 'on' : ''}`}
            disabled={spinning}
            onClick={() => setShare(s)}
          >
            <span className="stake-pct">{Math.round(s * 100)}%</span>
            <span className="currency t-gold">
              <Icon name="coin" size={12} />
              {wheelStake(state, s).toLocaleString()}
            </span>
          </button>
        ))}
      </div>

      <Button variant="primary" disabled={spinning || wheelStake(state, share) <= 0} onClick={spin}>
        {spinning ? 'Spinning…' : 'Spin the wheel'}
      </Button>
      <p className="t-caption t-muted mg-note">
        Bust loses the stake. Shards pay 10 fragments, Egg hatches a pet, Gems pay 60, and every prize slice
        returns your stake. Jackpot also grants Golden Touch.
      </p>
    </div>
  );
};
