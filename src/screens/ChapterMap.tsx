import { useEffect, useRef } from "react";
import type { Chapter, ReadyChapter } from "../engine/chapter.ts";
import type { Progress } from "../engine/progress.ts";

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
              <span className="crew-name">{c.crew}</span>
              {c.status === "ready" ? (
                <>
                  <span className="crew-status">
                    {done ? "✓ Fixed" : "Needs fixing"}
                  </span>
                  <button type="button" onClick={() => onPlay(c)}>
                    {done ? "Play again" : "Play"}
                  </button>
                </>
              ) : (
                <span className="crew-status">Coming later</span>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" onClick={onBack}>
        Back to start
      </button>
    </main>
  );
}
