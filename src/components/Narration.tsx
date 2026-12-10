import { useSyncExternalStore } from "react";
import { Avatar } from "../art/paper.tsx";
import {
  canSpeak,
  hasHeard,
  nowLine,
  nowPlaying,
  play,
  snapshot,
  stop,
  subscribe,
  type Speakable,
} from "../audio/player.ts";
import { useReadAloudSetting } from "../audio/settings.ts";
import type { Line } from "../engine/chapter.ts";

function usePlayer() {
  useSyncExternalStore(subscribe, snapshot, () => 0);
}

/**
 * Listen / Stop for one line or a set of lines. Hidden if nothing can read them.
 * With Read aloud on, the game reads by itself, so these hide unless `replay`.
 */
export function ListenButton({
  lines,
  chapterId,
  label = "Listen",
  playKey,
  replay,
}: {
  lines: Line[];
  chapterId: string;
  label?: string;
  playKey: string;
  replay?: boolean;
}) {
  usePlayer();
  const readAloud = useReadAloudSetting();
  if (readAloud && !replay) return null;
  const speakable: Speakable[] = lines.map((l) => ({ ...l, chapterId }));
  if (!speakable.length || !speakable.every(canSpeak)) return null;
  const on = nowPlaying() === playKey;
  return (
    <button
      type="button"
      className={`listen ${on ? "on" : ""} ${replay ? "replay" : ""}`}
      aria-pressed={on}
      onClick={() => (on ? stop() : play(playKey, speakable))}
    >
      <span aria-hidden="true">{on ? "■" : replay ? "↻" : "▶"}</span>{" "}
      {on ? "Stop" : label}
    </button>
  );
}

/** Right-hand mark on a line when Read aloud is on: being read, or read (✓). */
function ReadMark({ chapterId, line }: { chapterId: string; line: Line }) {
  if (nowLine() === `${chapterId}/${line.id}`)
    return (
      <span className="read-mark reading">
        <span aria-hidden="true">🔊</span>
        <span className="sr-only">Reading now</span>
      </span>
    );
  if (hasHeard(chapterId, line.id))
    return (
      <span className="read-mark heard">
        <span aria-hidden="true">✓</span>
        <span className="sr-only">Read</span>
      </span>
    );
  return <span className="read-mark" aria-hidden="true" />;
}

interface Props {
  lines: Line[];
  speakers: Record<string, string>;
  chapterId: string;
  /** No speaker names or portraits (e.g. the debrief card). */
  plain?: boolean;
}

/**
 * Captions. Read aloud off: each line has Listen, plus "Listen to all".
 * Read aloud on: lines show when they are being read and a ✓ once read,
 * with one "Hear again" for the group.
 */
export function Narration({ lines, speakers, chapterId, plain }: Props) {
  usePlayer();
  const readAloud = useReadAloudSetting();
  if (!lines.length) return null;
  const groupKey = `all:${lines.map((l) => l.id).join(",")}`;
  return (
    <div
      className={`narration-block ${plain ? "plain" : ""} ${readAloud ? "auto" : ""}`}
    >
      {!readAloud && lines.length > 1 && (
        <ListenButton
          lines={lines}
          chapterId={chapterId}
          label="Listen to all"
          playKey={groupKey}
        />
      )}
      <ul className="narration" aria-live="polite">
        {lines.map((line) => {
          const reading = readAloud && nowLine() === `${chapterId}/${line.id}`;
          return (
            <li
              key={line.id}
              className={`line speaker-${line.speaker} ${reading ? "reading" : ""}`}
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
              {readAloud ? (
                <ReadMark chapterId={chapterId} line={line} />
              ) : (
                <ListenButton
                  lines={[line]}
                  chapterId={chapterId}
                  playKey={`line:${line.id}`}
                />
              )}
            </li>
          );
        })}
      </ul>
      {readAloud && (
        <ListenButton
          lines={lines}
          chapterId={chapterId}
          label="Hear again"
          playKey={groupKey}
          replay
        />
      )}
    </div>
  );
}
