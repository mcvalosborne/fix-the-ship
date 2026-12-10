import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import broken from "./fixtures/broken-chapter.json";
import ch1 from "../src/chapters/ch1-engine.json";
import {
  loadChapter,
  validateChapter,
  wordCount,
} from "../src/engine/chapter.ts";

const clone = <T>(v: T): T => structuredClone(v);

describe("real chapters", () => {
  it("Chapter 1 passes with no errors", () => {
    expect(validateChapter(ch1).errors).toEqual([]);
    expect(loadChapter(ch1).status).toBe("ready");
  });

  it.each(readdirSync("src/chapters").filter((f) => f.endsWith(".json")))(
    "%s is valid",
    (f) => {
      const data = JSON.parse(readFileSync(`src/chapters/${f}`, "utf8"));
      expect(validateChapter(data).errors).toEqual([]);
    },
  );
});

describe("broken fixture fails for every planted problem", () => {
  const { ok, errors } = validateChapter(broken);
  const has = (re: RegExp) =>
    expect(
      errors.some((e) => re.test(e)),
      `no error matching ${re}\n${errors.join("\n")}`,
    ).toBe(true);

  it("is rejected", () => expect(ok).toBe(false));
  it("line over 15 words", () => has(/"s1" has \d+ words/));
  it("missing block combination", () =>
    has(/no outcome for "open-hatch\|tank-empty"/));
  it("outcome disagrees with the simulator", () =>
    has(
      /add-fuel\|tank-empty: says "success" but the simulator gives "stops-too-soon"/,
    ));
  it("outcome that lets the child continue without a working fix", () =>
    has(/add-fuel\|tank-empty: lets the child continue/));
  it('feedback that says "wrong"', () => has(/tells the child they are wrong/));
  it("unreachable scene", () => has(/scene diagnose: unreachable/));
  it("dead end", () => has(/dead end: next "nowhere"/));
  it("loadChapter throws with the list", () =>
    expect(() => loadChapter(broken)).toThrow(/Invalid chapter/));
});

describe("targeted rules", () => {
  it("a diagnose scene with no correct answer is a dead end", () => {
    const c = clone(ch1);
    const d = c.scenes.find((s) => s.id === "diagnose")!;
    d.answers!.forEach((a) => (a.correct = false));
    expect(validateChapter(c).errors.join("\n")).toMatch(/no correct answer/);
  });

  it("a fix scene where nothing lets the child continue is a dead end", () => {
    const c = clone(ch1);
    const f = c.scenes.find((s) => s.id === "fix")!;
    for (const o of Object.values(f.outcomes!)) o.canContinue = false;
    expect(validateChapter(c).errors.join("\n")).toMatch(
      /no combination lets the child continue/,
    );
  });

  it("a scene loop is caught", () => {
    const c = clone(ch1);
    c.scenes.find((s) => s.id === "debrief")!.next = "symptom";
    expect(validateChapter(c).errors.join("\n")).toMatch(
      /loop: the chapter never ends/,
    );
  });

  it("unknown speakers and duplicate line ids are caught", () => {
    const c = clone(ch1);
    c.scenes[0].lines![1].speaker = "pirate";
    c.scenes[0].lines![2].id = "s1";
    const errs = validateChapter(c).errors.join("\n");
    expect(errs).toMatch(/unknown speaker "pirate"/);
    expect(errs).toMatch(/duplicate line id "s1"/);
  });

  it("stubs need crew, fault and concept", () => {
    expect(
      validateChapter({ id: "x", number: 9, status: "stub", crew: "X-9" }).ok,
    ).toBe(false);
  });

  it("word count treats ENGINE-1 as one word", () => {
    expect(wordCount("  ENGINE-1 will not stop. ")).toBe(4);
  });
});

describe("CLI (what CI runs)", () => {
  const run = (...args: string[]) => {
    try {
      return {
        code: 0,
        out: execFileSync("node", ["scripts/validate-chapters.ts", ...args], {
          encoding: "utf8",
          stdio: "pipe",
        }),
      };
    } catch (e) {
      const err = e as { status: number; stderr: string; stdout: string };
      return { code: err.status, out: err.stdout + err.stderr };
    }
  };

  it("exits 0 on the real chapters", () => {
    const r = run();
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/6\/6 chapters valid/);
  });

  it("exits 1 on the broken fixture", () => {
    const r = run("tests/fixtures/broken-chapter.json");
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/0\/1 chapters valid/);
  });
});
