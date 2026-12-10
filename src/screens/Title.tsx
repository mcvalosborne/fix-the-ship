import { TitleShip } from "../art/TitleShip.tsx";
import { primeAudio } from "../audio/player.ts";
import { ReadAloudToggle } from "../components/ReadAloudToggle.tsx";
import { Pip } from "../art/pip/PipBoard.tsx";
interface Props {
  canCarryOn: boolean;
  onStart: () => void;
  onCarryOn: () => void;
  onPip: () => void;
}

export function Title({ canCarryOn, onStart, onCarryOn, onPip }: Props) {
  return (
    <main className="app title-screen">
      <TitleShip />
      <h1>Fix the Ship</h1>
      <p className="tagline">
        The robot crew have gone wrong. Can you fix them?
      </p>
      <div className="title-buttons">
        {canCarryOn ? (
          <>
            <button type="button" className="primary" onClick={() => {
                primeAudio();
                onCarryOn();
              }}>
              Carry on <span aria-hidden="true">→</span>
            </button>
            <button type="button" onClick={() => {
              primeAudio();
              onStart();
            }}>
              Start again
            </button>
          </>
        ) : (
          <button type="button" className="primary" onClick={() => {
              primeAudio();
              onStart();
            }}>
            Start <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
      <button
        type="button"
        className="pip-start"
        onClick={() => {
          primeAudio();
          onPip();
        }}
      >
        <svg viewBox="0 0 100 100" width="44" height="44" aria-hidden="true">
          <Pip />
        </svg>
        Little crew: PIP <span className="pip-age">(ages 5 to 7)</span>
      </button>
      <ReadAloudToggle />
      <a className="teacher-link" href="teacher/">
        For teachers
      </a>
    </main>
  );
}
