import { describe, expect, it } from "vitest";
import ch1 from "../src/chapters/ch1-engine.json";
import {
  HARD_STEP_CAP,
  runRule,
  type OutcomeKind,
  type SimulationDef,
} from "../src/engine/simulator.ts";

const sim = ch1.simulation as SimulationDef;

describe('Chapter 1 outcomes (brief: "Test outcomes the simulator must show")', () => {
  it("REPEAT add fuel UNTIL tank is full: fills, stops at full", () => {
    const r = runRule(sim, { action: "add-fuel", condition: "tank-full" });
    expect(r.outcome).toBe("success");
    expect(r.actionsRun).toBe(10);
    expect(r.frames.at(-1)!.fuel).toBe(10);
  });

  it("REPEAT add fuel UNTIL tank is empty: stops at once, tank still low", () => {
    const r = runRule(sim, { action: "add-fuel", condition: "tank-empty" });
    expect(r.outcome).toBe("stops-too-soon");
    expect(r.actionsRun).toBe(0);
    expect(r.frames.at(-1)!.fuel).toBe(0);
  });

  it("REPEAT add fuel UNTIL the captain says stop: works, but needs the captain", () => {
    const r = runRule(sim, { action: "add-fuel", condition: "captain-stop" });
    expect(r.outcome).toBe("needs-watcher");
    expect(r.watcher).toBe("captain");
    expect(r.frames.at(-1)!.fuel).toBe(10);
  });

  it.each(["tank-full", "captain-stop", null])(
    "REPEAT open hatch UNTIL %s: hatch flaps, no fuel, never stops",
    (condition) => {
      const r = runRule(sim, { action: "open-hatch", condition });
      expect(r.outcome).toBe("never-stops");
      expect(r.frames.every((f) => f.fuel === 0)).toBe(true);
      const hatch = r.frames.map((f) => f.hatchOpen);
      expect(hatch.slice(0, 4)).toEqual([false, true, false, true]);
    },
  );

  it("REPEAT open hatch UNTIL tank is empty: stops at once, no fuel", () => {
    const r = runRule(sim, { action: "open-hatch", condition: "tank-empty" });
    expect(r.outcome).toBe("stops-too-soon");
    expect(r.frames.at(-1)!.fuel).toBe(0);
  });

  it("the original bug (no stopping rule) overflows and hits the cap", () => {
    const r = runRule(sim, { action: "add-fuel", condition: null });
    expect(r.outcome).toBe("never-stops");
    expect(r.actionsRun).toBe(HARD_STEP_CAP);
    expect(r.frames.at(-1)!.fuel).toBeGreaterThan(10);
  });
});

describe("every Chapter 1 block combination", () => {
  const expected: Record<string, OutcomeKind> = {
    "add-fuel|tank-full": "success",
    "add-fuel|tank-empty": "stops-too-soon",
    "add-fuel|captain-stop": "needs-watcher",
    "add-fuel|none": "never-stops",
    "open-hatch|tank-full": "never-stops",
    "open-hatch|tank-empty": "stops-too-soon",
    "open-hatch|captain-stop": "never-stops",
    "open-hatch|none": "never-stops",
  };
  const combos = sim.actions.flatMap((a) =>
    [...sim.conditions.map((c) => c.id), null].map((c) => ({
      action: a.id,
      condition: c,
    })),
  );

  it("covers all 8 combinations", () => {
    expect(combos).toHaveLength(Object.keys(expected).length);
  });

  it.each(combos)("$action / $condition", (rule) => {
    const r = runRule(sim, rule);
    expect(r.outcome).toBe(
      expected[`${rule.action}|${rule.condition ?? "none"}`],
    );
    expect(r.actionsRun).toBeLessThanOrEqual(HARD_STEP_CAP);
  });
});

describe("30-step cap", () => {
  it("cannot be raised by chapter data", () => {
    const r = runRule(
      { ...sim, maxSteps: 1_000_000 },
      { action: "add-fuel", condition: null },
    );
    expect(r.actionsRun).toBe(HARD_STEP_CAP);
    expect(r.frames).toHaveLength(HARD_STEP_CAP + 1);
  });

  it("a lower chapter cap is respected", () => {
    const r = runRule(
      { ...sim, maxSteps: 5 },
      { action: "add-fuel", condition: null },
    );
    expect(r.actionsRun).toBe(5);
  });

  it("nonsense caps cannot break it", () => {
    for (const maxSteps of [-1, NaN, Infinity, 2.7]) {
      const r = runRule(
        { ...sim, maxSteps },
        { action: "add-fuel", condition: null },
      );
      expect(r.actionsRun).toBeLessThanOrEqual(HARD_STEP_CAP);
      expect(r.actionsRun).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("bad input", () => {
  it("throws on unknown blocks", () => {
    expect(() => runRule(sim, { action: "dance", condition: null })).toThrow(
      /Unknown action/,
    );
    expect(() =>
      runRule(sim, { action: "add-fuel", condition: "moon" }),
    ).toThrow(/Unknown condition/);
  });

  it("does not mutate the chapter data", () => {
    const before = JSON.stringify(sim);
    runRule(sim, { action: "add-fuel", condition: "tank-full" });
    expect(JSON.stringify(sim)).toBe(before);
  });
});
