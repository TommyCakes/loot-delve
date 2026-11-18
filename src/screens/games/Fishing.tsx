import { useEffect, useRef, useState } from 'react';
import { FISH_TUNING, hookFish, landFish, loseFish, newReel, stepReel, type FishDef, type Payout, type Reel } from '../../game/arcade';
import type { GameState } from '../../game/types';
import { Icon } from '../../ui/Icon';
import { RARITY_LABEL } from '../../ui/labels';
import { Button } from '../../ui/primitives';
import { RewardCard } from './RewardCard';

interface Props {
  act: (fn: (s: GameState) => void) => void;
  onExit: () => void;
  /** leave before casting; the torch is refunded */
  onCancel: () => void;
}

type Phase = 'ready' | 'waiting' | 'hooked' | 'reeling' | 'done';

const HOOK_REVEAL_MS = 1100;
const SUB_STEP_S = 1 / 60;
const MAX_FRAME_S = 0.25;

/** Hold to lift the catch bar; keep the fish inside it until the line is full. */
export const Fishing = ({ act, onExit, onCancel }: Props) => {
  const [phase, setPhase] = useState<Phase>('ready');
  const [fish, setFish] = useState<FishDef | null>(null);
  const [reel, setReel] = useState<Reel | null>(null);
  const [payout, setPayout] = useState<Payout | null>(null);
  const [lost, setLost] = useState(false);
  const fishRef = useRef<FishDef | null>(null);
  const reelRef = useRef<Reel | null>(null);
  const holding = useRef(false);
  const settled = useRef(false);

  // leaving after the cast counts as the fish getting away
  useEffect(
    () => () => {
      if (!settled.current && fishRef.current) {
        const f = fishRef.current;
        act((s) => void loseFish(s, f));
      }
    },
    [act],
  );

  const finish = (caught: boolean) => {
    const f = fishRef.current;
    if (!f || settled.current) return;
    settled.current = true;
    let out: Payout | null = null;
    act((s) => {
      out = caught ? landFish(s, f) : loseFish(s, f);
    });
    setLost(!caught);
    setPayout(out);
    setPhase('done');
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const cast = () => {
    const f = hookFish();
    fishRef.current = f;
    setFish(f);
    setPhase('waiting');
  };

  // the bobber sits, then something bites and shows itself
  useEffect(() => {
    if (phase === 'waiting') {
      const id = setTimeout(() => setPhase('hooked'), 900 + Math.random() * 1400);
      return () => clearTimeout(id);
    }
    if (phase === 'hooked') {
      const id = setTimeout(() => {
        const r = newReel(fishRef.current!);
        reelRef.current = r;
        holding.current = false;
        setReel(r);
        setPhase('reeling');
      }, HOOK_REVEAL_MS);
      return () => clearTimeout(id);
    }
  }, [phase]);

  // the reel loop
  useEffect(() => {
    if (phase !== 'reeling') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      // fixed sub-steps keep the fight real-time at low frame rates; a long stall (tab hidden) is capped
      let dt = Math.min((now - last) / 1000, MAX_FRAME_S);
      last = now;
      let r = reelRef.current!;
      while (dt > 0 && r.state === 'reeling') {
        r = stepReel(r, Math.min(dt, SUB_STEP_S), holding.current);
        dt -= SUB_STEP_S;
      }
      reelRef.current = r;
      setReel(r);
      if (r.state !== 'reeling') {
        finishRef.current(r.state === 'caught');
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  // keyboard: hold Space (or Enter) to reel
  useEffect(() => {
    if (phase !== 'reeling') return;
    const isReelKey = (e: KeyboardEvent) => e.code === 'Space' || e.key === 'Enter';
    const down = (e: KeyboardEvent) => {
      if (!isReelKey(e)) return;
      e.preventDefault();
      holding.current = true;
    };
    const up = (e: KeyboardEvent) => {
      if (!isReelKey(e)) return;
      e.preventDefault();
      holding.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [phase]);

  if (payout) return <RewardCard payout={payout} lost={lost} onDone={onExit} />;

  const tuning = fish ? FISH_TUNING[fish.rarity] : null;
  const press = (on: boolean) => (e: React.PointerEvent<HTMLElement>) => {
    if (phase !== 'reeling') return;
    if (on) e.currentTarget.setPointerCapture?.(e.pointerId);
    holding.current = on;
  };

  return (
    <div className="mg mg-fish">
      {phase === 'ready' && (
        <button type="button" className="link-btn mg-back" onClick={onCancel}>
          Back (keeps your torch)
        </button>
      )}

      <div className="fish-head">
        {fish && phase !== 'waiting' ? (
          <p className={`fish-name t-${fish.rarity}`} key={fish.id}>
            <Icon name="fish" size={20} />
            {fish.name}
            <span className="fish-rarity">{RARITY_LABEL[fish.rarity]}</span>
          </p>
        ) : (
          <p className="fish-name t-muted">{phase === 'waiting' ? 'Waiting for a bite…' : 'The underlake is still.'}</p>
        )}
      </div>

      <div
        className={`pond ${phase === 'reeling' ? 'live' : ''}`}
        role={phase === 'reeling' ? 'button' : undefined}
        aria-label={phase === 'reeling' ? 'Hold to raise the catch bar' : undefined}
        onPointerDown={press(true)}
        onPointerUp={press(false)}
        onPointerCancel={press(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="water">
          {phase === 'reeling' && reel && tuning ? (
            <>
              <span
                className={`catch-bar ${reel.inside ? 'on' : ''}`}
                style={{ bottom: `${reel.barY * 100}%`, height: `${tuning.bar * 100}%` }}
              />
              <span className={`pond-fish t-${reel.fish.rarity}`} style={{ bottom: `${reel.fishY * 100}%` }}>
                <Icon name="fish" size={28} />
              </span>
            </>
          ) : (
            <span className={`bobber ${phase === 'hooked' ? 'bite' : phase === 'waiting' ? 'bob' : ''}`} />
          )}
        </div>
        <div className="line-meter" aria-label="Catch progress">
          <span
            className={`line-fill ${reel && !reel.inside ? 'slipping' : ''}`}
            style={{ height: `${(reel?.progress ?? 0) * 100}%` }}
          />
        </div>
      </div>

      {phase === 'ready' ? (
        <>
          <p className="mg-status">Cast your line. When something bites, hold to lift the bar and keep the fish inside it.</p>
          <Button variant="primary" onClick={cast}>
            Cast line
          </Button>
        </>
      ) : (
        <p className="mg-status">
          {phase === 'waiting'
            ? 'The bobber drifts.'
            : phase === 'hooked'
              ? 'A bite! Get ready to hold.'
              : reel?.inside
                ? 'Reeling in. Keep it in the bar.'
                : 'It’s pulling away!'}
        </p>
      )}
    </div>
  );
};
