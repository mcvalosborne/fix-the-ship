import { useMemo } from "react";
import { stages } from "../art/index.ts";
import { Narration } from "../components/Narration.tsx";
import type { SymptomScene } from "../engine/chapter.ts";
import { runRule } from "../engine/simulator.ts";
import { useRun } from "../hooks/useRun.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function Symptom({ chapter, scene, onNext }: SceneProps<SymptomScene>) {
  const Stage = stages[chapter.id];
  const frames = useMemo(
    () =>
      scene.demoRule
        ? runRule(chapter.simulation, scene.demoRule).frames
        : [chapter.simulation.initialState],
    [chapter, scene],
  );
  const { frame } = useRun(frames, 200);

  return (
    <SceneFrame beat="symptom" heading="A message from the captain">
      <Stage state={frame} alarm robotSays={chapter.simulation.actions.find((a) => a.id === scene.demoRule?.action)?.says} />
      <Narration lines={scene.lines} speakers={chapter.speakers} />
      <ContinueButton label={scene.continueLabel} onClick={onNext} />
    </SceneFrame>
  );
}
