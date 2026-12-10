// Chapter format, loader and validator. The validator is the CI gate for chapter
// content: reading load, outcome coverage, reachability and no dead ends.

import {
  runRule,
  type OutcomeKind,
  type Rule,
  type SimulationDef,
} from "./simulator.ts";

export const MAX_WORDS_PER_LINE = 15;
/** Where the last scene of a chapter goes. Not a scene id. */
export const CHAPTER_MAP = "map";
/** Child-facing feedback must never use these. */
const BANNED_FEEDBACK =
  /\b(wrong|incorrect|fail|failed|failure|mistake|bad)\b/i;

export interface Line {
  id: string;
  speaker: string;
  text: string;
}

export interface Hotspot {
  id: string;
  label: string;
  lines: Line[];
  /** Said (and the hotspot glows) if the child is idle and has not looked here yet. */
  hint?: Line;
}

export interface Answer {
  id: string;
  label: string;
  correct: boolean;
  /** For a correct answer: the reply. For the others: evidence that rules it out. */
  lines: Line[];
  /** Evidence picture for the stage to show with this answer. */
  show?: string;
}

export type RulePart = { text: string } | { slot: "action" | "condition" };

export interface Outcome {
  /** What the simulator must report for this combination. Checked by the validator. */
  kind: OutcomeKind;
  lines: Line[];
  /** The child may move on to the next scene after seeing this. */
  canContinue: boolean;
  /** Show "try to make it better" alongside Continue (partial fixes). */
  offerImprove?: boolean;
}

interface SceneBase {
  id: string;
  lines: Line[];
  next: string;
  continueLabel?: string;
  /** Said once if the child does nothing for a while. */
  idleHint?: Line;
}

export interface FixHint {
  /** Shown after this many tests that did not work. */
  afterFailedTests: number;
  line: Line;
  /** A tray block to make glow. */
  highlight?: string;
}

export interface SymptomScene extends SceneBase {
  beat: "symptom";
  /** The broken rule, animated behind the captain's message. */
  demoRule?: Rule;
}

export interface InspectScene extends SceneBase {
  beat: "inspect";
  hotspots: Hotspot[];
  requireAllHotspots: boolean;
}

export interface DiagnoseScene extends SceneBase {
  beat: "diagnose";
  question: Line;
  answers: Answer[];
}

export interface FixScene extends SceneBase {
  beat: "fix";
  rule: RulePart[];
  /** Block ids from the simulation, in tray order. */
  tray: string[];
  /** Keyed "action|condition" for every tray combination. */
  outcomes: Record<string, Outcome>;
  /** Shown by the Test button, e.g. that each test starts from an empty tank. */
  testNote?: string;
  hints?: FixHint[];
}

export interface DebriefScene extends SceneBase {
  beat: "debrief";
  card: Line[];
}

export type Scene =
  SymptomScene | InspectScene | DiagnoseScene | FixScene | DebriefScene;

export interface ReadyChapter {
  id: string;
  number: number;
  status: "ready";
  title: string;
  crew: string;
  concept: string;
  speakers: Record<string, string>;
  start: string;
  scenes: Scene[];
  simulation: SimulationDef;
}

export interface StubChapter {
  id: string;
  number: number;
  status: "stub";
  crew: string;
  fault: string;
  concept: string;
}

export type Chapter = ReadyChapter | StubChapter;

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export const outcomeKey = (action: string, condition: string) =>
  `${action}|${condition}`;

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;

export function validateChapter(data: unknown): ValidationResult {
  const errors: string[] = [];
  const err = (path: string, msg: string) => errors.push(`${path}: ${msg}`);

  if (!isObj(data)) return { ok: false, errors: ["chapter: not an object"] };
  if (!isStr(data.id)) err("id", "missing");
  if (typeof data.number !== "number") err("number", "missing");
  if (!isStr(data.crew)) err("crew", "missing");
  if (!isStr(data.concept)) err("concept", "missing");

  if (data.status === "stub") {
    if (!isStr(data.fault)) err("fault", "missing");
    return { ok: errors.length === 0, errors };
  }
  if (data.status !== "ready") {
    err("status", 'must be "ready" or "stub"');
    return { ok: false, errors };
  }

  // ---- shape checks (stop early if the skeleton is broken) ----
  if (!isStr(data.title)) err("title", "missing");
  if (!isObj(data.speakers)) err("speakers", "missing");
  if (!isObj(data.simulation)) err("simulation", "missing");
  if (!Array.isArray(data.scenes) || data.scenes.length === 0)
    err("scenes", "missing");
  if (!isStr(data.start)) err("start", "missing");
  if (errors.length) return { ok: false, errors };

  const ch = data as unknown as ReadyChapter;
  const sim = ch.simulation;
  const actionIds = new Set((sim.actions ?? []).map((a) => a.id));
  const conditionIds = new Set((sim.conditions ?? []).map((c) => c.id));
  const sceneIds = new Set<string>();
  const lineIds = new Set<string>();

  // ---- lines: reading load, speakers, unique ids ----
  const checkLine = (path: string, line: Line, feedback = false) => {
    if (!isObj(line) || !isStr(line.id) || !isStr(line.text)) {
      err(path, "line needs an id and text");
      return;
    }
    if (lineIds.has(line.id)) err(path, `duplicate line id "${line.id}"`);
    lineIds.add(line.id);
    if (!isStr(line.speaker) || !(line.speaker in ch.speakers)) {
      err(path, `unknown speaker "${line.speaker}"`);
    }
    const words = wordCount(line.text);
    if (words > MAX_WORDS_PER_LINE) {
      err(path, `"${line.id}" has ${words} words (max ${MAX_WORDS_PER_LINE})`);
    }
    if (feedback && BANNED_FEEDBACK.test(line.text)) {
      err(path, `"${line.id}" uses a word that tells the child they are wrong`);
    }
  };
  const checkLines = (path: string, lines: unknown, feedback = false) => {
    if (!Array.isArray(lines)) {
      err(path, "lines missing");
      return;
    }
    lines.forEach((l, i) => checkLine(`${path}[${i}]`, l as Line, feedback));
  };
  const checkLabel = (path: string, label: unknown) => {
    if (!isStr(label)) err(path, "label missing");
    else if (wordCount(label) > MAX_WORDS_PER_LINE) err(path, "label too long");
  };

  // ---- scenes ----
  ch.scenes.forEach((scene, i) => {
    const p = `scenes[${i}]${isObj(scene) && isStr(scene.id) ? `(${scene.id})` : ""}`;
    if (!isObj(scene) || !isStr(scene.id)) {
      err(p, "scene needs an id");
      return;
    }
    if (sceneIds.has(scene.id)) err(p, `duplicate scene id "${scene.id}"`);
    if (scene.id === CHAPTER_MAP) err(p, `"${CHAPTER_MAP}" is reserved`);
    sceneIds.add(scene.id);
    checkLines(`${p}.lines`, scene.lines);
    if (scene.idleHint !== undefined) checkLine(`${p}.idleHint`, scene.idleHint, true);
    if (scene.continueLabel !== undefined)
      checkLabel(`${p}.continueLabel`, scene.continueLabel);

    switch (scene.beat) {
      case "symptom":
        if (scene.demoRule) {
          if (!actionIds.has(scene.demoRule.action))
            err(`${p}.demoRule`, "unknown action");
          if (
            scene.demoRule.condition !== null &&
            !conditionIds.has(scene.demoRule.condition)
          )
            err(`${p}.demoRule`, "unknown condition");
        }
        break;
      case "inspect":
        if (!Array.isArray(scene.hotspots) || scene.hotspots.length === 0)
          err(`${p}.hotspots`, "needs at least one hotspot");
        else
          scene.hotspots.forEach((h, j) => {
            checkLabel(`${p}.hotspots[${j}].label`, h.label);
            checkLines(`${p}.hotspots[${j}].lines`, h.lines);
            if (h.hint !== undefined) checkLine(`${p}.hotspots[${j}].hint`, h.hint, true);
          });
        break;
      case "diagnose": {
        checkLine(`${p}.question`, scene.question);
        const answers = Array.isArray(scene.answers) ? scene.answers : [];
        if (answers.length < 2)
          err(`${p}.answers`, "needs at least two answers");
        if (!answers.some((a) => a.correct === true))
          err(
            `${p}.answers`,
            "no correct answer, so the child can never leave (dead end)",
          );
        answers.forEach((a, j) => {
          checkLabel(`${p}.answers[${j}].label`, a.label);
          checkLines(`${p}.answers[${j}].lines`, a.lines, !a.correct);
          if (!a.correct && (!Array.isArray(a.lines) || a.lines.length === 0))
            err(`${p}.answers[${j}]`, "a wrong pick must show evidence");
        });
        break;
      }
      case "fix":
        (scene.hints ?? []).forEach((h, j) => {
          checkLine(`${p}.hints[${j}].line`, h.line, true);
          if (!(h.afterFailedTests >= 1)) err(`${p}.hints[${j}]`, "afterFailedTests must be 1 or more");
          if (h.highlight !== undefined && !scene.tray.includes(h.highlight))
            err(`${p}.hints[${j}]`, `highlight "${h.highlight}" is not in the tray`);
        });
        if (scene.testNote !== undefined) checkLabel(`${p}.testNote`, scene.testNote);
        validateFix(scene, p, sim, actionIds, conditionIds, err, checkLines);
        break;
      case "debrief":
        checkLines(`${p}.card`, scene.card);
        break;
      default:
        err(p, `unknown beat "${(scene as { beat: unknown }).beat}"`);
    }
  });

  // ---- graph: every scene reachable, no dead ends ----
  if (!sceneIds.has(ch.start)) err("start", `no scene "${ch.start}"`);
  for (const scene of ch.scenes) {
    if (!isObj(scene) || !isStr(scene.id)) continue;
    if (!isStr(scene.next)) err(`scene ${scene.id}`, "dead end: no next scene");
    else if (scene.next !== CHAPTER_MAP && !sceneIds.has(scene.next))
      err(`scene ${scene.id}`, `dead end: next "${scene.next}" does not exist`);
  }
  const reached = new Set<string>();
  let cursor: string | undefined = ch.start;
  const byId = new Map(ch.scenes.filter(isObj).map((s) => [s.id, s]));
  while (cursor && byId.has(cursor) && !reached.has(cursor)) {
    reached.add(cursor);
    cursor = byId.get(cursor)!.next;
  }
  if (cursor && reached.has(cursor))
    err(`scene ${cursor}`, "loop: the chapter never ends");
  else if (cursor !== CHAPTER_MAP && sceneIds.has(ch.start))
    err("scenes", `the chapter never reaches the chapter map`);
  for (const id of sceneIds)
    if (!reached.has(id)) err(`scene ${id}`, "unreachable");

  return { ok: errors.length === 0, errors };
}

function validateFix(
  scene: FixScene,
  p: string,
  sim: SimulationDef,
  actionIds: Set<string>,
  conditionIds: Set<string>,
  err: (path: string, msg: string) => void,
  checkLines: (path: string, lines: unknown, feedback?: boolean) => void,
) {
  const slots = (scene.rule ?? []).filter(
    (r): r is { slot: "action" | "condition" } => "slot" in r,
  );
  if (slots.map((s) => s.slot).join(",") !== "action,condition")
    err(`${p}.rule`, "must have one action slot then one condition slot");

  const tray = Array.isArray(scene.tray) ? scene.tray : [];
  for (const id of tray)
    if (!actionIds.has(id) && !conditionIds.has(id))
      err(`${p}.tray`, `unknown block "${id}"`);
  const actions = tray.filter((id) => actionIds.has(id));
  const conditions = tray.filter((id) => conditionIds.has(id));
  if (!actions.length) err(`${p}.tray`, "no action blocks");
  if (!conditions.length) err(`${p}.tray`, "no condition blocks");

  const outcomes = scene.outcomes ?? {};
  const expectedKeys = new Set(
    actions.flatMap((a) => conditions.map((c) => outcomeKey(a, c))),
  );
  for (const key of expectedKeys) {
    const o = outcomes[key];
    if (!o) {
      err(`${p}.outcomes`, `no outcome for "${key}"`);
      continue;
    }
    const [action, condition] = key.split("|");
    const actual = runRule(sim, { action, condition }).outcome;
    if (o.kind !== actual)
      err(
        `${p}.outcomes.${key}`,
        `says "${o.kind}" but the simulator gives "${actual}"`,
      );
    if (!Array.isArray(o.lines) || o.lines.length === 0)
      err(`${p}.outcomes.${key}`, "must explain what happened");
    checkLines(`${p}.outcomes.${key}.lines`, o.lines, true);
    if (o.canContinue && actual !== "success" && actual !== "needs-watcher")
      err(
        `${p}.outcomes.${key}`,
        "lets the child continue without a working fix",
      );
  }
  for (const key of Object.keys(outcomes))
    if (!expectedKeys.has(key))
      err(`${p}.outcomes`, `"${key}" is not a tray combination`);
  if (![...expectedKeys].some((k) => outcomes[k]?.canContinue))
    err(`${p}.outcomes`, "no combination lets the child continue (dead end)");
}

/** Validate and return a typed chapter, or throw with every problem listed. */
export function loadChapter(data: unknown): Chapter {
  const { ok, errors } = validateChapter(data);
  if (!ok) throw new Error(`Invalid chapter:\n  ${errors.join("\n  ")}`);
  return data as Chapter;
}

/** An answer's label as a line, so it can be read aloud like any other line. */
export function answerLine(scene: DiagnoseScene, answer: Answer): Line {
  return { id: `${scene.id}.${answer.id}`, speaker: 'computer', text: answer.label };
}

/** Every line a child can hear in a chapter: what the audio generator records. */
export function speakableLines(chapter: ReadyChapter): Line[] {
  const out: Line[] = [];
  for (const s of chapter.scenes) {
    out.push(...s.lines);
    if (s.idleHint) out.push(s.idleHint);
    if (s.beat === 'inspect')
      s.hotspots.forEach((h) => out.push(...h.lines, ...(h.hint ? [h.hint] : [])));
    if (s.beat === 'diagnose') {
      out.push(s.question);
      s.answers.forEach((a) => out.push(answerLine(s, a), ...a.lines));
    }
    if (s.beat === 'fix') {
      Object.values(s.outcomes).forEach((o) => out.push(...o.lines));
      (s.hints ?? []).forEach((h) => out.push(h.line));
    }
    if (s.beat === 'debrief') out.push(...s.card);
  }
  return out;
}
