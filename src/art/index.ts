import type { ComponentType } from "react";
import type { ShipState } from "../engine/simulator.ts";
import { EngineRoom } from "./ch1/EngineRoom.tsx";

export interface StageProps {
  state: ShipState;
  alarm?: boolean;
  robotSays?: string;
  /** Parts of the stage the child can tap, by hotspot id. */
  hotspots?: Record<string, () => void>;
  looked?: Record<string, boolean>;
  /** Evidence pictures to show, by id (e.g. a diagnose answer's `show`). */
  show?: string[];
  /** Someone outside the robot is watching (e.g. the captain), by speaker id. */
  watcher?: string;
  /** The robot is fixed and pleased (debrief). */
  happy?: boolean;
  /** Hotspots to make glow (a hint is pointing at them). */
  glow?: string[];
}

/** One stage per chapter. A new chapter adds its art here; no engine changes. */
export const stages: Record<string, ComponentType<StageProps>> = {
  "ch1-engine": EngineRoom,
};
