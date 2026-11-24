import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { allocateNode, respecTree } from '../game/engine';
import { describeEffects } from '../game/heroes';
import {
  CLASSES,
  NODE_BY_ID,
  OUTER_RADIUS,
  ROOT,
  TREE_EDGES,
  TREE_NODES,
  allocatedSet,
  canAllocate,
  classPoints,
  isReachable,
  passivePoints,
  respecCost,
  treeEffects,
  type NodeClass,
  type NodeKind,
} from '../game/tree';
import type { GameState } from '../game/types';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const LABEL_R = OUTER_RADIUS + 48; // branch labels sit outside the keystones
const CANVAS = Math.ceil((LABEL_R + 70) * 2); // px; scrolls on small screens
const HALF = CANVAS / 2;

const RADIUS: Record<NodeKind, number> = { root: 16, small: 12, notable: 19, keystone: 24 };

const KIND_LABEL: Record<NodeKind, string> = {
  root: 'start',
  small: 'passive',
  notable: 'notable',
  keystone: 'keystone',
};

const classLabel = (cls: NodeClass) =>
  cls === 'root' ? 'Start' : cls === 'hybrid' ? 'Hybrid' : CLASSES.find((c) => c.id === cls)!.name;

const classVar = (cls: NodeClass) => (cls === 'root' ? 'var(--text)' : `var(--c-${cls})`);

export const TreeView = ({ state, act }: Props) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const have = allocatedSet(state);
  const points = passivePoints(state);
  const cost = respecCost(state);
  const selected = selectedId ? NODE_BY_ID[selectedId] : null;
  const selectedClass = selected ? CLASSES.find((c) => c.id === selected.cls) : undefined;

  // the whole wheel fits the screen; a tap zooms in on that spot
  const [fit, setFit] = useState(true);
  const zoomAt = useRef<{ x: number; y: number } | null>(null);

  // after zooming in, scroll to the tapped point (or the start node)
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || fit) return;
    const at = zoomAt.current ?? { x: 0, y: 0 };
    zoomAt.current = null;
    el.scrollLeft = at.x + HALF - el.clientWidth / 2;
    el.scrollTop = at.y + HALF - el.clientHeight / 2;
  }, [fit]);

  // Drag to pan with a mouse or pen (fingers already scroll natively). A drag that
  // moved more than a few pixels swallows the click, so it never picks a node.
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (fit || !el || e.pointerType === 'touch' || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = scrollRef.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) > 4) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) {
      el.scrollLeft = d.left - dx;
      el.scrollTop = d.top - dy;
    }
  };
  const endDrag = () => {
    if (drag.current?.moved) swallowClick.current = true;
    drag.current = null;
    setDragging(false);
  };
  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    e.stopPropagation();
    e.preventDefault();
  };

  const zoomTo = (e: MouseEvent<SVGSVGElement>) => {
    if (!fit) return;
    const svg = e.currentTarget;
    const m = svg.getScreenCTM();
    if (m) {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      zoomAt.current = { x: p.x, y: p.y };
    }
    setFit(false);
  };

  const totals = describeEffects(treeEffects(state));
  const spread = Object.entries(classPoints(state))
    .sort((a, b) => b[1] - a[1])
    .map(([cls, n]) => `${classLabel(cls as NodeClass)} ${n}`)
    .join(' · ');

  return (
    <div className="view tree">
      <div className="row-between">
        <span className={`pill ${points > 0 ? 'pill-act' : ''}`}>
          {points} passive point{points === 1 ? '' : 's'}
        </span>
        <Button
          size="sm"
          disabled={state.tree.length === 0 || state.hero.gold < cost}
          onClick={() => {
            if (window.confirm(`Reset the passive tree for ${cost.toLocaleString()} gold?`)) act(respecTree);
          }}
        >
          <Icon name="reset" size={16} />
          Reset <Icon name="coin" size={14} className="t-gold" />
          {cost.toLocaleString()}
        </Button>
      </div>

      <div className="tree-frame">
        <div
          className={`tree-scroll ${fit ? 'fit' : ''} ${dragging ? 'dragging' : ''}`}
          ref={scrollRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
        >
          <svg
            {...(fit ? {} : { width: CANVAS, height: CANVAS })}
            viewBox={`${-HALF} ${-HALF} ${CANVAS} ${CANVAS}`}
            aria-label={fit ? 'Passive tree, whole wheel. Tap to zoom in.' : 'Passive tree'}
            onClick={zoomTo}
          >
            {/* carved rings behind the wheel, matching the Fight screen's scrying circle */}
            <g className="tree-carving" aria-hidden>
              <circle r={OUTER_RADIUS + 28} className="carve-bed" />
              <circle r={OUTER_RADIUS + 28} className="carve-line" />
              <circle r={215} className="carve-mid" />
              <circle r={80} className="carve-mid" />
              {Array.from({ length: 96 }, (_, i) => {
                const t = (i / 96) * Math.PI * 2;
                const r0 = OUTER_RADIUS + 78;
                const r1 = r0 + (i % 6 === 0 ? 14 : 8);
                return (
                  <line
                    key={i}
                    x1={r0 * Math.cos(t)}
                    y1={r0 * Math.sin(t)}
                    x2={r1 * Math.cos(t)}
                    y2={r1 * Math.sin(t)}
                    className={i % 6 === 0 ? 'long' : ''}
                  />
                );
              })}
            </g>
            {CLASSES.map((c) => {
              const a = (c.angle * Math.PI) / 180;
              const x = LABEL_R * Math.cos(a);
              const y = LABEL_R * Math.sin(a);
              // lettered along the ring like a dial; the lower half turns so none reads upside down
              const rot = c.angle > 0 && c.angle < 180 ? c.angle - 90 : c.angle + 90;
              return (
                <text
                  key={c.id}
                  className="branch-label"
                  style={{ '--cls': classVar(c.id) } as CSSProperties}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${rot} ${x} ${y})`}
                >
                  {c.name.toUpperCase()}
                </text>
              );
            })}

            {TREE_EDGES.map(([a, b]) => {
              const na = NODE_BY_ID[a];
              const nb = NODE_BY_ID[b];
              const on = have.has(a) && have.has(b);
              const cls = na.cls === 'root' || na.cls === 'hybrid' ? nb.cls : na.cls;
              return (
                <line
                  key={`${a}-${b}`}
                  x1={na.x}
                  y1={na.y}
                  x2={nb.x}
                  y2={nb.y}
                  className={`edge ${on ? 'on' : ''}`}
                  style={{ '--cls': classVar(cls) } as CSSProperties}
                />
              );
            })}

            {TREE_NODES.map((n) => {
              const allocated = have.has(n.id);
              const reachable = !allocated && isReachable(state, n.id);
              const status = allocated ? 'allocated' : reachable ? 'reachable' : 'locked';
              return (
                <g
                  key={n.id}
                  className={`node ${status} k-${n.kind}`}
                  style={{ '--cls': classVar(n.cls) } as CSSProperties}
                  transform={`translate(${n.x} ${n.y})`}
                  role="button"
                  tabIndex={reachable || allocated ? 0 : -1}
                  aria-label={`${n.name}, ${classLabel(n.cls)} ${KIND_LABEL[n.kind]}, ${status}`}
                  onClick={() => {
                    if (!fit) setSelectedId(n.id); // in the whole-wheel view a tap zooms in instead
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(n.id);
                    }
                  }}
                >
                  <circle r={Math.max(22, RADIUS[n.kind] + 6)} className="hit" />
                  <circle r={RADIUS[n.kind]} className="dot" />
                  {(n.kind === 'notable' || n.kind === 'keystone') && (
                    <text y={RADIUS[n.kind] + 14} textAnchor="middle" className="node-label">
                      {n.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        <button
          type="button"
          className="tree-zoom"
          onClick={() => setFit((f) => !f)}
          aria-label={fit ? 'Zoom in on the start' : 'Show the whole tree'}
        >
          <Icon name={fit ? 'zoom-in' : 'zoom-out'} size={20} />
        </button>
      </div>
      <p className="t-caption t-muted tree-hint">
        {fit
          ? 'Tap anywhere on the wheel to zoom in there. Pulsing nodes can be taken.'
          : 'Drag to pan. Tap a node to see it. Pulsing nodes can be taken.'}
      </p>

      <h2 className="section-title">Tree bonuses</h2>
      {spread && <p className="t-caption t-muted">Build: {spread}</p>}
      {totals.length === 0 ? (
        <p className="t-muted">Nothing allocated yet. You get one passive point per level.</p>
      ) : (
        <ul className="stat-list card">
          {totals.map((line) => (
            <li key={line}>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <Sheet
          title={selected.name}
          subtitle={
            <>
              {classLabel(selected.cls)} {KIND_LABEL[selected.kind]}
              {selectedClass && <> · {selectedClass.blurb}</>}
            </>
          }
          accent={classVar(selected.cls)}
          onClose={() => setSelectedId(null)}
          actions={
            have.has(selected.id) ? (
              <Button onClick={() => setSelectedId(null)}>{selected.id === ROOT ? 'Close' : 'Allocated'}</Button>
            ) : (
              <>
                <Button onClick={() => setSelectedId(null)}>Close</Button>
                <Button
                  variant="primary"
                  disabled={!canAllocate(state, selected.id)}
                  onClick={() => {
                    act((s) => allocateNode(s, selected.id));
                    setSelectedId(null);
                  }}
                >
                  {!isReachable(state, selected.id) ? 'Not connected yet' : points <= 0 ? 'No points left' : 'Allocate'}
                </Button>
              </>
            )
          }
        >
          {selected.id === ROOT ? (
            <p className="t-muted">
              Every build starts here. Head toward any class, and use the hybrid nodes between neighbours to mix two.
            </p>
          ) : (
            <ul className="stat-list">
              {describeEffects(selected.effects).map((line) => (
                <li key={line} className={line.startsWith('-') ? 'penalty' : 'affix'}>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}
    </div>
  );
};
