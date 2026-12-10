import { useEffect, useState } from "react";
import type { ShipState } from "../engine/simulator.ts";

export function prefersReducedMotion(): boolean {
  return (
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
}

/**
 * Steps through simulator frames on a timer. With reduced motion it jumps to the end.
 * `runKey` restarts the run when it changes (e.g. each press of Test).
 */
export function useRun(
  frames: ShipState[],
  stepMs = 300,
  runKey: unknown = frames,
) {
  const last = frames.length - 1;
  const [index, setIndex] = useState(() => (prefersReducedMotion() ? last : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setIndex(last);
      return;
    }
    setIndex(0);
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setIndex(Math.min(i, last));
      if (i >= last) clearInterval(timer);
    }, stepMs);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey, last, stepMs]);

  return { frame: frames[Math.min(index, last)], index, done: index >= last };
}
