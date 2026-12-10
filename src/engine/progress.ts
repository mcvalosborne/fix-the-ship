// Progress saved on this device only (localStorage). No names, no ids, nothing sent anywhere.

export const STORAGE_KEY = "fix-the-ship:v1";

export interface ChapterProgress {
  /** The scene to resume at. */
  scene: string;
  completed: boolean;
}

export interface Progress {
  version: 1;
  chapters: Record<string, ChapterProgress>;
}

export const emptyProgress = (): Progress => ({ version: 1, chapters: {} });

export function parseProgress(raw: string | null): Progress {
  if (!raw) return emptyProgress();
  try {
    const p = JSON.parse(raw);
    if (
      p?.version !== 1 ||
      typeof p.chapters !== "object" ||
      p.chapters === null
    )
      return emptyProgress();
    return p as Progress;
  } catch {
    return emptyProgress();
  }
}

export function atScene(
  p: Progress,
  chapterId: string,
  scene: string,
): Progress {
  const prev = p.chapters[chapterId];
  return {
    ...p,
    chapters: {
      ...p.chapters,
      [chapterId]: { scene, completed: prev?.completed ?? false },
    },
  };
}

export function completeChapter(
  p: Progress,
  chapterId: string,
  firstScene: string,
): Progress {
  return {
    ...p,
    chapters: {
      ...p.chapters,
      [chapterId]: { scene: firstScene, completed: true },
    },
  };
}

// Storage can be missing or blocked (private browsing, locked-down school devices).
// The game still works; it just will not remember.
export function loadProgress(): Progress {
  try {
    return parseProgress(globalThis.localStorage?.getItem(STORAGE_KEY) ?? null);
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

export function clearProgress(): void {
  try {
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
