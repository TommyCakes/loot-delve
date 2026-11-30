import { useEffect, useState } from 'react';

/** The desktop layout breakpoint; keep in sync with the @media (min-width: 1024px) blocks in the CSS. */
export const WIDE_QUERY = '(min-width: 1024px)';

/** True while the window is wide enough for the desktop layout. */
export const useWide = () => {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(WIDE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
};
