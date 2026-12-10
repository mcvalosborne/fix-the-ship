// ENGINE-1: a sturdy little refuelling robot. Character through shape and motion:
// it bobs while busy, hops when happy, and blinks slowly when idle.
import { Cut, INK, circle, rr } from "../paper.tsx";

export type Mood = "idle" | "busy" | "happy";

interface Props {
  mood: Mood;
  /** Ring the chest battery light and label it (diagnose evidence). */
  highlightBattery?: boolean;
}

export function Engine1({ mood, highlightBattery }: Props) {
  return (
    <g className={`engine-1 mood-${mood}`}>
      {/* floor shadow */}
      <ellipse cx="330" cy="304" rx="62" ry="9" fill="rgba(34,48,74,0.16)" />
      <g className="robot-bounce">
        {/* legs */}
        <Cut d={rr(298, 258, 22, 42, 7)} fill="#2f6f6c" />
        <Cut d={rr(340, 258, 22, 42, 7)} fill="#2f6f6c" />
        <Cut d={rr(292, 292, 34, 12, 6)} fill={INK} lift={2} />
        <Cut d={rr(334, 292, 34, 12, 6)} fill={INK} lift={2} />

        {/* arms: left one holds the hose nozzle */}
        <Cut
          d="M286 196 Q258 204 250 222 L262 228 Q268 214 290 210 Z"
          fill="#3f8f8b"
        />
        <Cut d={rr(236, 216, 26, 16, 5)} fill={INK} lift={2} />
        <Cut
          d="M374 196 Q398 206 400 232 L386 234 Q384 216 370 210 Z"
          fill="#3f8f8b"
        />
        <Cut d={circle(393, 238, 8)} fill={INK} lift={2} />

        {/* body */}
        <Cut d={rr(282, 166, 96, 98, 20)} fill="#3f8f8b" lift={5} />
        <Cut d={rr(298, 184, 64, 44, 9)} fill="#e7efe9" lift={2} />
        <path
          d="M316 240 H344"
          stroke="#2f6f6c"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* battery light, always green and OK: the diagnose clue */}
        <g className="battery" role="img" aria-label="Battery light: green, OK">
          <path d={circle(316, 206, 9)} fill="#3d8b40" />
          <path d={circle(313, 203, 3)} fill="#bfe3b9" />
          <text x="333" y="211" fontSize="13" fontWeight="800" fill={INK}>
            OK
          </text>
        </g>
        {highlightBattery && (
          <circle
            cx="316"
            cy="206"
            r="16"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="4"
            strokeDasharray="6 4"
          />
        )}

        {/* head */}
        <g className="robot-head">
          <path
            d="M330 110 V88"
            stroke={INK}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <Cut d={circle(330, 84, 8)} fill="#e0a526" lift={2} />
          <Cut d={rr(288, 106, 84, 62, 18)} fill="#f0e6d2" lift={5} />
          <Cut d={rr(298, 120, 64, 26, 13)} fill={INK} lift={0} />
          <g className="robot-eyes">
            <path d={rr(310, 126, 12, 14, 5)} fill="#ffd36b" />
            <path d={rr(338, 126, 12, 14, 5)} fill="#ffd36b" />
          </g>
          {mood === "happy" ? (
            <path
              d="M314 153 Q330 166 346 153"
              stroke={INK}
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M318 156 H342"
              stroke={INK}
              strokeWidth="4"
              strokeLinecap="round"
            />
          )}
          {/* ear bolts */}
          <Cut d={circle(286, 137, 6)} fill="#2f6f6c" lift={1} />
          <Cut d={circle(374, 137, 6)} fill="#2f6f6c" lift={1} />
        </g>
      </g>
    </g>
  );
}
