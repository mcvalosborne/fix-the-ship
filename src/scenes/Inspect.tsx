import { useMemo, useState } from "react";
import { stages } from "../art/index.ts";
import { Narration } from "../components/Narration.tsx";
import { RuleCard } from "../components/RuleCard.tsx";
import type { InspectScene } from "../engine/chapter.ts";
import { brokenRoom } from "./brokenRoom.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function Inspect({ chapter, scene, onNext }: SceneProps<InspectScene>) {
  const Stage = stages[chapter.id];
  const [order, setOrder] = useState<string[]>([]);
  const look = (id: string) =>
    setOrder((o) => (o.includes(id) ? o : [...o, id]));
  const looked = Object.fromEntries(order.map((id) => [id, true]));
  const room = useMemo(() => brokenRoom(chapter), [chapter]);

  const stageHotspots = Object.fromEntries(
    scene.hotspots
      .filter((h) => h.id !== "rule-card")
      .map((h) => [h.id, () => look(h.id)]),
  );
  const ruleCard = scene.hotspots.find((h) => h.id === "rule-card");
  const allLooked = scene.hotspots.every((h) => looked[h.id]);
  const remaining = scene.hotspots.length - order.length;
  const revealed = order.flatMap(
    (id) => scene.hotspots.find((h) => h.id === id)?.lines ?? [],
  );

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
          />
          {ruleCard && room.rule && (
            <RuleCard
              rule={room.rule}
              sim={chapter.simulation}
              title={ruleCard.label}
              onClick={() => look(ruleCard.id)}
              looked={looked[ruleCard.id]}
            />
          )}
        </>
      }
    >
      <Narration
        lines={[...scene.lines, ...revealed]}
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
