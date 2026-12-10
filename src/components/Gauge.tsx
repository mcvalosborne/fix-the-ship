import { INK, rr } from "../art/paper.tsx";

interface Props {
  level: number;
  capacity: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function gaugeWord(level: number, capacity: number): string {
  const shown = Math.max(0, Math.min(level, capacity));
  return level >= capacity
    ? "FULL"
    : level <= 0
      ? "EMPTY"
      : `${shown} of ${capacity}`;
}

/**
 * Fuel gauge window, drawn inside an SVG. Always shows a word as well as a level,
 * so colour is never the only signal.
 */
export function Gauge({ level, capacity, x, y, w, h }: Props) {
  const shown = Math.max(0, Math.min(level, capacity));
  const fillH = (h * shown) / capacity;
  const word = gaugeWord(level, capacity);
  return (
    <g role="img" aria-label={`Fuel gauge: ${word}`} className="gauge">
      <path d={rr(x, y, w, h, 10)} fill="#fffdf8" />
      <clipPath id="gauge-window">
        <path d={rr(x, y, w, h, 10)} />
      </clipPath>
      <rect
        className="gauge-fill"
        x={x}
        y={y + h - fillH}
        width={w}
        height={fillH}
        fill="#e0a526"
        clipPath="url(#gauge-window)"
      />
      {[0.25, 0.5, 0.75].map((t) => (
        <line
          key={t}
          x1={x + w - 14}
          x2={x + w}
          y1={y + h * t}
          y2={y + h * t}
          stroke={INK}
          strokeWidth="2.5"
        />
      ))}
      <path d={rr(x - 14, y + h + 8, w + 28, 26, 7)} fill={INK} />
      <text
        x={x + w / 2}
        y={y + h + 27}
        textAnchor="middle"
        fontSize="16"
        fontWeight="800"
        fill="#fffdf8"
        className="gauge-word"
      >
        {word}
      </text>
    </g>
  );
}
