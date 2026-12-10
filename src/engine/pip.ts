// PIP: the KS1 pre-module (ages 5 to 7). A small robot follows arrow cards on a grid.
// Pure functions: the move runner, the level format and its validator.

import { HARD_STEP_CAP } from "./simulator.ts";
import type { Line, ValidationResult } from "./chapter.ts";

export type Move = "up" | "down" | "left" | "right" | "stop";
export const ARROWS: Move[] = ["up", "down", "left", "right"];
export type Cell = [number, number]; // [column, row], row 0 at the top

export interface Grid {
  width: number;
  height: number;
  start: Cell;
  target: Cell;
  crates: Cell[];
}

/**
 * build:   fill empty boxes with arrows.
 * predict: arrows are given; tap the square where PIP will land, then Go.
 * fix:     arrows are given; one is a bug. Tap it, then tap the right arrow.
 * stop:    PIP has too many hops; put the stop card in the right box.
 */
export type Mode = "build" | "predict" | "fix" | "stop";

export interface Level {
  id: string;
  mode: Mode;
  grid: Grid;
  /** Number of boxes in PIP's program. */
  boxes: number;
  /** Starting program for predict, fix and stop. */
  given?: Move[];
  /** Cards the child can use. */
  palette: Move[];
  lines: Line[];
  /** Walkthrough: a pointer shows what to tap next on this level. */
  coach?: boolean;
  /** On a walkthrough build level, the card the pointer suggests first. */
  coachCard?: Move;
}

export interface PipModule {
  id: string;
  speakers: Record<string, string>;
  intro: Line[];
  levels: Level[];
  /** Shared lines, keyed by what happened. */
  say: Record<SayKey, Line[]>;
  outro: Line[];
}

export type SayKey = "reached" | "bumped" | "missed" | "guessYes" | "guessNo";

export type Outcome = "reached" | "bumped" | "missed";
export interface Frame {
  x: number;
  y: number;
  /** Box being run (-1 before the first). */
  box: number;
  bump?: boolean;
}
export interface PipRun {
  frames: Frame[];
  outcome: Outcome;
  end: Cell;
}

const STEP: Record<Exclude<Move, "stop">, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const blocked = (g: Grid, c: Cell) =>
  c[0] < 0 ||
  c[1] < 0 ||
  c[0] >= g.width ||
  c[1] >= g.height ||
  g.crates.some((k) => same(k, c));

/**
 * Run PIP's program. Empty boxes are skipped. A stop card ends it. A hop into a
 * crate or the edge is a bump: PIP stays put and the program ends there.
 * PIP "gets the spanner" only if PIP finishes on it.
 */
export function runMoves(grid: Grid, moves: (Move | null)[]): PipRun {
  let pos: Cell = [...grid.start];
  const frames: Frame[] = [{ x: pos[0], y: pos[1], box: -1 }];
  let steps = 0;
  for (const [i, m] of moves.entries()) {
    if (m === null) continue;
    if (m === "stop" || ++steps > HARD_STEP_CAP) break;
    const [dx, dy] = STEP[m];
    const next: Cell = [pos[0] + dx, pos[1] + dy];
    if (blocked(grid, next)) {
      frames.push({ x: pos[0], y: pos[1], box: i, bump: true });
      return { frames, outcome: "bumped", end: pos };
    }
    pos = next;
    frames.push({ x: pos[0], y: pos[1], box: i });
  }
  return {
    frames,
    outcome: same(pos, grid.target) ? "reached" : "missed",
    end: pos,
  };
}

/** Fewest hops from start to target (breadth-first), or Infinity. */
export function shortestPath(grid: Grid): number {
  const key = (c: Cell) => `${c[0]},${c[1]}`;
  const seen = new Set([key(grid.start)]);
  let frontier: Cell[] = [grid.start];
  for (let d = 0; frontier.length; d++) {
    if (frontier.some((c) => same(c, grid.target))) return d;
    const next: Cell[] = [];
    for (const c of frontier)
      for (const [dx, dy] of Object.values(STEP)) {
        const n: Cell = [c[0] + dx, c[1] + dy];
        if (!blocked(grid, n) && !seen.has(key(n))) {
          seen.add(key(n));
          next.push(n);
        }
      }
    frontier = next;
  }
  return Infinity;
}

// ---- validator ----

/** Year 1 rules: captions short enough to sound out with help, every word spoken. */
export const MAX_PIP_WORDS = 8;
/** Words on cards and buttons: phonically simple or very common. */
export const CARD_WORDS: Record<Move, string> = {
  up: "up",
  down: "down",
  left: "left",
  right: "right",
  stop: "stop",
};
const BANNED = /\b(wrong|incorrect|fail|failed|failure|mistake|bad)\b/i;
const isCell = (v: unknown): v is Cell =>
  Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n));

export function validatePip(data: unknown): ValidationResult {
  const errors: string[] = [];
  const err = (path: string, msg: string) => errors.push(`${path}: ${msg}`);
  const m = data as PipModule;
  if (!m || typeof m !== "object" || !Array.isArray(m.levels))
    return { ok: false, errors: ["not a PIP module"] };

  const ids = new Set<string>();
  const checkLines = (path: string, lines: Line[] | undefined) => {
    if (!Array.isArray(lines) || !lines.length)
      return err(path, "needs at least one line");
    lines.forEach((l, i) => {
      const p = `${path}[${i}]`;
      if (!l?.id || !l.text) return err(p, "line needs an id and text");
      if (ids.has(l.id)) err(p, `duplicate line id "${l.id}"`);
      ids.add(l.id);
      if (!(l.speaker in (m.speakers ?? {})))
        err(p, `unknown speaker "${l.speaker}"`);
      const n = l.text.trim().split(/\s+/).length;
      if (n > MAX_PIP_WORDS)
        err(p, `"${l.id}" has ${n} words (max ${MAX_PIP_WORDS} for Year 1)`);
      if (BANNED.test(l.text))
        err(p, `"${l.id}" uses a word that tells the child they are wrong`);
    });
  };

  checkLines("intro", m.intro);
  checkLines("outro", m.outro);
  for (const k of [
    "reached",
    "bumped",
    "missed",
    "guessYes",
    "guessNo",
  ] as SayKey[])
    checkLines(`say.${k}`, m.say?.[k]);

  const levelIds = new Set<string>();
  m.levels.forEach((lv, i) => {
    const p = `levels[${i}]`;
    if (!lv.id || levelIds.has(lv.id)) err(p, "needs a unique id");
    levelIds.add(lv.id);
    checkLines(`${p}.lines`, lv.lines);
    const g = lv.grid;
    if (
      !g ||
      !isCell(g.start) ||
      !isCell(g.target) ||
      !Array.isArray(g.crates) ||
      !g.crates.every(isCell)
    )
      return err(
        `${p}.grid`,
        "needs start, target and crates as [column, row]",
      );
    for (const [name, c] of [
      ["start", g.start],
      ["target", g.target],
      ...g.crates.map((c) => ["crate", c] as const),
    ] as const)
      if (c[0] < 0 || c[1] < 0 || c[0] >= g.width || c[1] >= g.height)
        err(`${p}.grid.${name}`, "is off the grid");
    if (same(g.start, g.target)) err(`${p}.grid`, "PIP starts on the spanner");
    if (g.crates.some((c) => same(c, g.start) || same(c, g.target)))
      err(`${p}.grid`, "a crate sits on PIP or the spanner");
    if (!(lv.boxes >= 1 && lv.boxes <= 6)) err(`${p}.boxes`, "must be 1 to 6");
    if (lv.coachCard && !lv.palette?.includes(lv.coachCard)) err(`${p}.coachCard`, 'is not in the palette');
    if (!lv.palette?.length || lv.palette.some((x) => !(x in CARD_WORDS)))
      err(`${p}.palette`, "unknown card");

    const reaches = (moves: (Move | null)[]) =>
      runMoves(g, moves).outcome === "reached";
    const given = lv.given ?? [];
    if (lv.mode !== "build" && given.length !== lv.boxes)
      err(`${p}.given`, `needs ${lv.boxes} cards`);

    if (lv.mode === "build") {
      if (shortestPath(g) > lv.boxes)
        err(p, `PIP cannot reach the spanner in ${lv.boxes} hops`);
    } else if (lv.mode === "predict") {
      if (runMoves(g, given).outcome === "bumped")
        err(p, "predict levels should not bump");
    } else if (lv.mode === "fix") {
      if (reaches(given)) err(p, "the program has no bug");
      const fixes = given.flatMap((_, b) =>
        lv.palette.filter((card) =>
          reaches(given.map((x, j) => (j === b ? card : x))),
        ),
      );
      if (!fixes.length) err(p, "no single card swap fixes it");
    } else if (lv.mode === "stop") {
      if (reaches(given)) err(p, "PIP already stops in the right place");
      if (
        !given.some((_, b) =>
          reaches(given.map((x, j) => (j === b ? "stop" : x))),
        )
      )
        err(p, "no place for the stop card works");
    } else err(`${p}.mode`, `unknown mode "${lv.mode}"`);
  });

  return { ok: errors.length === 0, errors };
}

/** Every line a child can hear in the PIP module. */
export function pipLines(m: PipModule): Line[] {
  return [
    ...m.intro,
    ...m.levels.flatMap((l) => l.lines),
    ...Object.values(m.say).flat(),
    ...m.outro,
  ];
}
