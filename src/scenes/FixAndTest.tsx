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
import { outcomeKey, type FixScene } from "../engine/chapter.ts";
import { HARD_STEP_CAP, runRule, type RunResult } from "../engine/simulator.ts";
import { useRun } from "../hooks/useRun.ts";
import { ContinueButton, SceneFrame } from "./SceneFrame.tsx";
import type { SceneProps } from "./types.ts";

type Phase = "edit" | "running" | "result";
const STEP_MS = 200;

export function FixAndTest({ chapter, scene, onNext }: SceneProps<FixScene>) {
  const Stage = stages[chapter.id];
  const sim = chapter.simulation;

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
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("edit");
  const [result, setResult] = useState<RunResult | null>(null);
  const [runCount, setRunCount] = useState(0);

  const frames = result?.frames ?? [sim.initialState];
  const { frame, index, done } = useRun(frames, STEP_MS, runCount);

  useEffect(() => {
    if (phase === "running" && done) setPhase("result");
  }, [phase, done]);

  const editing = phase === "edit";

  const place = (blockId: string, kind: BlockKind) => {
    const block = byId(blockId);
    if (!block) return;
    if (block.kind !== kind) {
      setNotice(
        `"${block.label}" is a ${block.kind === "action" ? "DO" : "CHECK"} block. It goes in the ${block.kind === "action" ? "DO" : "CHECK"} gap.`,
      );
      return;
    }
    setSlots((s) => ({ ...s, [kind]: blockId }));
    setSelected(null);
    setNotice(null);
  };

  const onSelect = (id: string) => {
    setNotice(null);
    setSelected((s) => (s === id ? null : id));
  };

  const onSlot = (kind: BlockKind) => {
    if (selected) place(selected, kind);
    else if (slots[kind]) setSlots((s) => ({ ...s, [kind]: null }));
    else setNotice("Pick a block first. Then tap the gap.");
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const onDragStart = (e: DragStartEvent) => {
    setDragging(String(e.active.id));
    setSelected(null);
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
    if (!slots.action || !slots.condition) return;
    setResult(
      runRule(sim, { action: slots.action, condition: slots.condition }),
    );
    setRunCount((n) => n + 1);
    setPhase("running");
    setSelected(null);
    setNotice(null);
  };

  const outcome =
    phase === "result" && slots.action && slots.condition
      ? scene.outcomes[outcomeKey(slots.action, slots.condition)]
      : null;

  const runningAction = sim.actions.find((a) => a.id === slots.action);
  const robotSays =
    phase === "running" && index > 0
      ? (runningAction?.says ?? runningAction?.label)
      : undefined;
  const watcher =
    phase !== "edit"
      ? sim.conditions.find((c) => c.id === slots.condition)?.watcher
      : undefined;

  const status =
    phase === "running"
      ? `Testing… step ${index}`
      : phase === "result" && result
        ? result.stoppedBy === "cap"
          ? `${chapter.crew} kept going. The ship stopped the test after ${HARD_STEP_CAP} steps.`
          : `${chapter.crew} stopped after ${result.actionsRun} ${result.actionsRun === 1 ? "step" : "steps"}.`
        : null;

  return (
    <SceneFrame beat="fix" heading={`Fix ${chapter.crew}`}>
      <DndContext
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "Press Enter to pick this block. Then move to a gap and press Enter.",
          },
        }}
      >
        <div className="fix-layout">
          <Stage state={frame} robotSays={robotSays} watcher={watcher} />

          <div className="editor">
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
                    armed={!!selected}
                    disabled={!editing}
                    onActivate={onSlot}
                  />
                ),
              )}
            </div>

            <BlockTray
              blocks={blocks}
              selected={selected}
              inUse={[slots.action, slots.condition].filter(
                (x): x is string => !!x,
              )}
              disabled={!editing}
              onSelect={onSelect}
            />

            <p className="notice" role="status">
              {notice ??
                (selected
                  ? `Now tap a gap for "${byId(selected)?.label}".`
                  : "")}
            </p>

            {editing && (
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
          </div>
        </div>

        <DragOverlay>
          {dragging && byId(dragging) && (
            <span className={`block block-${byId(dragging)!.kind} dragging`}>
              <BlockFace block={byId(dragging)!} />
            </span>
          )}
        </DragOverlay>
      </DndContext>

      {phase === "edit" && !result && (
        <Narration lines={scene.lines} speakers={chapter.speakers} />
      )}
      {status && (
        <p className="run-status" role="status">
          {status}
        </p>
      )}

      {outcome && (
        <div
          className={`outcome outcome-${outcome.kind}`}
          data-outcome={outcome.kind}
        >
          <Narration lines={outcome.lines} speakers={chapter.speakers} />
          <div className="outcome-buttons">
            {outcome.canContinue && outcome.offerImprove && (
              <button type="button" onClick={() => setPhase("edit")}>
                Make it better
              </button>
            )}
            {!outcome.canContinue && (
              <button
                type="button"
                className="primary"
                onClick={() => setPhase("edit")}
              >
                Change the rule
              </button>
            )}
            {outcome.canContinue && (
              <ContinueButton label="Continue" onClick={onNext} />
            )}
          </div>
        </div>
      )}
    </SceneFrame>
  );
}
