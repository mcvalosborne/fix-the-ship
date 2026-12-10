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
  const reduced = prefersReducedMotion();
  // The index is tagged with the run it belongs to, so a new run never
  // reports "done" using the previous run's position.
  const [pos, setPos] = useState({ key: runKey, index: reduced ? last : 0 });

  useEffect(() => {
    if (reduced) {
      setPos({ key: runKey, index: last });
      return;
    }
    setPos({ key: runKey, index: 0 });
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setPos({ key: runKey, index: Math.min(i, last) });
      if (i >= last) clearInterval(timer);
    }, stepMs);
    return () => clearInterval(timer);
  }, [runKey, last, stepMs, reduced]);

  const index =
    pos.key === runKey ? Math.min(pos.index, last) : reduced ? last : 0;
  return { frame: frames[index], index, done: index >= last };
}
