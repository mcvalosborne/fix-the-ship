// Title illustration: the ship in paper cut-out, crew faces in the portholes.
import { Cut, INK, circle, rr } from "./paper.tsx";

const PORTHOLES = [150, 220, 290, 360, 430];

export function TitleShip() {
  return (
    <svg
      className="title-art"
      viewBox="0 0 560 260"
      role="img"
      aria-label="A friendly spaceship with five robot faces in its windows"
    >
      {/* stars */}
      {[
        [40, 40],
        [90, 200],
        [500, 50],
        [520, 210],
        [270, 20],
        [30, 140],
      ].map(([x, y], i) => (
        <path key={i} d={circle(x, y, 3)} fill={INK} opacity="0.35" />
      ))}
      {/* flame */}
      <Cut d="M80 130 L20 112 Q40 130 20 148 Z" fill="#e0a526" lift={3} />
      <Cut d="M80 130 L44 120 Q54 130 44 140 Z" fill="#c8452b" lift={0} />
      {/* fins */}
      <Cut d="M130 92 L96 40 L180 92 Z" fill="#2f7f7c" />
      <Cut d="M130 168 L96 220 L180 168 Z" fill="#2f7f7c" />
      {/* hull */}
      <Cut
        d="M80 96 H420 Q520 110 540 130 Q520 150 420 164 H80 Q66 130 80 96 Z"
        fill="#f0e6d2"
        lift={6}
      />
      <Cut d={rr(80, 150, 340, 10, 4)} fill="#e2d5bd" lift={0} />
      {/* nose */}
      <Cut
        d="M470 104 Q520 112 540 130 Q520 148 470 156 Z"
        fill="#c8452b"
        lift={0}
      />
      {/* portholes with crew */}
      {PORTHOLES.map((x, i) => (
        <g key={x}>
          <Cut d={circle(x, 126, 22)} fill="#9aa7ab" lift={3} />
          <path d={circle(x, 126, 16)} fill="#1c2840" />
          {i === 0 ? (
            <>
              <path d={rr(x - 11, 117, 22, 16, 5)} fill="#f0e6d2" />
              <path d={rr(x - 8, 121, 16, 7, 3.5)} fill={INK} />
              <path d={rr(x - 6, 122, 4, 4, 1.5)} fill="#ffd36b" />
              <path d={rr(x + 2, 122, 4, 4, 1.5)} fill="#ffd36b" />
            </>
          ) : (
            <>
              <path d={circle(x - 5, 125, 3)} fill="#ffd36b" opacity="0.8" />
              <path d={circle(x + 5, 125, 3)} fill="#ffd36b" opacity="0.8" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

/** Small crew badge for the chapter map. Unbuilt crew are shown as a dim outline. */
export function CrewBadge({ ready }: { ready: boolean }) {
  return (
    <svg
      className="crew-badge"
      viewBox="0 0 64 64"
      width="60"
      height="60"
      aria-hidden="true"
    >
      <path
        d={circle(32, 32, 30)}
        fill={ready ? "#d7e3e6" : "transparent"}
        stroke={ready ? "none" : "#c9bba3"}
        strokeWidth="3"
        strokeDasharray="5 4"
      />
      {ready ? (
        <>
          <path d="M32 18 V10" stroke={INK} strokeWidth="3" />
          <path d={circle(32, 9, 4)} fill="#e0a526" />
          <path d={rr(16, 18, 32, 26, 8)} fill="#f0e6d2" />
          <path d={rr(20, 24, 24, 10, 5)} fill={INK} />
          <path d={rr(23, 26, 6, 6, 2)} fill="#ffd36b" />
          <path d={rr(35, 26, 6, 6, 2)} fill="#ffd36b" />
          <path d={rr(20, 46, 24, 10, 4)} fill="#3f8f8b" />
        </>
      ) : (
        <text
          x="32"
          y="40"
          textAnchor="middle"
          fontSize="22"
          fontWeight="800"
          fill="#c9bba3"
        >
          ?
        </text>
      )}
    </svg>
  );
}
