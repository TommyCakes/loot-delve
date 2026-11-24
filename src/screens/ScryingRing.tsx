import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { CombatEvent, Rarity } from '../game/types';

// The Fight screen's scrying circle: the monster at the centre, the rim as its HP,
// the floor's fights as notches, hits curling in as tracks and loot flaring out.

const SIZE = 320;
const C = SIZE / 2;
const R_RIM = 148; // enemy HP arc
const R_NOTCH = 126; // fights on this floor
const R_INNER = 62; // the centre disc
const TRACK_MS = 760;
const FLARE_MS = 1300;

const polar = (r: number, a: number) => [C + r * Math.sin(a), C - r * Math.cos(a)] as const;

/** An arc from angle a0 to a1 (radians, clockwise from 12 o'clock). */
const arc = (r: number, a0: number, a1: number) => {
  const [x0, y0] = polar(r, a0);
  const [x1, y1] = polar(r, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};

/** Cheap deterministic noise from an id, so a track keeps its shape across renders. */
const rand = (seed: number, salt: number) => {
  const x = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** A curling track from the rim into the centre. */
const inbound = (id: number) => {
  const a = rand(id, 1) * Math.PI * 2;
  const bend = (rand(id, 2) - 0.5) * 1.6;
  const [sx, sy] = polar(R_RIM - 6, a);
  const [cx, cy] = polar(R_NOTCH - 30, a + bend);
  const [ex, ey] = polar(R_INNER - 10 + rand(id, 3) * 14, a + bend * 1.6);
  return `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
};

/** A drop flying out of the circle past the rim. */
const outbound = (id: number) => {
  const a = -0.9 + rand(id, 4) * 1.8; // leaves through the upper half
  const [sx, sy] = polar(R_INNER - 4, a);
  const [cx, cy] = polar(R_NOTCH, a - 0.35);
  const [ex, ey] = polar(R_RIM + 8, a - 0.15);
  return { d: `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`, ex, ey };
};

interface Track {
  id: number;
  kind: CombatEvent['kind'];
  born: number;
}
interface Flare {
  id: number;
  rarity: Rarity;
  born: number;
}

/** Collect items that appear after mount, keep them for `ms`, cap the count. */
function useFresh<T extends { id: number; born: number }>(
  incoming: Omit<T, 'born'>[],
  latestId: number,
  ms: number,
  cap: number,
): T[] {
  const [live, setLive] = useState<T[]>([]);
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (seen.current === null) {
      seen.current = latestId; // nothing from before the screen opened
      return;
    }
    const since = seen.current;
    const fresh = incoming.filter((e) => e.id > since);
    seen.current = Math.max(since, latestId);
    if (fresh.length === 0) return;
    const now = performance.now();
    setLive((ls) => [...ls.filter((l) => now - l.born < ms), ...fresh.map((f) => ({ ...f, born: now }) as T)].slice(-cap));
    // incoming changes identity every tick; latestId is the real trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestId]);
  return live;
}

interface Props {
  hp: number;
  maxHp: number;
  boss: boolean;
  resting: boolean;
  /** fights finished on this floor, and how many a floor has */
  kills: number;
  killsPerFloor: number;
  events: CombatEvent[];
  drops: { id: number; rarity: Rarity }[];
  /** drawn over the whole circle (damage numbers) */
  overlay?: ReactNode;
  children: ReactNode;
}

export const ScryingRing = ({ hp, maxHp, boss, resting, kills, killsPerFloor, events, drops, overlay, children }: Props) => {
  const strikes = events.filter((e) => e.target === 'monster' && e.amount > 0);
  const tracks = useFresh<Track>(strikes, strikes[strikes.length - 1]?.id ?? 0, TRACK_MS, 10);
  const flares = useFresh<Flare>(drops, drops[drops.length - 1]?.id ?? 0, FLARE_MS, 4);

  const share = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  const gap = 0.02;
  const notchSpan = (Math.PI * 2) / killsPerFloor;
  const lastFlare = flares[flares.length - 1];
  const bigFlare = lastFlare && (lastFlare.rarity === 'legendary' || lastFlare.rarity === 'mythic');

  return (
    <div
      className={`ring ${boss ? 'boss' : ''} ${resting ? 'resting' : ''} ${bigFlare ? `flaring r-${lastFlare.rarity}` : ''}`}
      key={bigFlare ? lastFlare.id : undefined}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="ring-svg" aria-hidden>
        {/* carved bed and rune ticks */}
        <circle cx={C} cy={C} r={R_RIM} className="ring-bed" />
        <g className="ring-runes">
          {Array.from({ length: 72 }, (_, i) => {
            const a = (i / 72) * Math.PI * 2;
            const long = i % 6 === 0;
            const [x0, y0] = polar(R_RIM + 9, a);
            const [x1, y1] = polar(R_RIM + (long ? 15 : 12), a);
            return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} className={long ? 'long' : ''} />;
          })}
        </g>
        {/* enemy HP: the rim drains anticlockwise from 12 o'clock */}
        {share >= 0.999 ? (
          <circle cx={C} cy={C} r={R_RIM} className="ring-hp" />
        ) : (
          share > 0 && <path d={arc(R_RIM, 0, Math.max(0.001, share * Math.PI * 2))} className="ring-hp" />
        )}
        {/* fights on this floor */}
        {Array.from({ length: killsPerFloor }, (_, i) => (
          <path
            key={i}
            d={arc(R_NOTCH, i * notchSpan + gap, (i + 1) * notchSpan - gap)}
            className={`ring-notch ${i < kills ? 'done' : ''} ${i === kills ? 'now' : ''}`}
          />
        ))}
        <circle cx={C} cy={C} r={R_INNER + 18} className="ring-inner" />
        <circle cx={C} cy={C} r={R_INNER} className="ring-disc" />

        {tracks.map((t) => (
          <path key={t.id} d={inbound(t.id)} pathLength={1} className={`trace trace-${t.kind}`} />
        ))}
        {flares.map((f) => {
          const { d, ex, ey } = outbound(f.id);
          return (
            <g key={f.id} className={`flare r-${f.rarity}`}>
              <path d={d} pathLength={1} className="flare-path" />
              <circle cx={ex} cy={ey} r={f.rarity === 'common' ? 5 : 8} className="flare-burst" />
            </g>
          );
        })}
      </svg>
      <div className="ring-centre" style={{ '--hp-share': share } as CSSProperties}>
        {children}
      </div>
      {overlay}
    </div>
  );
};
