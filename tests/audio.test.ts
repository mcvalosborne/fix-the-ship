import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../src/audio/manifest.json";
import { lineHash } from "../src/audio/hash.ts";
import {
  loadChapter,
  speakableLines,
  type ReadyChapter,
} from "../src/engine/chapter.ts";

const chapters = readdirSync("src/chapters")
  .filter((f) => f.endsWith(".json"))
  .map((f) =>
    loadChapter(JSON.parse(readFileSync(join("src/chapters", f), "utf8"))),
  )
  .filter((c): c is ReadyChapter => c.status === "ready");

type Manifest = Record<string, { file: string; hash: string; voice: string }>;
const entries = manifest as Manifest;

describe("narration lines", () => {
  it("hash changes when the words or the speaker change", () => {
    const a = lineHash("computer", "Hello.");
    expect(lineHash("computer", "Hello.")).toBe(a);
    expect(lineHash("computer", "Hello!")).not.toBe(a);
    expect(lineHash("captain", "Hello.")).not.toBe(a);
  });

  it.each(chapters.map((c) => [c.id, c] as const))(
    "%s: every line id is unique",
    (_, c) => {
      const ids = speakableLines(c).map((l) => l.id);
      expect(new Set(ids).size).toBe(ids.length);
    },
  );

  it("answer labels are included so they can be read aloud", () => {
    const ids = speakableLines(chapters[0]).map((l) => l.id);
    expect(ids).toContain("diagnose.battery");
  });
});

describe("recordings", () => {
  it("every manifest entry points at a file that exists", () => {
    for (const e of Object.values(entries))
      expect(existsSync(join("src/audio", e.file)), e.file).toBe(true);
  });

  it("every recording on disk is in the manifest (no stray files shipped)", () => {
    const listed = new Set(Object.values(entries).map((e) => e.file));
    for (const c of readdirSync("src/audio", { withFileTypes: true }).filter(
      (d) => d.isDirectory(),
    ))
      for (const f of readdirSync(join("src/audio", c.name)))
        expect(listed.has(`${c.name}/${f}`), `${c.name}/${f}`).toBe(true);
  });
});

describe('every line a child can hear has an up-to-date recording', () => {
  for (const c of chapters)
    it.each(speakableLines(c).map((l) => [l.id, l] as const))(`${c.id}/%s`, (_, line) => {
      const e = entries[`${c.id}/${line.id}`];
      expect(e, `no recording: run npm run audio`).toBeDefined();
      expect(e.hash, `words changed since recording: run npm run audio`).toBe(
        lineHash(line.speaker, line.text),
      );
    });
});

describe('speaker sounds', () => {
  it('plays only when the computer or ENGINE-1 takes over from someone else', async () => {
    const { chirpBefore } = await import('../src/audio/chirps.ts');
    const s = (...xs: string[]) => xs.map((speaker) => ({ speaker }));
    expect(chirpBefore(s('captain', 'captain', 'engine-1', 'captain'))).toEqual([false, false, true, false]);
    expect(chirpBefore(s('computer', 'computer', 'engine-1', 'engine-1', 'computer'))).toEqual([
      true, false, true, false, true,
    ]);
  });
});

describe("every PIP line has an up-to-date recording", async () => {
  const { pipLines } = await import("../src/engine/pip.ts");
  const pip = JSON.parse(readFileSync("src/pip/pip.json", "utf8"));
  it.each(pipLines(pip).map((l) => [l.id, l] as const))("pip/%s", (_, line) => {
    const e = entries[`pip/${line.id}`];
    expect(e, "no recording: run npm run audio").toBeDefined();
    expect(e.hash, "words changed since recording: run npm run audio").toBe(lineHash(line.speaker, line.text));
  });
});
