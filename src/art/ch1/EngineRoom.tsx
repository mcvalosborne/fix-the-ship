// PLACEHOLDER ART (milestone 3). Final paper cut-out art replaces this in milestone 5.
import { Gauge } from "../../components/Gauge.tsx";
import type { StageProps } from "../index.ts";

const CAPACITY = 10;

export function EngineRoom({
  state,
  alarm,
  robotSays,
  hotspots,
  looked,
  show,
  watcher,
}: StageProps) {
  const fuel = Number(state.fuel ?? 0);
  const spill = Math.max(0, fuel - CAPACITY);
  const hatchOpen = Boolean(state.hatchOpen);
  const gaugeHotspot = hotspots?.gauge;

  const gauge = <Gauge level={fuel} capacity={CAPACITY} />;

  return (
    <div className={`stage engine-room ${alarm ? "alarm" : ""}`}>
      {alarm && (
        <div className="alarm-banner" role="status">
          <span aria-hidden="true">⚠</span> ALARM: FUEL SPILL
        </div>
      )}
      <div className="room">
        <div className="tank-area">
          {gaugeHotspot ? (
            <button
              type="button"
              className={`hotspot ${looked?.gauge ? "looked" : ""}`}
              onClick={gaugeHotspot}
            >
              {gauge}
              <span className="look-tag">
                {looked?.gauge ? "✓ Looked" : "Tap to look"}
              </span>
            </button>
          ) : (
            gauge
          )}
          {spill > 0 && (
            <div
              className="spill"
              style={{ width: `${Math.min(100, 30 + spill * 4)}%` }}
            >
              Fuel spilling!
            </div>
          )}
        </div>

        <div className="robot-area">
          {robotSays && <div className="bubble">{robotSays}</div>}
          <svg
            className={`robot engine-1 ${robotSays ? "busy" : ""}`}
            viewBox="0 0 120 140"
            width="120"
            height="140"
            role="img"
            aria-label="ENGINE-1, a square robot with a fuel hose"
          >
            <rect
              x="20"
              y="30"
              width="80"
              height="70"
              rx="12"
              className="robot-body"
            />
            <rect
              x="35"
              y="48"
              width="18"
              height="14"
              rx="4"
              className="robot-eye"
            />
            <rect
              x="67"
              y="48"
              width="18"
              height="14"
              rx="4"
              className="robot-eye"
            />
            <rect
              x="40"
              y="76"
              width="40"
              height="6"
              rx="3"
              className="robot-mouth"
            />
            <line x1="60" y1="30" x2="60" y2="12" className="robot-line" />
            <circle cx="60" cy="10" r="5" className="robot-light" />
            <path d="M20 70 Q0 70 4 100" className="robot-hose" />
            <rect
              x="30"
              y="100"
              width="20"
              height="30"
              rx="4"
              className="robot-body"
            />
            <rect
              x="70"
              y="100"
              width="20"
              height="30"
              rx="4"
              className="robot-body"
            />
          </svg>
          <span className="name-plate">ENGINE-1</span>
        </div>

        <div className="hatch-area">
          <div
            role="img"
            className={`hatch ${hatchOpen ? "open" : ""}`}
            aria-label={hatchOpen ? "Hatch: open" : "Hatch: shut"}
          >
            <span>{hatchOpen ? "OPEN" : "SHUT"}</span>
          </div>
          <span className="name-plate">Hatch</span>
        </div>
      </div>
      {watcher === "captain" && (
        <div className="evidence watcher" data-watcher="captain">
          <span aria-hidden="true">👀</span> The captain is watching the gauge
        </div>
      )}
      {show?.includes("battery-light") && (
        <div className="evidence" data-evidence="battery-light">
          <span className="light-ok" aria-hidden="true" /> Battery light:{" "}
          <b>OK</b>
        </div>
      )}
      {show?.includes("fuel-colour") && (
        <div className="evidence" data-evidence="fuel-colour">
          <span className="swatch" aria-hidden="true" /> Fuel colour today:{" "}
          <b>same as always</b>
        </div>
      )}
    </div>
  );
}
