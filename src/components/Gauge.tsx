interface Props {
  level: number;
  capacity: number;
}

/** Fuel tank gauge. Always shows a word as well as a level, so colour is never the only signal. */
export function Gauge({ level, capacity }: Props) {
  const shown = Math.max(0, Math.min(level, capacity));
  const pct = shown / capacity;
  const word =
    level >= capacity
      ? "FULL"
      : level <= 0
        ? "EMPTY"
        : `${shown} of ${capacity}`;
  const h = 120;
  return (
    <figure className="gauge" aria-label={`Fuel gauge: ${word}`}>
      <svg viewBox="0 0 60 140" width="60" height="140" aria-hidden="true">
        <rect
          x="5"
          y="5"
          width="50"
          height={h + 10}
          rx="10"
          className="gauge-shell"
        />
        <rect
          x="12"
          y={10 + h * (1 - pct)}
          width="36"
          height={h * pct}
          rx="4"
          className="gauge-fill"
        />
        {Array.from({ length: 4 }, (_, i) => (
          <line
            key={i}
            x1="12"
            x2="22"
            y1={10 + (h / 4) * i}
            y2={10 + (h / 4) * i}
            className="gauge-tick"
          />
        ))}
      </svg>
      <figcaption className="gauge-word">{word}</figcaption>
    </figure>
  );
}
