import { useEffect, useState } from "react";
import { chapters } from "./chapters/index.ts";
import { CHAPTER_MAP, type ReadyChapter } from "./engine/chapter.ts";
import {
  atScene,
  completeChapter,
  loadProgress,
  saveProgress,
  type Progress,
} from "./engine/progress.ts";
import { SceneView } from "./scenes/index.tsx";
import { stop as stopNarration } from "./audio/player.ts";
import { ChapterMap } from "./screens/ChapterMap.tsx";
import { Title } from "./screens/Title.tsx";
import { MainMenuButton } from "./components/MainMenuButton.tsx";
import pipData from "./pip/pip.json";
import { PipGame } from "./pip/PipGame.tsx";
import type { PipModule } from "./engine/pip.ts";

const pip = pipData as unknown as PipModule;
const PIP_DONE = "done";

type Screen =
  { name: "title" } | { name: "map" } | { name: "pip" } | { name: "play"; chapterId: string };

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "title" });
  const [progress, setProgress] = useState<Progress>(loadProgress);

  useEffect(() => saveProgress(progress), [progress]);

  const ch1 = chapters.find((c): c is ReadyChapter => c.status === "ready")!;
  const saved = progress.chapters[ch1.id];
  const hasCheckpoint =
    !!saved && !saved.completed && saved.scene !== ch1.start;

  const play = (chapter: ReadyChapter, fromStart: boolean) => {
    if (fromStart) setProgress((p) => atScene(p, chapter.id, chapter.start));
    setScreen({ name: "play", chapterId: chapter.id });
  };

  const savedPip = progress.chapters[pip.id];
  const pipFirst = pip.levels[0].id;
  const toTitle = () => {
    stopNarration();
    setScreen({ name: "title" });
  };

  if (screen.name === "title") {
    return (
      <Title
        pip={{
          name: "Pip",
          canCarryOn: !!savedPip && !savedPip.completed && savedPip.scene !== pipFirst,
          onStart: () => {
            setProgress((p) => atScene(p, pip.id, pipFirst));
            setScreen({ name: "pip" });
          },
          onCarryOn: () => setScreen({ name: "pip" }),
        }}
        crew={{
          name: "the robot crew",
          canCarryOn: hasCheckpoint,
          onStart: () => play(ch1, true),
          onCarryOn: () => play(ch1, false),
        }}
      />
    );
  }

  if (screen.name === "pip") {
    // Checkpoint: the level reached. Finished players start again at level 1.
    const found = pip.levels.findIndex((l) => l.id === savedPip?.scene);
    const levelIndex =
      savedPip?.scene === PIP_DONE ? pip.levels.length : Math.max(0, found);
    return (
      <PipGame
        module={pip}
        levelIndex={levelIndex}
        onLevel={(i) =>
          setProgress((p) =>
            i >= pip.levels.length
              ? completeChapter(p, pip.id, PIP_DONE)
              : atScene(p, pip.id, pip.levels[i].id),
          )
        }
        onDone={() => {
          stopNarration();
          setProgress((p) => completeChapter(p, pip.id, pip.levels[0].id));
          setScreen({ name: "title" });
        }}
        onExit={toTitle}
      />
    );
  }

  if (screen.name === "map") {
    return (
      <ChapterMap
        chapters={chapters}
        progress={progress}
        onPlay={(c) => play(c, progress.chapters[c.id]?.completed ?? true)}
        onBack={toTitle}
      />
    );
  }

  const chapter = chapters.find(
    (c) => c.id === screen.chapterId,
  ) as ReadyChapter;
  const sceneId = progress.chapters[chapter.id]?.scene ?? chapter.start;
  const scene =
    chapter.scenes.find((s) => s.id === sceneId) ?? chapter.scenes[0];

  const next = () => {
    stopNarration();
    if (scene.next === CHAPTER_MAP) {
      setProgress((p) => completeChapter(p, chapter.id, chapter.start));
      setScreen({ name: "map" });
    } else {
      setProgress((p) => atScene(p, chapter.id, scene.next));
    }
  };

  return (
    <main className="app">
      <SceneView key={scene.id} chapter={chapter} scene={scene} onNext={next} />
      <MainMenuButton onClick={toTitle} />
    </main>
  );
}
