import type { CSSProperties } from 'react';
import { Icon, type IconName } from './Icon';

import { prefersReducedMotion } from './motion';

export interface FlingItem {
  icon: IconName;
  tone: 'gold' | 'gem' | 'fragment' | 'item';
  label: string;
}

/**
 * Reward icons that burst from the middle of the screen and fly up to the
 * currency counters in the top bar. Purely decorative.
 */
export const Fling = ({ items }: { items: FlingItem[] }) => {
  if (prefersReducedMotion() || items.length === 0) return null;
  return (
    <div className="fling-layer" aria-hidden>
      {items.flatMap((it, i) =>
        Array.from({ length: 4 }, (_, k) => (
          <span
            key={`${i}-${k}`}
            className={`fling fling-${it.tone}`}
            style={
              {
                '--delay': `${i * 120 + k * 60}ms`,
                '--dx': `${(k - 1.5) * 26 + (i % 2 ? 12 : -12)}px`,
              } as CSSProperties
            }
          >
            <Icon name={it.icon} size={20} />
          </span>
        )),
      )}
    </div>
  );
};
