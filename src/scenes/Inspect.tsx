import { useMemo, useState } from "react";
import { stages } from "../art/index.ts";
import { Narration } from "../components/Narration.tsx";
import { RuleCard } from "../components/RuleCard.tsx";
import type { InspectScene, SymptomScene } from "../engine/chapter.ts";
import { runRule } from "../engine/simulator.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

export function Inspect({ chapter, scene, onNext }: SceneProps<InspectScene>) {
  const Stage = stages[chapter.id];
  const [order, setOrder] = useState<string[]>([]);
  const look = (id: string) =>
    setOrder((o) => (o.includes(id) ? o : [...o, id]));
  const looked = Object.fromEntries(order.map((id) => [id, true]));

  // The room as the symptom left it: the broken rule has run to the cap.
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
    <SceneFrame beat="inspect" heading="The engine room">
      <Stage
        state={state}
        alarm
        robotSays={chapter.simulation.actions.find((a) => a.id === brokenRule?.action)?.says}
        hotspots={stageHotspots}
        looked={looked}
      />
      {ruleCard && brokenRule && (
        <RuleCard
          rule={brokenRule}
          sim={chapter.simulation}
          title={ruleCard.label}
          onClick={() => look(ruleCard.id)}
          looked={looked[ruleCard.id]}
        />
      )}
      <Narration
        lines={[...scene.lines, ...revealed]}
        speakers={chapter.speakers}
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
