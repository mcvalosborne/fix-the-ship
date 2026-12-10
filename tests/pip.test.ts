import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runMoves, shortestPath, validatePip, type Grid, type PipModule } from "../src/engine/pip.ts";

const pip = JSON.parse(readFileSync("src/pip/pip.json", "utf8")) as PipModule;
const grid: Grid = { width: 4, height: 4, start: [0, 0], target: [2, 0], crates: [[1, 1]] };
const clone = () => structuredClone(pip);

describe("PIP's moves", () => {
  it("follows the arrows exactly and gets the spanner", () => {
    const r = runMoves(grid, ["right", "right"]);
    expect(r.outcome).toBe("reached");
    expect(r.frames.map((f) => [f.x, f.y])).toEqual([[0, 0], [1, 0], [2, 0]]);
  });
  it("bumps into a crate and stays put", () => {
    const r = runMoves(grid, ["right", "down", "right"]);
    expect(r.outcome).toBe("bumped");
    expect(r.end).toEqual([1, 0]);
    expect(r.frames.at(-1)).toMatchObject({ bump: true, box: 1 });
  });
  it("bumps at the edge of the grid", () => {
    expect(runMoves(grid, ["up"]).outcome).toBe("bumped");
  });
  it("passing over the spanner is not getting it", () => {
    expect(runMoves(grid, ["right", "right", "right"]).outcome).toBe("missed");
  });
  it("a stop card ends the program", () => {
    expect(runMoves(grid, ["right", "right", "stop", "right"]).outcome).toBe("reached");
  });
  it("skips empty boxes", () => {
    expect(runMoves(grid, ["right", null, "right"]).outcome).toBe("reached");
  });
  it("never runs more than 30 hops", () => {
    const loop = runMoves({ ...grid, crates: [] }, Array(100).fill(null).flatMap(() => ["right", "left"]));
    expect(loop.frames.length).toBeLessThanOrEqual(31);
  });
  it("finds the shortest route around crates", () => {
    expect(shortestPath(grid)).toBe(2);
    expect(shortestPath({ ...grid, start: [0, 2], target: [2, 2] })).toBe(2);
    expect(shortestPath({ ...grid, crates: [[1, 0], [0, 1]] })).toBe(Infinity);
  });
});

describe("PIP level checker", () => {
  it("passes the real module", () => {
    expect(validatePip(pip)).toEqual({ ok: true, errors: [] });
  });
  it("catches a caption too long for Year 1", () => {
    const m = clone();
    m.intro[0].text = "This is PIP and PIP can hop all around";
    expect(validatePip(m).errors.join()).toMatch(/max 8/);
  });
  it("catches a level that cannot be finished in its boxes", () => {
    const m = clone();
    m.levels[1].boxes = 2;
    expect(validatePip(m).errors.join()).toMatch(/cannot reach/);
  });
  it("catches a bug level with no bug, and a stop level that needs no stop", () => {
    const m = clone();
    m.levels[3].given = ["right", "right", "right"];
    m.levels[4].given = ["right", "right", "stop", "right"];
    const e = validatePip(m).errors.join();
    expect(e).toMatch(/has no bug/);
    expect(e).toMatch(/already stops/);
  });
  it("catches crates on the spanner and words that say 'wrong'", () => {
    const m = clone();
    m.levels[0].grid.crates = [[1, 1]];
    m.say.missed[0].text = "That was wrong.";
    const e = validatePip(m).errors.join();
    expect(e).toMatch(/crate sits/);
    expect(e).toMatch(/wrong/);
  });
});
