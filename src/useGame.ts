import { useCallback, useEffect, useRef, useState } from 'react';
import { TICK_SECONDS } from './game/balance';
import { loadGame, resetGame, saveGame, tick } from './game/engine';
import type { GameState } from './game/types';

const AUTOSAVE_MS = 5000;

/**
 * Owns the game state and runs the loop. The engine mutates state in place,
 * so we bump a counter to re-render after each tick or player action.
 */
export const useGame = () => {
  const stateRef = useRef<GameState>(loadGame());
  const [, setVersion] = useState(0);
  const rerender = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let last = performance.now();
    let acc = 0;
    const loop = window.setInterval(() => {
      const now = performance.now();
      // speed scales game time; cap catch-up so a backgrounded tab doesn't run thousands of ticks at once
      const speed = stateRef.current.speed || 1;
      acc += Math.min((now - last) / 1000, 5) * speed;
      last = now;
      while (acc >= TICK_SECONDS) {
        tick(stateRef.current, TICK_SECONDS);
        acc -= TICK_SECONDS;
      }
      rerender();
    }, TICK_SECONDS * 1000);

    const save = () => saveGame(stateRef.current);
    const autosave = window.setInterval(save, AUTOSAVE_MS);
    const onHide = () => document.visibilityState === 'hidden' && save();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', save);

    return () => {
      window.clearInterval(loop);
      window.clearInterval(autosave);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', save);
    };
  }, [rerender]);

  /** Run a player action against the state, then re-render and save. */
  const act = useCallback(
    (fn: (s: GameState) => void) => {
      fn(stateRef.current);
      saveGame(stateRef.current);
      rerender();
    },
    [rerender],
  );

  const reset = useCallback(() => {
    stateRef.current = resetGame();
    rerender();
  }, [rerender]);

  /** Swap in a whole different save (e.g. one chosen from the cloud) and persist it. */
  const replaceState = useCallback(
    (next: GameState) => {
      stateRef.current = next;
      saveGame(next);
      rerender();
    },
    [rerender],
  );
  const getState = useCallback(() => stateRef.current, []);

  return { state: stateRef.current, act, reset, replaceState, getState };
};
