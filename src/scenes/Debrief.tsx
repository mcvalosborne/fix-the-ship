import { stages } from "../art/index.ts";
import { Narration } from "../components/Narration.tsx";
import type { DebriefScene } from "../engine/chapter.ts";
import { runRule } from "../engine/simulator.ts";
import { useReadAloud, useSayOnArrival } from "../hooks/useReadAloud.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function Debrief({ chapter, scene, onNext }: SceneProps<DebriefScene>) {
  const Stage = stages[chapter.id];
  const { say } = useReadAloud(chapter.id);
  useSayOnArrival(say, [...scene.lines, ...scene.card], scene.id);

  // Show the room as a working rule leaves it.
  const fix = chapter.scenes.find((s) => s.beat === "fix");
  const winning =
    fix && fix.beat === "fix"
      ? Object.entries(fix.outcomes).find(([, o]) => o.kind === "success")?.[0]
      : undefined;
  const [action, condition] = winning?.split("|") ?? [];
  const state = winning
    ? runRule(chapter.simulation, { action, condition }).frames.at(-1)!
    : chapter.simulation.initialState;

  return (
    <SceneFrame
      beat="debrief"
      heading={`${chapter.crew} is fixed`}
      art={<Stage state={state} happy />}
    >
      <Narration
        lines={scene.lines}
        speakers={chapter.speakers}
        chapterId={chapter.id}
      />
      <div className="learn-card">
        <Narration
          lines={scene.card}
          speakers={chapter.speakers}
          chapterId={chapter.id}
          plain
        />
      </div>
      <ContinueButton
        label={scene.continueLabel ?? "Continue"}
        onClick={onNext}
      />
    </SceneFrame>
  );
}
