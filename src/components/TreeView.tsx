import { useLayoutEffect, useRef, useState } from 'react';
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

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const LABEL_R = OUTER_RADIUS + 48; // branch labels sit outside the keystones
const CANVAS = Math.ceil((LABEL_R + 70) * 2); // px; scrolls on small screens
const HALF = CANVAS / 2;

const RADIUS: Record<NodeKind, number> = { root: 16, small: 12, notable: 19, keystone: 24 };

const KIND_LABEL: Record<NodeKind, string> = {
  root: 'Start',
  small: 'Passive',
  notable: 'Notable',
  keystone: 'Keystone',
};

const classLabel = (cls: NodeClass) =>
  cls === 'root' ? 'Start' : cls === 'hybrid' ? 'Hybrid' : CLASSES.find((c) => c.id === cls)!.name;

export const TreeView = ({ state, act }: Props) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const have = allocatedSet(state);
  const points = passivePoints(state);
  const cost = respecCost(state);
  const selected = selectedId ? NODE_BY_ID[selectedId] : null;

  // start centred on the root node
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, []);

  const totals = describeEffects(treeEffects(state));
  const spread = Object.entries(classPoints(state))
    .sort((a, b) => b[1] - a[1])
    .map(([cls, n]) => `${classLabel(cls as NodeClass)} ${n}`)
    .join(' · ');

  return (
    <div className="view tree">
      <div className="row-between">
        <span className="pill">
          {points} passive point{points === 1 ? '' : 's'}
        </span>
        <button
          className="btn small"
          disabled={state.tree.length === 0 || state.hero.gold < cost}
          onClick={() => {
            if (window.confirm(`Reset the passive tree for ${cost.toLocaleString()} gold?`)) act(respecTree);
          }}
        >
          Reset · {cost.toLocaleString()} g
        </button>
      </div>

      <div className="tree-scroll" ref={scrollRef}>
        <svg
          width={CANVAS}
          height={CANVAS}
          viewBox={`${-HALF} ${-HALF} ${CANVAS} ${CANVAS}`}
          role="img"
          aria-label="Passive tree"
        >
          {CLASSES.map((c) => {
            const a = (c.angle * Math.PI) / 180;
            return (
              <text
                key={c.id}
                className={`branch-label c-${c.id}`}
                x={LABEL_R * Math.cos(a)}
                y={LABEL_R * Math.sin(a) + 4}
                textAnchor="middle"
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
                className={`edge ${on ? `on c-${cls}` : ''}`}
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
                className={`node ${status} c-${n.cls} k-${n.kind}`}
                transform={`translate(${n.x} ${n.y})`}
                onClick={() => setSelectedId(n.id)}
              >
                {/* larger invisible hit area for touch */}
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
      <small className="muted tree-hint">Drag to pan. Tap a node to see it. Glowing nodes can be taken.</small>

      <h2>Tree bonuses</h2>
      {spread && <small className="muted">Build: {spread}</small>}
      {totals.length === 0 ? (
        <p className="muted">Nothing allocated yet. You get one point per level.</p>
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
        <div className="sheet-backdrop" onClick={() => setSelectedId(null)}>
          <div className={`sheet node-sheet c-${selected.cls}`} onClick={(e) => e.stopPropagation()} role="dialog">
            <div>
              <strong>{selected.name}</strong>
              <small className="muted">
                {' '}
                · {classLabel(selected.cls)} {KIND_LABEL[selected.kind].toLowerCase()}
              </small>
              {CLASSES.find((c) => c.id === selected.cls) && (
                <p className="muted class-blurb">{CLASSES.find((c) => c.id === selected.cls)!.blurb}</p>
              )}
            </div>
            {selected.id === ROOT ? (
              <p className="muted">
                Every build starts here. Head toward any class, and use the hybrid nodes between
                neighbours to mix two.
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
            <div className="sheet-actions">
              {have.has(selected.id) ? (
                <button className="btn" onClick={() => setSelectedId(null)}>
                  {selected.id === ROOT ? 'Close' : 'Allocated'}
                </button>
              ) : (
                <>
                  <button className="btn" onClick={() => setSelectedId(null)}>
                    Close
                  </button>
                  <button
                    className="btn primary"
                    disabled={!canAllocate(state, selected.id)}
                    onClick={() => {
                      act((s) => allocateNode(s, selected.id));
                      setSelectedId(null);
                    }}
                  >
                    {!isReachable(state, selected.id)
                      ? 'Not connected'
                      : points <= 0
                        ? 'No points'
                        : 'Allocate'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
