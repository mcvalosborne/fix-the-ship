import { TitleShip } from "../art/TitleShip.tsx";
interface Props {
  canCarryOn: boolean;
  onStart: () => void;
  onCarryOn: () => void;
}

export function Title({ canCarryOn, onStart, onCarryOn }: Props) {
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
            <button type="button" className="primary" onClick={onCarryOn}>
              Carry on <span aria-hidden="true">→</span>
            </button>
            <button type="button" onClick={onStart}>
              Start again
            </button>
          </>
        ) : (
          <button type="button" className="primary" onClick={onStart}>
            Start <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </main>
  );
}
