import { useCallback, useEffect, useRef, useState } from "react";
import { play, stop } from "../audio/player.ts";
import {
  readAloudOn,
  setReadAloud,
  useReadAloudSetting,
} from "../audio/settings.ts";
import type { Line } from "../engine/chapter.ts";

/** Pause after the voice ends before moving on, so it never feels rushed. */
export const ADVANCE_PAUSE_MS = 1200;

/**
 * Read lines aloud when "Read aloud" is on. `say` resolves true only if the lines
 * were read to the end, which is when a scene may move on by itself.
 */
export function useReadAloud(chapterId: string) {
  const on = useReadAloudSetting();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const say = useCallback(
    async (lines: Line[], key: string): Promise<boolean> => {
      if (!readAloudOn() || !lines.length) return false;
      const finished = await play(
        `auto:${key}`,
        lines.map((l) => ({ ...l, chapterId })),
      );
      return finished && alive.current;
    },
    [chapterId],
  );

  return {
    on,
    say,
    toggle: () => (on ? (stop(), setReadAloud(false)) : setReadAloud(true)),
  };
}

/** Say lines once when a scene opens. */
export function useSayOnArrival(
  say: (l: Line[], k: string) => Promise<boolean>,
  lines: Line[],
  key: string,
) {
  useEffect(() => {
    void say(lines, key);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/**
 * True after `seconds` with no tap, click or key press, while `enabled`.
 * Resets on any input. Used for gentle "try this" hints, never shown as a timer.
 */
export function useIdle(seconds: number, enabled: boolean): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setIdle(false);
      return;
    }
    let timer = setTimeout(() => setIdle(true), seconds * 1000);
    const reset = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), seconds * 1000);
    };
    document.addEventListener("pointerdown", reset);
    document.addEventListener("keydown", reset);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", reset);
      document.removeEventListener("keydown", reset);
    };
  }, [seconds, enabled]);
  return idle;
}

/** setTimeout that is cancelled if the scene closes first. */
export function useLater() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
}
