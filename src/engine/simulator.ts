// Pure rule simulator. No DOM, no timers: given a rule and a ship definition it
// returns every frame of the run, so the UI can animate it and tests can check it.
//
// Loop semantics match Scratch's "repeat until" (which KS2 children already know):
// check the condition first; if it is true, stop; otherwise do the action and go again.

export const HARD_STEP_CAP = 30;

export type Value = number | boolean;
export type ShipState = Record<string, Value>;

export type Comparison = "==" | "!=" | ">=" | "<=" | ">" | "<";

export interface Test {
  var: string;
  op: Comparison;
  value: Value;
}

export type Effect =
  | { op: "add"; var: string; by: number }
  | { op: "toggle"; var: string }
  | { op: "set"; var: string; value: Value };

export interface ActionDef {
  id: string;
  label: string;
  /** What the robot says each time it does this. */
  says?: string;
  effects: Effect[];
}

export interface ConditionDef extends Test {
  id: string;
  label: string;
  /** Someone outside the robot has to keep watching for this to happen (e.g. "captain"). */
  watcher?: string;
}

export interface SimulationDef {
  initialState: ShipState;
  actions: ActionDef[];
  conditions: ConditionDef[];
  /** What a working fix achieves. */
  goal: Test;
  /** Optional lower cap for a chapter. Never allowed above HARD_STEP_CAP. */
  maxSteps?: number;
}

export interface Rule {
  action: string;
  /** null = no stopping rule at all (the original bug). */
  condition: string | null;
}

export type OutcomeKind =
  | "success" // stopped by itself, goal met
  | "needs-watcher" // goal met, but only because someone outside kept watching
  | "stops-too-soon" // stopped, goal not met
  | "never-stops"; // hit the step cap

export interface RunResult {
  /** frames[0] is the starting state; frames[i] is the state after action i. */
  frames: ShipState[];
  actionsRun: number;
  stoppedBy: "condition" | "cap";
  watcher?: string;
  goalMet: boolean;
  outcome: OutcomeKind;
}

export function evaluate(test: Test, state: ShipState): boolean {
  const current = state[test.var];
  if (current === undefined)
    throw new Error(`Unknown ship variable "${test.var}"`);
  switch (test.op) {
    case "==":
      return current === test.value;
    case "!=":
      return current !== test.value;
    case ">=":
      return current >= test.value;
    case "<=":
      return current <= test.value;
    case ">":
      return current > test.value;
    case "<":
      return current < test.value;
  }
}

export function applyEffects(effects: Effect[], state: ShipState): ShipState {
  const next: ShipState = { ...state };
  for (const e of effects) {
    const current = next[e.var];
    if (current === undefined)
      throw new Error(`Unknown ship variable "${e.var}"`);
    switch (e.op) {
      case "add":
        if (typeof current !== "number")
          throw new Error(`"${e.var}" is not a number`);
        next[e.var] = current + e.by;
        break;
      case "toggle":
        if (typeof current !== "boolean")
          throw new Error(`"${e.var}" is not true/false`);
        next[e.var] = !current;
        break;
      case "set":
        next[e.var] = e.value;
        break;
    }
  }
  return next;
}

export function stepCap(def: SimulationDef): number {
  const requested =
    typeof def.maxSteps === "number" && Number.isFinite(def.maxSteps)
      ? def.maxSteps
      : HARD_STEP_CAP;
  return Math.max(0, Math.min(HARD_STEP_CAP, Math.floor(requested)));
}

export function runRule(def: SimulationDef, rule: Rule): RunResult {
  const action = def.actions.find((a) => a.id === rule.action);
  if (!action) throw new Error(`Unknown action "${rule.action}"`);
  const condition =
    rule.condition === null
      ? null
      : def.conditions.find((c) => c.id === rule.condition);
  if (condition === undefined)
    throw new Error(`Unknown condition "${rule.condition}"`);

  const cap = stepCap(def);
  let state: ShipState = { ...def.initialState };
  const frames: ShipState[] = [state];
  let stoppedBy: RunResult["stoppedBy"] = "cap";

  for (let i = 0; i <= cap; i++) {
    if (condition && evaluate(condition, state)) {
      stoppedBy = "condition";
      break;
    }
    if (i === cap) break;
    state = applyEffects(action.effects, state);
    frames.push(state);
  }

  const goalMet = evaluate(def.goal, state);
  const watcher = stoppedBy === "condition" ? condition?.watcher : undefined;

  let outcome: OutcomeKind;
  if (stoppedBy === "cap") outcome = "never-stops";
  else if (!goalMet) outcome = "stops-too-soon";
  else if (watcher) outcome = "needs-watcher";
  else outcome = "success";

  return {
    frames,
    actionsRun: frames.length - 1,
    stoppedBy,
    watcher,
    goalMet,
    outcome,
  };
}
