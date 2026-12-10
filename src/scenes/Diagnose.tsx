import { useEffect, useMemo, useState } from "react";
import { stages } from "../art/index.ts";
import { ListenButton, Narration } from "../components/Narration.tsx";
import { answerLine, type DiagnoseScene } from "../engine/chapter.ts";
import {
  ADVANCE_PAUSE_MS,
  useIdle,
  useLater,
  useReadAloud,
  useSayOnArrival,
} from "../hooks/useReadAloud.ts";
import { brokenRoom } from "./brokenRoom.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

const IDLE_SECONDS = 20;

export function Diagnose({
  chapter,
  scene,
  onNext,
}: SceneProps<DiagnoseScene>) {
  const Stage = stages[chapter.id];
  const [ruledOut, setRuledOut] = useState<string[]>([]);
  const [last, setLast] = useState<string | null>(null);
  const [hinted, setHinted] = useState(false);
  const room = useMemo(() => brokenRoom(chapter), [chapter]);
  const { say } = useReadAloud(chapter.id);
  const later = useLater();

  const picked = scene.answers.find((a) => a.id === last);
  const solved = picked?.correct === true;
  const remaining = scene.answers.filter((a) => !ruledOut.includes(a.id));
  const questionAndAnswers = [
    scene.question,
    ...remaining.map((a) => answerLine(scene, a)),
  ];

  useSayOnArrival(
    say,
    [
      scene.question,
      ...scene.lines,
      ...scene.answers.map((a) => answerLine(scene, a)),
    ],
    scene.id,
  );

  const pick = (id: string) => {
    const a = scene.answers.find((x) => x.id === id)!;
    setLast(id);
    if (!a.correct) setRuledOut((r) => (r.includes(id) ? r : [...r, id]));
    // After the right answer has been read out, move on to fixing by itself.
    void say(a.lines, `pick:${id}`).then((done) => {
      if (done && a.correct) later(onNext, ADVANCE_PAUSE_MS);
    });
  };

  const idle = useIdle(IDLE_SECONDS, !solved && !hinted && !!scene.idleHint);
  useEffect(() => {
    if (!idle || !scene.idleHint) return;
    setHinted(true);
    void say([scene.idleHint], "idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idle]);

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
        lines={questionAndAnswers}
        chapterId={chapter.id}
        playKey={`question:${ruledOut.join(",")}`}
        label="Read the question and answers"
      />
      <Narration
        lines={scene.lines}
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
      {!picked && hinted && scene.idleHint && (
        <Narration
          lines={[scene.idleHint]}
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
