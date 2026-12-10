import { CrewBadge } from "../art/TitleShip.tsx";
import { useEffect, useRef } from "react";
import type { Chapter, ReadyChapter } from "../engine/chapter.ts";
import type { Progress } from "../engine/progress.ts";
import { MainMenuButton } from "../components/MainMenuButton.tsx";

interface Props {
  chapters: Chapter[];
  progress: Progress;
  onPlay: (c: ReadyChapter) => void;
  onBack: () => void;
}

export function ChapterMap({ chapters, progress, onPlay, onBack }: Props) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => h.current?.focus(), []);

  return (
    <main className="app map-screen">
      <h2 ref={h} tabIndex={-1}>
        The crew
      </h2>
      <ol className="crew-list">
        {chapters.map((c) => {
          const done = progress.chapters[c.id]?.completed;
          return (
            <li
              key={c.id}
              className={`crew ${c.status} ${done ? "fixed" : ""}`}
            >
              <CrewBadge ready={c.status === "ready"} />
              <span className="crew-text">
                <span className="crew-name">{c.crew}</span>
                <span className="crew-status">
                  {c.status === "ready"
                    ? done
                      ? "✓ Fixed"
                      : "Needs fixing"
                    : "Coming later"}
                </span>
              </span>
              {c.status === "ready" && (
                <button type="button" onClick={() => onPlay(c)}>
                  {done ? "Play again" : "Play"}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <MainMenuButton onClick={onBack} />
    </main>
  );
}
