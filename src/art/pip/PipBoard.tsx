import { circle, Cut, INK, rr } from "../paper.tsx";
import type { Cell, Grid, Move } from "../../engine/pip.ts";

const S = 100; // one square
const TEAL = "#2f7f7c";

/** Pip: a small round hopping robot with one big eye and springy legs. */
export function Pip({ mood = "idle" }: { mood?: "idle" | "bump" | "happy" }) {
  return (
    <g className={`pip pip-${mood}`}>
      <ellipse cx="50" cy="88" rx="24" ry="5" fill="rgba(34,48,74,0.18)" />
      <g className="pip-body">
        {/* springy legs */}
        <path
          d="M38 66 l-5 5 l8 4 l-8 4 l5 5"
          stroke={INK}
          strokeWidth="3.5"
          fill="none"
          strokeLinejoin="round"
        />
        <path
          d="M62 66 l5 5 l-8 4 l8 4 l-5 5"
          stroke={INK}
          strokeWidth="3.5"
          fill="none"
          strokeLinejoin="round"
        />
        {/* antenna */}
        <path d="M50 26 V14" stroke={INK} strokeWidth="3.5" />
        <Cut d={circle(50, 12, 5)} fill="#e0a526" lift={2} />
        <Cut d={circle(50, 47, 24)} fill={TEAL} />
        <path
          d={circle(50, 47, 24)}
          fill="none"
          stroke="#1f5f5c"
          strokeWidth="2"
        />
        {/* one big eye */}
        <path d={circle(50, 44, 12)} fill="#fffaf0" />
        <path
          d={mood === "happy" ? "M43 46 Q50 38 57 46" : circle(50, 45, 5.5)}
          fill={mood === "happy" ? "none" : INK}
          stroke={mood === "happy" ? INK : "none"}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path d={circle(36, 56, 3)} fill="#f2a28f" />
        <path d={circle(64, 56, 3)} fill="#f2a28f" />
      </g>
    </g>
  );
}

function Spanner() {
  return (
    <g transform="translate(50 50) rotate(-35)">
      <Cut
        d={`${rr(-6, -4, 12, 34, 5)} ${circle(0, -14, 14)}`}
        fill="#9aa7b3"
      />
      <path d={rr(-5, -30, 10, 16, 3)} fill="#f3ecdf" />
    </g>
  );
}

function Crate() {
  return (
    <g>
      <Cut d={rr(16, 16, 68, 68, 6)} fill="#c98f52" />
      <path
        d={rr(16, 16, 68, 68, 6)}
        fill="none"
        stroke="#8a5a2b"
        strokeWidth="3"
      />
      <path
        d="M22 22 L78 78 M78 22 L22 78"
        stroke="#8a5a2b"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  );
}

const ARROW_PATH: Record<Exclude<Move, "stop">, string> = {
  right: "M-14 0 H12 M4 -9 L13 0 L4 9",
  left: "M14 0 H-12 M-4 -9 L-13 0 L-4 9",
  up: "M0 14 V-12 M-9 -4 L0 -13 L9 -4",
  down: "M0 -14 V12 M-9 4 L0 13 L9 4",
};

/** An arrow (or stop sign) icon, centred on 0,0 in a 40x40 box. */
export function MoveIcon({ move, size = 40 }: { move: Move; size?: number }) {
  return (
    <svg
      viewBox="-20 -20 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      className="move-icon"
    >
      {move === "stop" ? (
        <>
          <path
            d="M-8 -18 H8 L18 -8 V8 L8 18 H-8 L-18 8 V-8 Z"
            fill="#c8452b"
          />
          <path
            d="M-9 0 H9"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : (
        <path
          d={ARROW_PATH[move]}
          stroke="currentColor"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

interface BoardProps {
  grid: Grid;
  pip: { x: number; y: number };
  mood: "idle" | "bump" | "happy";
  /** Squares Pip has hopped through on this run, in order (footprints). */
  trail: Cell[];
  /** The child's guess in a predict level. */
  guess?: Cell | null;
  /** When set, every square is a button (predict levels). */
  onPick?: (c: Cell) => void;
  hasSpanner: boolean;
}

const cellName = (c: Cell) => `row ${c[1] + 1}, square ${c[0] + 1}`;

export function PipBoard({
  grid,
  pip,
  mood,
  trail,
  guess,
  onPick,
  hasSpanner,
}: BoardProps) {
  const cells: Cell[] = [];
  for (let y = 0; y < grid.height; y++)
    for (let x = 0; x < grid.width; x++) cells.push([x, y]);
  const isCrate = (c: Cell) =>
    grid.crates.some((k) => k[0] === c[0] && k[1] === c[1]);
  const W = grid.width * S;
  const H = grid.height * S;

  return (
    <div className="pip-board">
      <svg
        viewBox={`-10 -10 ${W + 20} ${H + 20}`}
        role="img"
        aria-label={`Pip is at ${cellName([pip.x, pip.y])}. The spanner is at ${cellName(grid.target)}.`}
      >
        <Cut d={rr(-8, -8, W + 16, H + 16, 18)} fill="#d9cdb4" lift={5} />
        {cells.map(([x, y]) => (
          <path
            key={`${x}-${y}`}
            d={rr(x * S + 4, y * S + 4, S - 8, S - 8, 10)}
            fill={(x + y) % 2 ? "#efe6d4" : "#f7f0e2"}
          />
        ))}
        {trail.map(([x, y], i) => (
          <path
            key={`t${i}`}
            d={circle(x * S + 50, y * S + 50, 7)}
            fill="rgba(47,127,124,0.35)"
          />
        ))}
        {grid.crates.map(([x, y]) => (
          <g key={`c${x}-${y}`} transform={`translate(${x * S} ${y * S})`}>
            <Crate />
          </g>
        ))}
        {!hasSpanner && (
          <g
            transform={`translate(${grid.target[0] * S} ${grid.target[1] * S})`}
          >
            <Spanner />
          </g>
        )}
        {guess && (
          <g
            transform={`translate(${guess[0] * S} ${guess[1] * S})`}
            className="guess-flag"
          >
            <path
              d="M30 80 V22"
              stroke={INK}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Cut d="M32 22 L70 32 L32 44 Z" fill="#e0a526" lift={2} />
          </g>
        )}
        <g
          className="pip-pos"
          style={{ transform: `translate(${pip.x * S}px, ${pip.y * S}px)` }}
        >
          <Pip mood={mood} />
          {hasSpanner && (
            <g transform="translate(64 34) scale(0.5)">
              <Spanner />
            </g>
          )}
        </g>
      </svg>
      {onPick && (
        <div
          className="pip-squares"
          style={{ gridTemplateColumns: `repeat(${grid.width}, 1fr)` }}
        >
          {cells.map((c) => (
            <button
              key={`${c[0]}-${c[1]}`}
              type="button"
              className={`pip-square ${guess && guess[0] === c[0] && guess[1] === c[1] ? "picked" : ""}`}
              aria-label={`${cellName(c)}${isCrate(c) ? ", a box" : ""}${guess && guess[0] === c[0] && guess[1] === c[1] ? ", your guess" : ""}`}
              aria-pressed={!!guess && guess[0] === c[0] && guess[1] === c[1]}
              disabled={isCrate(c)}
              onClick={() => onPick(c)}
              data-square={`${c[0]},${c[1]}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
