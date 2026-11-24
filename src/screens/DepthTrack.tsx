import { FLOORS_PER_THEME, floorTheme } from '../game/monsters';
import { FLOORS_PER_TIER } from '../game/tiers';

// The tier's 100 floors as a carved arc: five theme bands of 20 floors, filled up to
// the best floor reached, a bone needle on the floor being fought and a carved gate
// at floor 100. It bows the same way as the scrying circle under it.

const W = 264;
const H = 50;
const CX = W / 2;
const R = 560; // a shallow slice of a large circle
const CY = 16 + R; // top of the arc sits at y = 16
const SPAN = 0.212; // half the arc's angle (radians)
const GOAL = 0.018; // angle kept at the end for the floor-100 gate
const BAND_GAP = 0.012;
const BANDS = FLOORS_PER_TIER / FLOORS_PER_THEME;

const pt = (a: number, r = R) => [CX + r * Math.sin(a), CY - r * Math.cos(a)] as const;
const f1 = (n: number) => n.toFixed(1);
const arc = (a0: number, a1: number, r = R) => {
  const [x0, y0] = pt(a0, r);
  const [x1, y1] = pt(a1, r);
  return `M${f1(x0)} ${f1(y0)}A${r} ${r} 0 0 1 ${f1(x1)} ${f1(y1)}`;
};

const A0 = -SPAN;
const A1 = SPAN - GOAL * 2; // floors end here; the gate sits beyond
/** Angle at a share (0-1) of the floors. */
const at = (share: number) => A0 + (A1 - A0) * share;
const floorAngle = (floor: number) => at((floor - 0.5) / FLOORS_PER_TIER);

export const THEME_BANDS = Array.from({ length: BANDS }, (_, i) => ({
  name: floorTheme(i * FLOORS_PER_THEME + 1),
  from: i * FLOORS_PER_THEME + 1,
  to: (i + 1) * FLOORS_PER_THEME,
}));

interface Props {
  floor: number;
  best: number;
}

export const DepthTrack = ({ floor, best }: Props) => {
  const band = Math.min(BANDS - 1, Math.floor((floor - 1) / FLOORS_PER_THEME));
  const cleared = best >= FLOORS_PER_TIER;
  const [nx, ny] = pt(floorAngle(floor));
  const [gx, gy] = pt(SPAN - GOAL);
  const needle = floorAngle(floor);
  const [tx, ty] = pt(needle, R + 13);
  const [bx0, by0] = pt(floorAngle(best), R - 5);
  const [bx1, by1] = pt(floorAngle(best), R + 5);

  // the current band's name, under its stretch of the arc, kept inside the frame
  const mid = at((band + 0.5) / BANDS);
  const [lx, ly] = pt(mid, R - 17);
  const anchor = band === 0 ? 'start' : band === BANDS - 1 ? 'end' : 'middle';
  const labelX = band === 0 ? pt(at(0), R - 17)[0] : band === BANDS - 1 ? pt(at(1), R - 17)[0] : lx;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="depth-track"
      role="img"
      aria-label={`Floor ${floor} of ${FLOORS_PER_TIER}, best ${best}. ${THEME_BANDS[band].name}, floors ${THEME_BANDS[band].from} to ${THEME_BANDS[band].to}.`}
    >
      {/* rune ticks: one per floor, long every tenth */}
      <g className="dt-runes">
        {Array.from({ length: FLOORS_PER_TIER }, (_, i) => {
          const a = floorAngle(i + 1);
          const long = (i + 1) % 10 === 0;
          const [x0, y0] = pt(a, R + 5);
          const [x1, y1] = pt(a, R + (long ? 10 : 7.5));
          return <line key={i} x1={f1(x0)} y1={f1(y0)} x2={f1(x1)} y2={f1(y1)} className={long ? 'long' : ''} />;
        })}
      </g>
      {/* theme bands: carved bed, then the reached stretch */}
      {THEME_BANDS.map((b, i) => {
        const a0 = at(i / BANDS) + BAND_GAP / 2;
        const a1 = at((i + 1) / BANDS) - BAND_GAP / 2;
        const reach = Math.min(a1, at(Math.min(best, FLOORS_PER_TIER) / FLOORS_PER_TIER));
        return (
          <g key={b.from} className={i === band ? 'dt-band here' : 'dt-band'}>
            <path d={arc(a0, a1)} className="dt-bed" />
            {reach > a0 && <path d={arc(a0, reach)} className="dt-reached" />}
          </g>
        );
      })}
      {/* best floor, when ahead of the needle */}
      {best > floor && <line x1={f1(bx0)} y1={f1(by0)} x2={f1(bx1)} y2={f1(by1)} className="dt-best" />}
      {/* floor 100: the gate to the next tier */}
      <circle cx={f1(gx)} cy={f1(gy)} r={5.5} className={cleared ? 'dt-gate open' : 'dt-gate'} />
      <circle cx={f1(gx)} cy={f1(gy)} r={1.8} className="dt-gate-eye" />
      {/* the floor being fought */}
      <line x1={f1(nx)} y1={f1(ny)} x2={f1(tx)} y2={f1(ty)} className="dt-needle" />
      <path
        d={`M${f1(nx)} ${f1(ny - 5.5)}l4 5.5l-4 5.5l-4 -5.5z`}
        transform={`rotate(${f1((needle * 180) / Math.PI)} ${f1(nx)} ${f1(ny)})`}
        className="dt-pip"
      />
      <text x={f1(labelX)} y={f1(ly)} textAnchor={anchor} className="dt-label">
        {THEME_BANDS[band].name}
      </text>
      <text x={f1(gx)} y={f1(gy - 9)} textAnchor="middle" className="dt-goal">
        {FLOORS_PER_TIER}
      </text>
    </svg>
  );
};
