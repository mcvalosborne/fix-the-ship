// The engine room in paper cut-out style. One SVG scene; tappable parts are HTML
// buttons laid over it, so they work with touch, mouse, keyboard and screen readers.
import { Gauge, gaugeWord } from "../../components/Gauge.tsx";
import { Avatar, Cut, INK, circle, rr } from "../paper.tsx";
import type { StageProps } from "../index.ts";
import { Engine1, type Mood } from "./Engine1.tsx";

const CAPACITY = 10;
const ALARM = "#c8452b";

export function EngineRoom({
  state,
  alarm,
  robotSays,
  hotspots,
  looked,
  show,
  watcher,
  happy,
  glow,
}: StageProps) {
  const fuel = Number(state.fuel ?? 0);
  const spill = Math.max(0, fuel - CAPACITY);
  const hatchOpen = Boolean(state.hatchOpen);
  const mood: Mood = happy ? "happy" : robotSays ? "busy" : "idle";
  const puddle = spill > 0 ? Math.min(250, 50 + spill * 10) : 0;

  const label = [
    "The engine room.",
    `Fuel tank: ${gaugeWord(fuel, CAPACITY)}.`,
    spill > 0 ? "Fuel is spilling on the floor." : "",
    `Hatch: ${hatchOpen ? "open" : "shut"}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`stage engine-room ${alarm ? "alarm" : ""}`}>
      <svg
        viewBox="0 0 640 360"
        className="scene-svg"
        role="img"
        aria-label={label}
      >
        {/* wall + panels */}
        <rect
          x="0"
          y="0"
          width="640"
          height="300"
          fill={alarm ? "#f3ddd3" : "#d7e3e6"}
        />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={rr(14 + i * 156, 14, 144, 266, 10)}
            fill={alarm ? "#ecd2c6" : "#cbd9dd"}
          />
        ))}
        {/* floor */}
        <rect x="0" y="296" width="640" height="64" fill="#c9bba3" />
        <rect x="0" y="296" width="640" height="6" fill="#b5a68c" />

        {/* alarm lamp: steady, never flashing */}
        <g role="img" aria-label={alarm ? "Alarm lamp: on" : "Alarm lamp: off"}>
          <Cut d={rr(300, 0, 40, 10, 3)} fill={INK} lift={0} />
          <Cut
            d="M302 10 A18 18 0 0 0 338 10 Z"
            fill={alarm ? ALARM : "#9aa7ab"}
            lift={2}
          />
        </g>

        {/* pipes */}
        <path
          d="M170 60 H260 Q275 60 275 45 V0"
          stroke="#9aa7ab"
          strokeWidth="14"
          fill="none"
        />
        <path
          d="M420 0 V40 Q420 56 436 56 H470"
          stroke="#9aa7ab"
          strokeWidth="14"
          fill="none"
        />

        {/* fuel tank */}
        <Cut d={rr(40, 52, 130, 236, 24)} fill="#e7d9bf" lift={6} />
        <Cut d={rr(52, 40, 106, 22, 8)} fill="#bfae8f" lift={3} />
        <Gauge level={fuel} capacity={CAPACITY} x={78} y={78} w={54} h={150} />
        {show?.includes("fuel-colour") && (
          <g
            data-evidence="fuel-colour"
            role="img"
            aria-label="Fuel colour today: same as always"
          >
            <Cut d={rr(236, 318, 176, 30, 8)} fill="#fffdf8" lift={3} />
            <path d={rr(244, 325, 16, 16, 4)} fill="#e0a526" />
            <text x="266" y="338" fontSize="13" fontWeight="700" fill={INK}>
              Colour: same as always
            </text>
          </g>
        )}

        {/* spill: drips over the top and a puddle that grows */}
        {spill > 0 && (
          <g className="spill" data-spill={spill}>
            <path d="M60 52 q-4 10 0 16 q4 -6 0 -16 Z" fill="#e0a526" />
            <path d="M150 52 q-4 12 0 20 q4 -8 0 -20 Z" fill="#e0a526" />
            <path d="M44 120 q-6 14 0 22 q6 -8 0 -22 Z" fill="#e0a526" />
            <ellipse
              cx="105"
              cy="318"
              rx={puddle / 2}
              ry={Math.min(26, 8 + spill)}
              fill="#e0a526"
              opacity="0.9"
            />
            <ellipse cx="95" cy="314" rx={puddle / 5} ry="3" fill="#f6d27a" />
          </g>
        )}

        {/* hose from ENGINE-1's hand into the tank */}
        <path
          d="M240 224 Q200 230 196 150 Q192 30 140 46"
          stroke={INK}
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
        />

        <Engine1
          mood={mood}
          highlightBattery={show?.includes("battery-light")}
        />

        {/* hatch: a round door that swings open onto space */}
        <g
          className="hatch"
          role="img"
          aria-label={hatchOpen ? "Hatch: open" : "Hatch: shut"}
        >
          <Cut d={circle(540, 150, 64)} fill="#9aa7ab" lift={5} />
          <path d={circle(540, 150, 50)} fill="#1c2840" />
          {hatchOpen && (
            <g>
              {[
                [520, 130],
                [556, 120],
                [548, 170],
                [528, 168],
                [566, 150],
              ].map(([x, y], i) => (
                <path key={i} d={circle(x, y, 2)} fill="#fff6d5" />
              ))}
            </g>
          )}
          <g className={`hatch-door ${hatchOpen ? "open" : ""}`}>
            <Cut d={circle(540, 150, 50)} fill="#c4d0d4" lift={3} />
            {[0, 90, 180, 270].map((a) => (
              <path
                key={a}
                d={circle(
                  540 + 38 * Math.cos((a * Math.PI) / 180),
                  150 + 38 * Math.sin((a * Math.PI) / 180),
                  4,
                )}
                fill="#8a979b"
              />
            ))}
            <path d={rr(522, 144, 36, 12, 6)} fill="#8a979b" />
          </g>
          <Cut d={rr(492, 228, 96, 28, 8)} fill={INK} lift={2} />
          <text
            x="540"
            y="247"
            textAnchor="middle"
            fontSize="15"
            fontWeight="800"
            fill="#fffdf8"
          >
            {hatchOpen ? "OPEN" : "SHUT"}
          </text>
        </g>
      </svg>

      {alarm && (
        <div className="alarm-banner" role="status">
          <span aria-hidden="true">⚠</span> ALARM: FUEL SPILL
        </div>
      )}
      {robotSays && <div className="bubble robot-bubble">{robotSays}</div>}
      {watcher === "captain" && (
        <div className="watcher" data-watcher="captain">
          <Avatar speaker="captain" /> The captain is watching the gauge
        </div>
      )}
      {show?.includes("battery-light") && (
        <div className="evidence-tag battery-tag" data-evidence="battery-light">
          Battery light: <b>OK</b>
        </div>
      )}

      {hotspots?.gauge && (
        <button
          type="button"
          className={`hotspot hotspot-gauge ${looked?.gauge ? "looked" : ""} ${glow?.includes("gauge") ? "glow" : ""}`}
          onClick={hotspots.gauge}
          aria-label={`Fuel gauge: ${gaugeWord(fuel, CAPACITY)}. ${looked?.gauge ? "Looked" : "Tap to look"}`}
        >
          <span className="look-tag">
            {looked?.gauge ? "✓ Looked" : "Tap to look"}
          </span>
        </button>
      )}
    </div>
  );
}
