import { Narration } from "../components/Narration.tsx";
import type { DebriefScene } from "../engine/chapter.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function Debrief({ chapter, scene, onNext }: SceneProps<DebriefScene>) {
  return (
    <SceneFrame beat="debrief" heading={`${chapter.crew} is fixed`}>
      <Narration lines={scene.lines} speakers={chapter.speakers} />
      <div className="learn-card">
        {scene.card.map((l) => (
          <p key={l.id} data-line={l.id}>
            {l.text}
          </p>
        ))}
      </div>
      <ContinueButton
        label={scene.continueLabel ?? "Continue"}
        onClick={onNext}
      />
    </SceneFrame>
  );
}
