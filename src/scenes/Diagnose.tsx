import { useMemo, useState } from "react";
import { stages } from "../art/index.ts";
import { Narration } from "../components/Narration.tsx";
import type { DiagnoseScene, SymptomScene } from "../engine/chapter.ts";
import { runRule } from "../engine/simulator.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function Diagnose({
  chapter,
  scene,
  onNext,
}: SceneProps<DiagnoseScene>) {
  const Stage = stages[chapter.id];
  const [ruledOut, setRuledOut] = useState<string[]>([]);
  const [last, setLast] = useState<string | null>(null);

  const brokenRule = (
    chapter.scenes.find((s) => s.beat === "symptom") as SymptomScene | undefined
  )?.demoRule;
  const state = useMemo(
    () =>
      brokenRule
        ? runRule(chapter.simulation, brokenRule).frames.at(-1)!
        : chapter.simulation.initialState,
    [chapter, brokenRule],
  );

  const picked = scene.answers.find((a) => a.id === last);
  const solved = picked?.correct === true;

  const pick = (id: string) => {
    const a = scene.answers.find((x) => x.id === id)!;
    setLast(id);
    if (!a.correct) setRuledOut((r) => (r.includes(id) ? r : [...r, id]));
  };

  return (
    <SceneFrame beat="diagnose" heading={scene.question.text}>
      <Stage
        state={state}
        alarm={!solved}
        show={picked?.show ? [picked.show] : []}
      />
      <Narration lines={scene.lines} speakers={chapter.speakers} />
      <div className="answers" role="group" aria-label={scene.question.text}>
        {scene.answers.map((a) => {
          const out = ruledOut.includes(a.id);
          const chosen = solved && a.id === last;
          return (
            <button
              key={a.id}
              type="button"
              className={`answer ${out ? "ruled-out" : ""} ${chosen ? "chosen" : ""}`}
              onClick={() => pick(a.id)}
              disabled={out || solved}
              data-answer={a.id}
            >
              <span className="answer-label">{a.label}</span>
              {out && <span className="answer-tag">✗ Ruled out</span>}
              {chosen && <span className="answer-tag">✓ That's it</span>}
            </button>
          );
        })}
      </div>
      {picked && <Narration lines={picked.lines} speakers={chapter.speakers} />}
      {solved && (
        <ContinueButton
          label={scene.continueLabel ?? "Fix ENGINE-1"}
          onClick={onNext}
        />
      )}
    </SceneFrame>
  );
}
