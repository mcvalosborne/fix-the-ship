import { loadChapter, type Chapter } from "../engine/chapter.ts";

// Every chapter JSON file in this folder is validated at load. CI runs the same
// validator, so a broken chapter never reaches a child.
const files = import.meta.glob<{ default: unknown }>("./*.json", {
  eager: true,
});

export const chapters: Chapter[] = Object.values(files)
  .map((m) => loadChapter(m.default))
  .sort((a, b) => a.number - b.number);
