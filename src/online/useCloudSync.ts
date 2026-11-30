import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../game/types';
import { startCloudSync, type CloudController, type CloudCopy, type CloudStatus } from './cloudSave';

/** Runs cloud sync for the app's lifetime; exposes its status and any pending choice. */
export const useCloudSync = (getState: () => GameState, replaceState: (s: GameState) => void) => {
  const [status, setStatus] = useState<CloudStatus>({ kind: 'off' });
  const [choice, setChoice] = useState<CloudCopy | null>(null);
  const ctrl = useRef<CloudController | null>(null);

  useEffect(() => {
    const c = startCloudSync({ getState, replaceState, onStatus: setStatus, onChoice: setChoice });
    ctrl.current = c;
    // upload when the player leaves the app, like the local save
    const onHide = () => document.visibilityState === 'hidden' && c.flush();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      c.stop();
    };
  }, [getState, replaceState]);

  return {
    status,
    choice,
    resolve: (keep: 'cloud' | 'device') => ctrl.current?.resolve(keep),
    syncNow: () => ctrl.current?.flush(),
  };
};
