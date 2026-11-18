import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';

interface Props {
  /** Heading shown at the top and used as the dialog's accessible name. */
  title: ReactNode;
  subtitle?: ReactNode;
  /** Leading visual (usually a Sprite). */
  media?: ReactNode;
  /** Colour of the 3px top edge: a rarity or class colour variable. */
  accent?: string;
  /** Colour for the title text (defaults to the accent). */
  titleColor?: string;
  onClose: () => void;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

const FOCUSABLE = 'button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet dialog. Rises from the bottom over a scrim; Escape or a tap on
 * the scrim closes it; focus is trapped inside and restored on close.
 */
export const Sheet = ({ title, subtitle, media, accent, titleColor, onClose, children, actions, className }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? el)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !el) return;
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  const style = {
    '--sheet-accent': accent ?? 'var(--line)',
    '--sheet-title': titleColor ?? accent ?? 'var(--text)',
  } as CSSProperties;

  return (
    <div className="sheet-scrim" onClick={onClose}>
      <div
        ref={ref}
        className={`sheet ${className ?? ''}`}
        style={style}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet-head">
          {media}
          <div className="sheet-heading">
            <h2 id={titleId} className="sheet-title">
              {title}
            </h2>
            {subtitle && <p className="sheet-sub">{subtitle}</p>}
          </div>
        </header>
        {/* the body scrolls; header and actions stay put */}
        <div className="sheet-body">{children}</div>
        {actions && <div className="sheet-actions">{actions}</div>}
      </div>
    </div>
  );
};
