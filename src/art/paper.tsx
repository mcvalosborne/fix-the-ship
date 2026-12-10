// Paper cut-out helpers. Each piece is a flat shape with a soft offset shadow drawn
// as a second shape (no SVG filters: cheap enough for a 2018 iPad).

import type { ReactNode } from "react";

export const INK = "#22304a";
export const SHADOW = "rgba(34, 48, 74, 0.18)";

/** Rounded rectangle as a path string. */
export function rr(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): string {
  const q = Math.min(r, w / 2, h / 2);
  return [
    `M${x + q},${y}`,
    `H${x + w - q}`,
    `Q${x + w},${y} ${x + w},${y + q}`,
    `V${y + h - q}`,
    `Q${x + w},${y + h} ${x + w - q},${y + h}`,
    `H${x + q}`,
    `Q${x},${y + h} ${x},${y + h - q}`,
    `V${y + q}`,
    `Q${x},${y} ${x + q},${y}`,
    "Z",
  ].join(" ");
}

/** Circle as a path string. */
export function circle(cx: number, cy: number, r: number): string {
  return `M${cx - r},${cy} a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 ${-r * 2},0 Z`;
}

interface CutProps {
  d: string;
  fill: string;
  /** Shadow offset; 0 for pieces that lie flat. */
  lift?: number;
  className?: string;
}

/** One paper piece: shadow first, then the piece. */
export function Cut({ d, fill, lift = 4, className }: CutProps) {
  return (
    <g className={className}>
      {lift > 0 && (
        <path
          d={d}
          fill={SHADOW}
          transform={`translate(${lift * 0.7} ${lift})`}
        />
      )}
      <path d={d} fill={fill} />
    </g>
  );
}

/** Small round speaker portraits for the captions. */
export function Avatar({ speaker }: { speaker: string }) {
  const body: Record<string, ReactNode> = {
    captain: (
      <>
        <path d={circle(24, 26, 13)} fill="#f2c9a5" />
        <path d="M8 20 Q24 4 40 20 L40 22 L8 22 Z" fill={INK} />
        <path d={rr(19, 11, 10, 5, 2)} fill="#e0a526" />
        <path
          d="M18 31 Q24 35 30 31"
          stroke={INK}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <path d={circle(19, 26, 1.8)} fill={INK} />
        <path d={circle(29, 26, 1.8)} fill={INK} />
      </>
    ),
    "engine-1": (
      <>
        <path d={rr(9, 12, 30, 24, 7)} fill="#f0e6d2" />
        <path d={rr(13, 18, 22, 9, 4.5)} fill={INK} />
        <path d={rr(16, 20, 5, 5, 2)} fill="#ffd36b" />
        <path d={rr(27, 20, 5, 5, 2)} fill="#ffd36b" />
        <path d="M24 12 V6" stroke={INK} strokeWidth="2.5" />
        <path d={circle(24, 5, 3)} fill="#e0a526" />
      </>
    ),
    computer: (
      <>
        <path d={rr(8, 11, 32, 22, 5)} fill={INK} />
        <path d={rr(11, 14, 26, 16, 3)} fill="#9fd3cf" />
        <path
          d="M15 22 H33 M15 26 H27"
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d={rr(19, 33, 10, 5, 1)} fill={INK} />
      </>
    ),
  };
  return (
    <svg
      className="avatar"
      viewBox="0 0 48 48"
      width="40"
      height="40"
      aria-hidden="true"
    >
      <path d={circle(24, 24, 23)} fill="#fffaf0" />
      {body[speaker] ?? (
        <text
          x="24"
          y="30"
          textAnchor="middle"
          fontSize="18"
          fontWeight="700"
          fill={INK}
        >
          {speaker.slice(0, 1).toUpperCase()}
        </text>
      )}
    </svg>
  );
}
