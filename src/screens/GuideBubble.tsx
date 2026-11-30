import { useState } from 'react';
import { GUIDE_NAME, GUIDE_SPRITE, markTip, skipGuide, type Tip } from '../game/tips';
import type { GameState } from '../game/types';
import { Button } from '../ui/primitives';
import { Sprite } from '../ui/Sprite';

interface Props {
  tip: Tip;
  act: (fn: (s: GameState) => void) => void;
}

/** Ithra, the voice in the ring: one tip at a time, docked above the tab bar. Never blocks play. */
export const GuideBubble = (props: Props) => <Bubble key={props.tip.id} {...props} />;

const Bubble = ({ tip, act }: Props) => {
  const [line, setLine] = useState(0); // keyed by tip id, so a new tip starts at its first line
  const last = line >= tip.lines.length - 1;
  return (
    <aside className="guide card" aria-label={`${GUIDE_NAME} says`}>
      <Sprite src={GUIDE_SPRITE} label={GUIDE_NAME} size={44} />
      <div className="guide-body">
        <h2 className="guide-name">{GUIDE_NAME}</h2>
        <p className="guide-line" aria-live="polite">
          {tip.lines[line]}
        </p>
        <div className="guide-foot">
          {tip.lines.length > 1 && (
            <span className="guide-dots" aria-label={`${line + 1} of ${tip.lines.length}`}>
              {tip.lines.map((_, i) => (
                <span key={i} className={i === line ? 'on' : ''} />
              ))}
            </span>
          )}
          <button type="button" className="link-button guide-skip" onClick={() => act(skipGuide)}>
            Skip guide
          </button>
          <Button size="sm" onClick={() => (last ? act((s) => markTip(s, tip.id)) : setLine(line + 1))}>
            {last ? 'Got it' : 'Next'}
          </Button>
        </div>
      </div>
    </aside>
  );
};
