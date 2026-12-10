import { useMemo } from "react";
import { stages } from "../art/index.ts";
import { Narration } from "../components/Narration.tsx";
import type { SymptomScene } from "../engine/chapter.ts";
import { runRule } from "../engine/simulator.ts";
import { useReadAloud, useSayOnArrival } from "../hooks/useReadAloud.ts";
import { useRun } from "../hooks/useRun.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function Symptom({ chapter, scene, onNext }: SceneProps<SymptomScene>) {
  const Stage = stages[chapter.id];
  const sim = chapter.simulation;
  const frames = useMemo(
    () =>
      scene.demoRule ? runRule(sim, scene.demoRule).frames : [sim.initialState],
    [sim, scene],
  );
  const { frame } = useRun(frames, 200);
  const says = sim.actions.find((a) => a.id === scene.demoRule?.action)?.says;
  const { say } = useReadAloud(chapter.id);
  useSayOnArrival(say, scene.lines, scene.id);

  return (
    <SceneFrame
      beat="symptom"
      heading="A message from the captain"
      art={<Stage state={frame} alarm robotSays={says} />}
    >
      <Narration
        lines={scene.lines}
        speakers={chapter.speakers}
        chapterId={chapter.id}
      />
      <ContinueButton label={scene.continueLabel} onClick={onNext} />
    </SceneFrame>
  );
}
