import { useEffect, useMemo, useState } from "react";
import { stages } from "../art/index.ts";
import { Narration } from "../components/Narration.tsx";
import { RuleCard } from "../components/RuleCard.tsx";
import type { InspectScene, Line } from "../engine/chapter.ts";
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

const IDLE_SECONDS = 15;

export function Inspect({ chapter, scene, onNext }: SceneProps<InspectScene>) {
  const Stage = stages[chapter.id];
  const [order, setOrder] = useState<string[]>([]);
  const [hint, setHint] = useState<{ id: string; line: Line } | null>(null);
  const looked = Object.fromEntries(order.map((id) => [id, true]));
  const room = useMemo(() => brokenRoom(chapter), [chapter]);
  const { say } = useReadAloud(chapter.id);
  const later = useLater();
  useSayOnArrival(say, scene.lines, scene.id);

  const allLooked = scene.hotspots.every((h) => looked[h.id]);

  const look = (id: string) => {
    if (order.includes(id)) return;
    const next = [...order, id];
    setOrder(next);
    setHint(null);
    const spot = scene.hotspots.find((h) => h.id === id)!;
    const nowAll = scene.hotspots.every((h) => next.includes(h.id));
    // When the last clue has been read out, move on by itself.
    void say(spot.lines, `look:${id}`).then((done) => {
      if (done && nowAll) later(onNext, ADVANCE_PAUSE_MS);
    });
  };

  // Stuck? Point at the next thing to look at.
  const idle = useIdle(IDLE_SECONDS, !allLooked);
  useEffect(() => {
    if (!idle) return;
    const spot = scene.hotspots.find((h) => !looked[h.id] && h.hint);
    if (!spot?.hint) return;
    setHint({ id: spot.id, line: spot.hint });
    void say([spot.hint], `hint:${spot.id}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idle]);

  const stageHotspots = Object.fromEntries(
    scene.hotspots
      .filter((h) => h.id !== "rule-card")
      .map((h) => [h.id, () => look(h.id)]),
  );
  const ruleCard = scene.hotspots.find((h) => h.id === "rule-card");
  const remaining = scene.hotspots.length - order.length;
  const revealed = order.flatMap(
    (id) => scene.hotspots.find((h) => h.id === id)?.lines ?? [],
  );
  const glow = hint ? [hint.id] : [];

  return (
    <SceneFrame
      beat="inspect"
      heading="The engine room"
      art={
        <>
          <Stage
            state={room.state}
            alarm
            robotSays={room.says}
            hotspots={stageHotspots}
            looked={looked}
            glow={glow}
          />
          {ruleCard && room.rule && (
            <RuleCard
              rule={room.rule}
              sim={chapter.simulation}
              title={ruleCard.label}
              onClick={() => look(ruleCard.id)}
              looked={looked[ruleCard.id]}
              glow={glow.includes(ruleCard.id)}
            />
          )}
        </>
      }
    >
      <Narration
        lines={[...scene.lines, ...revealed, ...(hint ? [hint.line] : [])]}
        speakers={chapter.speakers}
        chapterId={chapter.id}
      />
      <ContinueButton
        label={scene.continueLabel}
        onClick={onNext}
        disabled={scene.requireAllHotspots && !allLooked}
        hint={`Tap ${remaining === 1 ? "one more thing" : `${remaining} more things`} to look closer.`}
      />
    </SceneFrame>
  );
}
