import { useMemo, useState } from "react";
import { stages } from "../art/index.ts";
import { ListenButton, Narration } from "../components/Narration.tsx";
import { answerLine, type DiagnoseScene } from "../engine/chapter.ts";
import { brokenRoom } from "./brokenRoom.ts";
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
  const room = useMemo(() => brokenRoom(chapter), [chapter]);

  const picked = scene.answers.find((a) => a.id === last);
  const solved = picked?.correct === true;

  const pick = (id: string) => {
    const a = scene.answers.find((x) => x.id === id)!;
    setLast(id);
    if (!a.correct) setRuledOut((r) => (r.includes(id) ? r : [...r, id]));
  };

  return (
    <SceneFrame
      beat="diagnose"
      heading={scene.question.text}
      art={
        <Stage
          state={room.state}
          alarm={!solved}
          show={picked?.show ? [picked.show] : []}
        />
      }
    >
      <ListenButton
        lines={[scene.question, ...scene.answers.filter((a) => !ruledOut.includes(a.id)).map((a) => answerLine(scene, a))]}
        chapterId={chapter.id}
        playKey={`question:${ruledOut.join(",")}`}
        label="Read the question and answers"
      />
      <Narration lines={scene.lines}
        speakers={chapter.speakers}
        chapterId={chapter.id}
      />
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
      {picked && (
        <Narration
          key={picked.id}
          lines={picked.lines}
          speakers={chapter.speakers}
          chapterId={chapter.id}
        />
      )}
      {solved && (
        <ContinueButton
          label={scene.continueLabel ?? `Fix ${chapter.crew}`}
          onClick={onNext}
        />
      )}
    </SceneFrame>
  );
}
