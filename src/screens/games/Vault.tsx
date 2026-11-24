import { useEffect, useRef, useState } from 'react';
import { VAULT_PINS, VAULT_SPEED, VAULT_ZONE, jamVault, openVault, vaultRarity, type Payout } from '../../game/arcade';
import type { GameState } from '../../game/types';
import { RARITY_LABEL } from '../../ui/labels';
import { Button } from '../../ui/primitives';
import { RewardCard } from './RewardCard';

interface Props {
  act: (fn: (s: GameState) => void) => void;
  onExit: () => void;
  /** leave before risking anything; the torch is refunded */
  onCancel: () => void;
}

type Phase = 'picking' | 'choose' | 'done';

/** Skill + push-your-luck: each pin lifts the chest a rarity; open it or risk the next pin. */
export const Vault = ({ act, onExit, onCancel }: Props) => {
  const [pins, setPins] = useState(0);
  const [phase, setPhase] = useState<Phase>('picking');
  const [pos, setPos] = useState(0);
  const [zoneStart, setZoneStart] = useState(() => 0.15 + Math.random() * 0.55);
  const [payout, setPayout] = useState<Payout | null>(null);
  const [lost, setLost] = useState(false);
  const [flash, setFlash] = useState(0);
  const posRef = useRef(0);
  const dirRef = useRef(1);
  const settled = useRef(false);
  const pinsRef = useRef(0);
  useEffect(() => {
    pinsRef.current = pins;
  }, [pins]);

  // leaving mid-run counts as a jam, so a torch is never wasted for nothing
  useEffect(
    () => () => {
      if (!settled.current && pinsRef.current > 0) act((s) => void jamVault(s, pinsRef.current));
    },
    [act],
  );

  useEffect(() => {
    if (phase !== 'picking') return;
    let raf = 0;
    let last = performance.now();
    const speed = VAULT_SPEED[Math.min(pins, VAULT_PINS - 1)];
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let p = posRef.current + dirRef.current * speed * dt;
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
  }, [phase, pins]);

  const zone = VAULT_ZONE[Math.min(pins, VAULT_PINS - 1)];
  const rarity = vaultRarity(pins);

  const finish = (fn: (s: GameState) => Payout, wasLost: boolean) => {
    settled.current = true;
    let out: Payout | null = null;
    act((s) => {
      out = fn(s);
    });
    setLost(wasLost);
    setPayout(out);
    setPhase('done');
  };

  const tap = () => {
    if (phase !== 'picking') return;
    const p = posRef.current;
    if (p >= zoneStart && p <= zoneStart + zone) {
      const next = pins + 1;
      setPins(next);
      setFlash((n) => n + 1);
      if (next >= VAULT_PINS) {
        finish((s) => openVault(s, next), false);
      } else {
        setPhase('choose');
        setZoneStart(0.1 + Math.random() * (0.8 - VAULT_ZONE[next]));
      }
    } else {
      finish((s) => jamVault(s, pins), true);
    }
  };

  if (payout) return <RewardCard payout={payout} lost={lost} onDone={onExit} />;

  return (
    <div className="mg mg-vault">
      {pins === 0 && phase === 'picking' && (
        <button type="button" className="link-btn mg-back" onClick={onCancel}>
          Back (keeps your torch)
        </button>
      )}
      <div className={`chest r-${rarity}`} key={flash}>
        <span className="chest-lid" />
        <span className="chest-body" />
        <span className="chest-label">{RARITY_LABEL[rarity]} chest</span>
      </div>

      <div className="pins" aria-label={`${pins} of ${VAULT_PINS} pins set`}>
        {Array.from({ length: VAULT_PINS }, (_, i) => (
          <span
            key={i}
            className={`pin ${i < pins ? `set r-${vaultRarity(i + 1)}` : ''} ${i === pins && phase === 'picking' ? 'current' : ''}`}
          />
        ))}
      </div>

      {phase === 'picking' ? (
        <>
          <button type="button" className="lock-track" onClick={tap} aria-label="Tap to set the pin">
            <span className="lock-zone" style={{ left: `${zoneStart * 100}%`, width: `${zone * 100}%` }} />
            <span className="lock-needle" style={{ left: `${pos * 100}%` }} />
          </button>
          <p className="mg-status">
            {pins === 0
              ? 'Tap the track while the needle is inside the marked window.'
              : `Pin ${pins + 1}: faster and narrower. Set it to reach ${RARITY_LABEL[vaultRarity(pins + 1)]}.`}
          </p>
        </>
      ) : (
        <>
          <p className="mg-status">
            Click! The chest is now <span className={`t-${rarity}`}>{RARITY_LABEL[rarity]}</span>. Open it, or risk
            the next pin for <span className={`t-${vaultRarity(pins + 1)}`}>{RARITY_LABEL[vaultRarity(pins + 1)]}</span>?
          </p>
          <div className="descent-actions">
            <Button onClick={() => finish((s) => openVault(s, pins), false)}>Open {RARITY_LABEL[rarity]}</Button>
            <Button variant="primary" onClick={() => setPhase('picking')}>
              Pick next pin
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
