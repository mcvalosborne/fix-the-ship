import { TitleShip } from "../art/TitleShip.tsx";
import { Pip } from "../art/pip/PipBoard.tsx";
import { Avatar } from "../art/paper.tsx";
import { primeAudio } from "../audio/player.ts";
import { ReadAloudToggle } from "../components/ReadAloudToggle.tsx";

interface Mission {
  /** Spoken name used in button labels, e.g. "Pip" or "the robot crew". */
  name: string;
  canCarryOn: boolean;
  onStart: () => void;
  onCarryOn: () => void;
}

interface Props {
  pip: Mission;
  crew: Mission;
}

/** Start or carry on one mission. Every tap also unlocks sound on iPads. */
function MissionButtons({ m }: { m: Mission }) {
  const tap = (fn: () => void) => () => {
    primeAudio();
    fn();
  };
  return (
    <div className="mission-buttons">
      {m.canCarryOn ? (
        <>
          <button
            type="button"
            className="primary"
            onClick={tap(m.onCarryOn)}
            aria-label={`Carry on with ${m.name}`}
          >
            Carry on <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            onClick={tap(m.onStart)}
            aria-label={`Start again: ${m.name}`}
          >
            Start again
          </button>
        </>
      ) : (
        <button
          type="button"
          className="primary"
          onClick={tap(m.onStart)}
          aria-label={`Start ${m.name}`}
        >
          Start <span aria-hidden="true">→</span>
        </button>
      )}
    </div>
  );
}

export function Title({ pip, crew }: Props) {
  return (
    <main className="app title-screen">
      <TitleShip />
      <h1>Fix the Ship</h1>
      <div className="missions">
        <section className="mission mission-pip" aria-labelledby="mission-pip">
          <span className="mission-stage">Key Stage 1 · ages 5 to 7</span>
          <svg viewBox="0 0 100 100" width="84" height="84" aria-hidden="true">
            <Pip />
          </svg>
          <h2 id="mission-pip">Hop, Pip, hop!</h2>
          <p>Help Pip hop to the spanner with arrow cards.</p>
          <MissionButtons m={pip} />
        </section>
        <section
          className="mission mission-crew"
          aria-labelledby="mission-crew"
        >
          <span className="mission-stage">Key Stage 2 · ages 7 to 11</span>
          <span className="mission-art" aria-hidden="true">
            <Avatar speaker="engine-1" />
            <Avatar speaker="captain" />
            <Avatar speaker="computer" />
          </span>
          <h2 id="mission-crew">The robot crew</h2>
          <p>The robots have gone wrong. Can you fix them?</p>
          <MissionButtons m={crew} />
        </section>
      </div>
      <ReadAloudToggle />
      <a className="teacher-link" href="teacher/">
        For teachers
      </a>
      <p className="signature">Made by @mcval</p>
    </main>
  );
}
