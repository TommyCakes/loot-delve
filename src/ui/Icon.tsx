import type { ReactElement } from 'react';

// Authored icon set: 24px grid, 1.75 stroke, round caps and joins, currentColor.
// Filled glyphs (coin, gem, star, carets) use the same silhouettes at small sizes.

export type IconName =
  | 'sword'
  | 'shield'
  | 'hammer'
  | 'ingot'
  | 'dust'
  | 'sparkles'
  | 'crown'
  | 'scroll'
  | 'coin'
  | 'gem'
  | 'star'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'caret-up'
  | 'caret-down'
  | 'egg'
  | 'reset'
  | 'flame'
  | 'dice'
  | 'shard'
  | 'fast'
  | 'wrench'
  | 'skull'
  | 'fish'
  | 'bag'
  | 'shop'
  | 'wheel'
  | 'shaft'
  | 'lock'
  | 'key'
  | 'zoom-in'
  | 'zoom-out';

const PATHS: Record<IconName, ReactElement> = {
  wheel: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 3.5V10M12 14v6.5M3.5 12H10M14 12h6.5M6 6l4.6 4.6M13.4 13.4 18 18M18 6l-4.6 4.6M10.6 13.4 6 18" />
    </>
  ),
  'zoom-in': (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5M10.5 7.5v6M7.5 10.5h6" />
    </>
  ),
  'zoom-out': (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5M7.5 10.5h6" />
    </>
  ),
  shaft: <path d="M8 3.5v17M16 3.5v17M8 7.5h8M8 12h8M8 16.5h8" />,
  key: (
    <>
      <circle cx="7.5" cy="12" r="3.5" />
      <path d="M11 12h9.5M17.5 12v3M20.5 12v2.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5V17" />
    </>
  ),
  sword: (
    <>
      {/* blade from a squared tip down to the guard, crossguard, grip, pommel */}
      <path d="M20 4v3l-9.5 9.5-3-3L17 4h3Z" />
      <path d="m6 12 6 6" />
      <path d="m8 16-3 3" />
      <circle cx="4.2" cy="19.8" r="1.1" />
    </>
  ),
  shield: <path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6l-7-2.5Z" />,
  hammer: (
    <>
      <path d="M13 6.5 17.5 11l3-3L16 3.5l-3 3Z" />
      <path d="m14.5 9.5-10 10" />
      <path d="M11.5 5.5 14 3" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5 13.6 9l5.4 1.5-5.4 1.6L12 17.5l-1.6-5.4L5 10.5 10.4 9 12 3.5Z" />
      <path d="M18.5 15.5 19 17.5l2 .5-2 .6-.5 1.9-.6-1.9-1.9-.6 1.9-.5.6-2Z" />
    </>
  ),
  crown: (
    <>
      <path d="m4 8 4 4 4-6.5L16 12l4-4-1.5 10h-13L4 8Z" />
      <path d="M6 20.5h12" />
    </>
  ),
  scroll: (
    <>
      <path d="M7 4.5h10.5a2 2 0 0 1 2 2V8H15" />
      <path d="M15 8v9.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V16H13" />
      <path d="M7 4.5a2 2 0 0 0-2 2V16" />
      <path d="M9 9h3.5M9 12.5h3.5" />
    </>
  ),
  ingot: <path d="M7 9h10l3 7H4l3-7Z" />,
  dust: (
    <>
      <circle cx="8" cy="15" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="13" cy="18" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="13.5" r="1.4" fill="currentColor" stroke="none" />
      <path d="M12 4.5 13 8l3.5 1-3.5 1-1 3.5-1-3.5L7.5 9 11 8l1-3.5Z" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="8" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="4.5" fill="none" stroke="rgb(0 0 0 / 0.35)" strokeWidth="1.5" />
    </>
  ),
  gem: (
    <>
      <path d="M7 4.5h10l3.5 5L12 20 3.5 9.5 7 4.5Z" fill="currentColor" stroke="none" />
      <path d="M3.5 9.5h17M9.5 4.5 8 9.5l4 10.5 4-10.5-1.5-5" stroke="rgb(0 0 0 / 0.35)" strokeWidth="1.25" fill="none" />
    </>
  ),
  star: (
    <path
      d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z"
      fill="currentColor"
      stroke="none"
    />
  ),
  'chevron-left': <path d="m14.5 6-6 6 6 6" />,
  'chevron-right': <path d="m9.5 6 6 6-6 6" />,
  'chevron-down': <path d="m6 9.5 6 6 6-6" />,
  'caret-up': <path d="M6 15.5 12 8l6 7.5H6Z" fill="currentColor" stroke="none" />,
  'caret-down': <path d="M6 8.5 12 16l6-7.5H6Z" fill="currentColor" stroke="none" />,
  egg: <path d="M12 3.5c3.6 0 6.5 5.4 6.5 9.6A6.5 6.5 0 0 1 12 20.5a6.5 6.5 0 0 1-6.5-7.4c0-4.2 2.9-9.6 6.5-9.6Z" />,
  reset: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
      <path d="M4.5 4.5V9H9" />
    </>
  ),
  flame: (
    <path
      d="M12 20.5c3.3 0 6-2.4 6-5.8 0-3.7-3-5.6-3.6-9.2-1.8 1.1-2.9 3-2.9 4.9-1-.6-1.6-1.6-1.8-2.9C7.8 9.2 6 11.6 6 14.7c0 3.4 2.7 5.8 6 5.8Z"
      fill="currentColor"
      stroke="none"
    />
  ),
  dice: (
    <>
      <rect x="4.5" y="4.5" width="15" height="15" rx="3" />
      <circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  shard: (
    <>
      <path d="m12 3 5 6.5-5 11.5-5-11.5L12 3Z" fill="currentColor" stroke="none" />
      <path d="m7 9.5 5 1.5 5-1.5M12 11v10" stroke="rgb(0 0 0 / 0.35)" strokeWidth="1.25" fill="none" />
    </>
  ),
  fast: (
    <>
      <path d="m4.5 6.5 6.5 5.5-6.5 5.5v-11Z" fill="currentColor" stroke="none" />
      <path d="m12.5 6.5 6.5 5.5-6.5 5.5v-11Z" fill="currentColor" stroke="none" />
    </>
  ),
  wrench: (
    <path d="M14.8 4.6a4.5 4.5 0 0 0-5.6 5.6l-5 5a1.9 1.9 0 0 0 2.7 2.7l5-5a4.5 4.5 0 0 0 5.6-5.6l-2.7 2.7-2.4-.3-.3-2.4 2.7-2.7Z" />
  ),
  skull: (
    <>
      <path d="M12 3.5c-4.4 0-7.5 3-7.5 7 0 2.4 1.2 4.1 2.8 5.1V19a1.5 1.5 0 0 0 1.5 1.5h6.4a1.5 1.5 0 0 0 1.5-1.5v-3.4c1.6-1 2.8-2.7 2.8-5.1 0-4-3.1-7-7.5-7Z" fill="currentColor" stroke="none" />
      <circle cx="9.3" cy="11" r="1.7" fill="rgb(0 0 0 / 0.6)" stroke="none" />
      <circle cx="14.7" cy="11" r="1.7" fill="rgb(0 0 0 / 0.6)" stroke="none" />
    </>
  ),
  fish: (
    <>
      <path d="M3.5 12c2.6-3.6 5.8-5.5 9.4-5.5 3 0 5.4 1.9 7.1 5.5-1.7 3.6-4.1 5.5-7.1 5.5-3.6 0-6.8-1.9-9.4-5.5Z" />
      <path d="M3.5 12 2 8.5M3.5 12 2 15.5" />
      <circle cx="15.8" cy="11" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  bag: (
    <>
      <path d="M8 8V6.5a4 4 0 0 1 8 0V8" />
      <path d="M5.5 8h13l-1 11.2a1.5 1.5 0 0 1-1.5 1.3H8a1.5 1.5 0 0 1-1.5-1.3L5.5 8Z" />
    </>
  ),
  shop: (
    <>
      <path d="M4 9.5 5.5 4.5h13L20 9.5" />
      <path d="M4 9.5c0 1.4 1.1 2.5 2.7 2.5s2.6-1.1 2.6-2.5c0 1.4 1.1 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1 2.5 2.6 2.5S20 10.9 20 9.5" />
      <path d="M5.5 12v7.5h13V12M10 19.5v-4.5h4v4.5" />
    </>
  ),
};

interface Props {
  name: IconName;
  size?: number;
  className?: string;
  /** Accessible label; omit for decorative icons next to text. */
  label?: string;
}

export const Icon = ({ name, size = 20, className, label }: Props) => (
  <svg
    className={`icon ${className ?? ''}`}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    focusable="false"
  >
    {PATHS[name]}
  </svg>
);
