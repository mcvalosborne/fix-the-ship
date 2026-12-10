import type { ReadyChapter, SymptomScene } from "../engine/chapter.ts";
import { runRule, type Rule, type ShipState } from "../engine/simulator.ts";

/** The broken rule from the symptom scene, and the room as it left things. */
export function brokenRoom(chapter: ReadyChapter): {
  rule?: Rule;
  state: ShipState;
  says?: string;
} {
  const symptom = chapter.scenes.find((s) => s.beat === "symptom") as
    SymptomScene | undefined;
  const rule = symptom?.demoRule;
  if (!rule) return { state: chapter.simulation.initialState };
  return {
    rule,
    state: runRule(chapter.simulation, rule).frames.at(-1)!,
    says: chapter.simulation.actions.find((a) => a.id === rule.action)?.says,
  };
}
