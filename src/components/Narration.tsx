import { useSyncExternalStore } from "react";
import { Avatar } from "../art/paper.tsx";
import {
  canSpeak,
  nowPlaying,
  play,
  snapshot,
  stop,
  subscribe,
  type Speakable,
} from "../audio/player.ts";
import type { Line } from "../engine/chapter.ts";

function usePlaying() {
  useSyncExternalStore(subscribe, snapshot, () => 0);
  return nowPlaying();
}

/** Listen / Stop for one line or a set of lines. Hidden if nothing can read them. */
export function ListenButton({
  lines,
  chapterId,
  label = "Listen",
  playKey,
}: {
  lines: Line[];
  chapterId: string;
  label?: string;
  playKey: string;
}) {
  const playing = usePlaying();
  const speakable: Speakable[] = lines.map((l) => ({ ...l, chapterId }));
  if (!speakable.length || !speakable.every(canSpeak)) return null;
  const on = playing === playKey;
  return (
    <button
      type="button"
      className={`listen ${on ? "on" : ""}`}
      aria-pressed={on}
      onClick={() => (on ? stop() : play(playKey, speakable))}
    >
      <span aria-hidden="true">{on ? "■" : "▶"}</span> {on ? "Stop" : label}
    </button>
  );
}

interface Props {
  lines: Line[];
  speakers: Record<string, string>;
  chapterId: string;
  /** No speaker names or portraits (e.g. the debrief card). */
  plain?: boolean;
}

/** Captions, each with its own Listen button, plus "Listen to all" when there are several. */
export function Narration({ lines, speakers, chapterId, plain }: Props) {
  if (!lines.length) return null;
  return (
    <div className={`narration-block ${plain ? "plain" : ""}`}>
      {lines.length > 1 && (
        <ListenButton
          lines={lines}
          chapterId={chapterId}
          label="Listen to all"
          playKey={`all:${lines.map((l) => l.id).join(",")}`}
        />
      )}
      <ul className="narration" aria-live="polite">
        {lines.map((line) => (
          <li
            key={line.id}
            className={`line speaker-${line.speaker}`}
            data-line={line.id}
          >
            {!plain && <Avatar speaker={line.speaker} />}
            <span className="line-words">
              {!plain && (
                <span className="speaker">
                  {speakers[line.speaker] ?? line.speaker}
                </span>
              )}
              <span className="text">{line.text}</span>
            </span>
            <ListenButton
              lines={[line]}
              chapterId={chapterId}
              playKey={`line:${line.id}`}
              label="Listen"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
