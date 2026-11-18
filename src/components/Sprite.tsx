import { useState } from 'react';
import type { Rarity } from '../game/types';

interface Props {
  /** Path under /public, e.g. "sprites/items/sword.png". Optional. */
  src?: string;
  /** Used for the fallback and as alt text. */
  label: string;
  rarity?: Rarity;
  size?: number;
  /** Smooth scaling for painted/resampled art (e.g. portraits). Default is crisp pixel art. */
  smooth?: boolean;
}

/**
 * Shows a static sprite if one is set and loads; otherwise a framed text
 * fallback. Add art later by setting `sprite` on a definition, no UI changes.
 */
export const Sprite = ({ src, label, rarity, size = 48, smooth = false }: Props) => {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = src && failed !== src;
  const initials = label
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

  return (
    <div
      className={`sprite ${rarity ? `r-${rarity}` : ''} ${smooth ? 'smooth' : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-label={label}
      role="img"
    >
      {showImage ? (
        <img src={`${import.meta.env.BASE_URL}${src}`} alt={label} onError={() => setFailed(src)} />
      ) : (
        <span>{initials || label[0]}</span>
      )}
    </div>
  );
};
