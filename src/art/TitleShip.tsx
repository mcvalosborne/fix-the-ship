// Title illustration: the ship in paper cut-out, crew faces in the portholes.
import { Cut, INK, circle, rr } from "./paper.tsx";

const PORTHOLES = [150, 220, 290, 360, 430];

export function TitleShip() {
  return (
    <svg
      className="title-art"
      viewBox="-36 0 596 260"
      role="img"
      aria-label="A friendly spaceship with five robot faces in its windows"
    >
      <defs>
        {/* Stars fade in and out at the left and right edges. */}
        <linearGradient id="space-fade">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#fff" />
          <stop offset="0.88" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="space-mask">
          <rect x="-36" width="596" height="260" fill="url(#space-fade)" />
        </mask>
      </defs>
      {/* space streaming past: far stars slow, near stars faster, then speed lines */}
      <g mask="url(#space-mask)">
        {SPACE.map((layer) => (
          <g key={layer.name} className={`space-layer space-${layer.name}`}>
            {[0, 560].map((dx) => (
              <g key={dx} transform={`translate(${dx} 0)`}>
                {layer.items.map(([x, y], i) =>
                  layer.name === "streaks" ? (
                    <path key={i} d={rr(x, y, 34, 3, 1.5)} fill={INK} opacity="0.18" />
                  ) : (
                    <path key={i} d={circle(x, y, layer.r)} fill={INK} opacity={layer.opacity} />
                  ),
                )}
              </g>
            ))}
          </g>
        ))}
      </g>
      <g className="ship-boost">
      <g className="ship-float">
      {/* flame: flickers, and roars on hover */}
      <g className="flame-boost">
      <g className="ship-flame">
        <Cut d="M84 130 L4 106 Q30 130 4 154 Z" fill="#e0a526" lift={3} />
        <Cut d="M84 130 L30 116 Q44 130 30 144 Z" fill="#c8452b" lift={0} />
      </g>
      <g className="ship-flame ship-flame-inner">
        <path d="M84 130 L52 123 Q60 130 52 137 Z" fill="#ffd36b" />
      </g>
      </g>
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
      </g>
      </g>
    </svg>
  );
}

/** Same scatter every time: a small fixed sequence, so the art never changes between loads. */
function scatter(n: number, seed: number, yMin = 10, yMax = 250): [number, number][] {
  let v = seed;
  const next = () => ((v = (v * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: n }, () => [Math.round(next() * 560), Math.round(yMin + next() * (yMax - yMin))]);
}

// Keep the stars clear of the ship's middle band so it reads cleanly.
const offShip = ([, y]: [number, number]) => y < 80 || y > 180;
const SPACE = [
  { name: "far", r: 1.6, opacity: 0.25, items: scatter(40, 7).filter(offShip) },
  { name: "near", r: 3, opacity: 0.4, items: scatter(16, 31).filter(offShip) },
  { name: "streaks", r: 0, opacity: 0, items: scatter(5, 101, 60, 200) },
];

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
