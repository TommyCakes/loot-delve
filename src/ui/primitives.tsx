import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Rarity } from '../game/types';
import { Icon } from './Icon';

// ---------- Button ----------

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'default' | 'danger';
  size?: 'md' | 'sm';
}

/** Sturdy, tactile button. One primary per view or sheet (The One Torch Rule). */
export const Button = ({ variant = 'default', size = 'md', className, ...rest }: ButtonProps) => (
  <button type="button" className={`btn btn-${variant} btn-${size} ${className ?? ''}`} {...rest} />
);

// ---------- Currency ----------

/** Gold is always Coin Gold; gems are always Gem Cyan. */
export const Gold = ({ value, className }: { value: number; className?: string }) => (
  <span className={`currency t-gold ${className ?? ''}`}>
    <Icon name="coin" size={14} />
    <span>{value.toLocaleString()}</span>
    <span className="visually-hidden"> gold</span>
  </span>
);

export const Gems = ({ value, className }: { value: number; className?: string }) => (
  <span className={`currency t-gem ${className ?? ''}`}>
    <Icon name="gem" size={14} />
    <span>{value.toLocaleString()}</span>
    <span className="visually-hidden"> gems</span>
  </span>
);

// ---------- Stars ----------

export const Stars = ({ count, size = 12 }: { count: number; size?: number }) => (
  <span className="stars" aria-label={`${count} star${count === 1 ? '' : 's'}`} role="img">
    {Array.from({ length: count }, (_, i) => (
      <Icon key={i} name="star" size={size} />
    ))}
  </span>
);

// ---------- Tag ----------

export const Tag = ({ tone, children }: { tone: 'risk' | 'auto' | 'new' | 'active'; children: ReactNode }) => (
  <span className={`tag tag-${tone}`}>{children}</span>
);

// ---------- Compare (item score delta) ----------

export const Delta = ({ value }: { value: number }) => {
  if (value === 0) return <span className="delta t-muted">=</span>;
  const up = value > 0;
  return (
    <span className={`delta ${up ? 't-mend' : 't-warn'}`}>
      <Icon name={up ? 'caret-up' : 'caret-down'} size={14} label={up ? 'Better' : 'Worse'} />
      {Math.abs(value)}
    </span>
  );
};

// ---------- Rarity text ----------

export const RarityText = ({ rarity, children }: { rarity: Rarity; children: ReactNode }) => (
  <span className={`t-${rarity}`}>{children}</span>
);
