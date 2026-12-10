import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useEffect, useMemo, useState } from "react";
import { stages } from "../art/index.ts";
import {
  BlockFace,
  BlockTray,
  type BlockInfo,
  type BlockKind,
} from "../components/BlockTray.tsx";
import { Narration } from "../components/Narration.tsx";
import { Slot, slotId } from "../components/Slot.tsx";
import { outcomeKey, type FixScene, type Line } from "../engine/chapter.ts";
import { runRule, type RunResult } from "../engine/simulator.ts";
import {
  useIdle,
  useReadAloud,
  useSayOnArrival,
} from "../hooks/useReadAloud.ts";
import { useRun } from "../hooks/useRun.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

type Phase = "edit" | "running" | "result";
const STEP_MS = 200;
const IDLE_SECONDS = 20;

export function FixAndTest({ chapter, scene, onNext }: SceneProps<FixScene>) {
  const Stage = stages[chapter.id];
  const sim = chapter.simulation;
  const { say } = useReadAloud(chapter.id);
  useSayOnArrival(say, scene.lines, scene.id);

  const blocks: BlockInfo[] = useMemo(
    () =>
      scene.tray.map((id) => {
        const a = sim.actions.find((x) => x.id === id);
        if (a) return { id, label: a.label, kind: "action" as const };
        const c = sim.conditions.find((x) => x.id === id)!;
        return { id, label: c.label, kind: "condition" as const };
      }),
    [scene, sim],
  );
  const byId = (id: string | null) => blocks.find((b) => b.id === id) ?? null;

  const [slots, setSlots] = useState<Record<BlockKind, string | null>>({
    action: null,
    condition: null,
  });
  const [dragging, setDragging] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("edit");
  const [result, setResult] = useState<RunResult | null>(null);
  const [runCount, setRunCount] = useState(0);
  const [failed, setFailed] = useState(0);
  const [idleHinted, setIdleHinted] = useState(false);

  const frames = result?.frames ?? [sim.initialState];
  const { frame, index, done } = useRun(frames, STEP_MS, runCount);

  const outcome =
    phase === "result" && slots.action && slots.condition
      ? scene.outcomes[outcomeKey(slots.action, slots.condition)]
      : null;

  // Hints earned by tests that did not work (e.g. after 2, then after 3).
  const hints = (scene.hints ?? []).filter((h) => failed >= h.afterFailedTests);
  const newHints = (scene.hints ?? []).filter(
    (h) => failed === h.afterFailedTests,
  );
  const glow = hints.map((h) => h.highlight).filter((x): x is string => !!x);

  // When a test finishes: count it if it did not work, then read out what happened.
  useEffect(() => {
    if (phase !== "running" || !done || !slots.action || !slots.condition)
      return;
    const o = scene.outcomes[outcomeKey(slots.action, slots.condition)];
    const nowFailed = o.canContinue ? failed : failed + 1;
    setFailed(nowFailed);
    setPhase("result");
    const extra = (scene.hints ?? []).filter(
      (h) => h.afterFailedTests === nowFailed && !o.canContinue,
    );
    void say([...o.lines, ...extra.map((h) => h.line)], `result:${runCount}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, done]);

  const running = phase === "running";

  // After a result, any change to the rule goes straight back to editing.
  const place = (blockId: string, kind?: BlockKind) => {
    const block = byId(blockId);
    if (!block || running) return;
    if (kind && block.kind !== kind) {
      const gap = block.kind === "action" ? "DO" : "CHECK";
      setNotice(
        `"${block.label}" is a ${gap} block. It goes in the ${gap} gap.`,
      );
      return;
    }
    setSlots((s) => ({ ...s, [block.kind]: blockId }));
    setNotice(null);
    setPhase("edit");
  };

  const emptySlot = (kind: BlockKind) => {
    if (running) return;
    setSlots((s) => ({ ...s, [kind]: null }));
    setPhase("edit");
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );
  const onDragStart = (e: DragStartEvent) => {
    setDragging(String(e.active.id));
    setNotice(null);
  };
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const over = e.over?.id;
    if (over === slotId("action")) place(String(e.active.id), "action");
    if (over === slotId("condition")) place(String(e.active.id), "condition");
  };

  const label = (id: unknown) => byId(String(id))?.label ?? String(id);
  const gapName = (id: unknown) =>
    id === slotId("action") ? "the DO gap" : "the CHECK gap";
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${label(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${label(active.id)} is over ${gapName(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `Dropped ${label(active.id)} in ${gapName(over.id)}.`
        : `Put ${label(active.id)} back.`,
    onDragCancel: ({ active }) => `Put ${label(active.id)} back.`,
  };

  const test = () => {
    if (!slots.action || !slots.condition || running) return;
    setResult(
      runRule(sim, { action: slots.action, condition: slots.condition }),
    );
    setRunCount((n) => n + 1);
    setPhase("running");
    setNotice(null);
  };

  // Stuck before trying anything? A gentle nudge, once.
  const idle = useIdle(
    IDLE_SECONDS,
    runCount === 0 && !idleHinted && !!scene.idleHint,
  );
  useEffect(() => {
    if (!idle || !scene.idleHint) return;
    setIdleHinted(true);
    void say([scene.idleHint], "idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idle]);

  const runningAction = sim.actions.find((a) => a.id === slots.action);
  const robotSays =
    running && index > 0
      ? (runningAction?.says ?? runningAction?.label)
      : undefined;
  const watcher =
    phase !== "edit"
      ? sim.conditions.find((c) => c.id === slots.condition)?.watcher
      : undefined;

  const outcomeLines: Line[] = outcome
    ? [
        ...outcome.lines,
        ...(outcome.canContinue ? [] : newHints.map((h) => h.line)),
      ]
    : [];

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
      accessibility={{ announcements }}
    >
      <SceneFrame
        beat="fix"
        heading={`Fix ${chapter.crew}`}
        art={
          <>
            <Stage state={frame} robotSays={robotSays} watcher={watcher} />
            {runCount === 0 && (
              <Narration
                lines={[
                  ...scene.lines,
                  ...(idleHinted && scene.idleHint ? [scene.idleHint] : []),
                ]}
                speakers={chapter.speakers}
                chapterId={chapter.id}
              />
            )}
          </>
        }
      >
        <div
          className="rule-builder"
          aria-label={`${chapter.crew}'s new rule`}
          role="group"
        >
          {scene.rule.map((part, i) =>
            "text" in part ? (
              <span key={i} className="keyword">
                {part.text}
              </span>
            ) : (
              <Slot
                key={i}
                kind={part.slot}
                block={byId(slots[part.slot])}
                disabled={running || !slots[part.slot]}
                onActivate={emptySlot}
              />
            ),
          )}
        </div>

        <BlockTray
          blocks={blocks}
          inUse={[slots.action, slots.condition].filter(
            (x): x is string => !!x,
          )}
          glow={glow}
          disabled={running}
          onPick={(id) => place(id)}
        />

        <p className="notice" role="status">
          {notice ?? ""}
        </p>

        {phase === "edit" && (
          <div className="test-row">
            {scene.testNote && (
              <span className="test-note">{scene.testNote}</span>
            )}
            <button
              type="button"
              className="primary"
              onClick={test}
              disabled={!slots.action || !slots.condition}
            >
              Test
            </button>
          </div>
        )}

        {running && (
          <p className="run-status" role="status">
            Testing… step {index}
          </p>
        )}

        {outcome && (
          <div
            className={`outcome outcome-${outcome.kind}`}
            data-outcome={outcome.kind}
          >
            <Narration
              lines={outcomeLines}
              speakers={chapter.speakers}
              chapterId={chapter.id}
            />
            <div className="outcome-buttons">
              {!outcome.canContinue && (
                <p className="hint">Change a block, then test again.</p>
              )}
              {outcome.offerImprove && (
                <button type="button" onClick={() => setPhase("edit")}>
                  Make it better
                </button>
              )}
              {outcome.canContinue && (
                <ContinueButton label="Continue" onClick={onNext} />
              )}
            </div>
          </div>
        )}
      </SceneFrame>

      <DragOverlay>
        {dragging && byId(dragging) && (
          <span className={`block block-${byId(dragging)!.kind} dragging`}>
            <BlockFace block={byId(dragging)!} />
          </span>
        )}
      </DragOverlay>
    </DndContext>
  );
}
