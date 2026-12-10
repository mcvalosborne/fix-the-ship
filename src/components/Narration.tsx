import type { Line } from "../engine/chapter.ts";

interface Props {
  lines: Line[];
  speakers: Record<string, string>;
}

/** Captions for a set of lines. Listen buttons arrive in milestone 5. */
export function Narration({ lines, speakers }: Props) {
  if (!lines.length) return null;
  return (
    <ul className="narration" aria-live="polite">
      {lines.map((line) => (
        <li
          key={line.id}
          className={`line speaker-${line.speaker}`}
          data-line={line.id}
        >
          <span className="speaker">
            {speakers[line.speaker] ?? line.speaker}
          </span>
          <span className="text">{line.text}</span>
        </li>
      ))}
    </ul>
  );
}
