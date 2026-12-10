// PLACEHOLDER (milestone 3). The real drag/tap/keyboard fix-and-test scene is milestone 4.
import type { FixScene } from "../engine/chapter.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function FixAndTest({ onNext }: SceneProps<FixScene>) {
  return (
    <SceneFrame beat="fix" heading="Fix ENGINE-1">
      <p className="placeholder-note">
        The fix-and-test scene arrives in milestone 4.
      </p>
      <ContinueButton label="Skip for now" onClick={onNext} />
    </SceneFrame>
  );
}
