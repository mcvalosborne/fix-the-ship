import { useEffect, useMemo, useRef, useState } from 'react';
import { Pip, PipBoard, MoveIcon } from '../art/pip/PipBoard.tsx';
import { playSfx } from '../audio/chirps.ts';
import { stop as stopNarration } from '../audio/player.ts';
import { Narration } from '../components/Narration.tsx';
import { ReadAloudToggle } from '../components/ReadAloudToggle.tsx';
import type { Line } from '../engine/chapter.ts';
import type { ShipState } from '../engine/simulator.ts';
import {
  CARD_WORDS,
  runMoves,
  type Cell,
  type Frame,
  type Level,
  type Move,
  type PipModule,
  type PipRun,
} from '../engine/pip.ts';
import { ADVANCE_PAUSE_MS, useLater, useReadAloud, useSayOnArrival } from '../hooks/useReadAloud.ts';
import { useRun } from '../hooks/useRun.ts';

const STEP_MS = 450;
type Phase = 'edit' | 'running' | 'result';

interface Props {
  module: PipModule;
  levelIndex: number;
  onLevel: (index: number) => void;
  onDone: () => void;
  onExit: () => void;
}

/** One level at a time; the key remounts it fresh when the level changes. */
export function PipGame({ module, levelIndex, onLevel, onDone, onExit }: Props) {
  const done = levelIndex >= module.levels.length;
  return (
    <main className="app pip-screen">
      <header className="scene-head pip-head">
        <h2 tabIndex={-1} className="pip-title">
          Hop, PIP, hop!
        </h2>
        <ol className="beats" aria-label="Levels">
          {module.levels.map((l, i) => (
            <li key={l.id} aria-current={i === levelIndex ? 'step' : undefined} className={i < levelIndex ? 'done' : ''}>
              <span className="beat-num">{i < levelIndex ? '✓' : i + 1}</span>
              <span className="sr-only">{i < levelIndex ? ' done' : ''}</span>
            </li>
          ))}
        </ol>
        <ReadAloudToggle />
      </header>
      {done ? (
        <PipDone module={module} onAgain={() => onLevel(0)} onDone={onDone} />
      ) : (
        <PipLevel
          key={module.levels[levelIndex].id}
          module={module}
          level={module.levels[levelIndex]}
          first={levelIndex === 0}
          number={levelIndex + 1}
          onNext={() => {
            stopNarration();
            onLevel(levelIndex + 1);
          }}
        />
      )}
      <button type="button" className="pip-exit" onClick={onExit}>
        Back to start
      </button>
    </main>
  );
}

function PipLevel({ module, level, first, number, onNext }: {
  number: number; module: PipModule; level: Level; first: boolean; onNext: () => void }) {
  const given = level.given ?? Array<Move | null>(level.boxes).fill(null);
  const [program, setProgram] = useState<(Move | null)[]>(level.mode === 'build' ? Array(level.boxes).fill(null) : [...given]);
  const [selected, setSelected] = useState<number | null>(null);
  const [guess, setGuess] = useState<Cell | null>(null);
  const [phase, setPhase] = useState<Phase>('edit');
  const [run, setRun] = useState<PipRun | null>(null);
  const [runCount, setRunCount] = useState(0);
  const [result, setResult] = useState<Line[]>([]);
  const { say } = useReadAloud(module.id);
  const later = useLater();
  const heading = useRef<HTMLParagraphElement>(null);

  const arrival = useMemo(() => [...(first ? module.intro : []), ...level.lines], [first, module, level]);
  useSayOnArrival(say, arrival, level.id);
  useEffect(() => heading.current?.focus(), []);

  const frames = (run?.frames ?? [{ x: level.grid.start[0], y: level.grid.start[1], box: -1 }]) as Frame[];
  const { frame, index, done } = useRun(frames as unknown as ShipState[], STEP_MS, runCount);
  const at = frame as unknown as Frame;
  const showRun = phase !== 'edit';
  const pipAt = showRun ? at : { x: level.grid.start[0], y: level.grid.start[1], box: -1 };

  // A hop sound for each step, and a boing for a bump.
  useEffect(() => {
    if (phase !== 'running' || index === 0) return;
    playSfx(at.bump ? 'boing' : 'hop');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase]);

  const reached = run?.outcome === 'reached';
  const guessedRight = !!guess && !!run && run.end[0] === guess[0] && run.end[1] === guess[1];
  const canMoveOn = phase === 'result' && (reached || level.mode === 'predict');

  // When PIP finishes: say what happened, and move on by itself after a success.
  useEffect(() => {
    if (phase !== 'running' || !done || !run) return;
    setPhase('result');
    const lines =
      level.mode === 'predict'
        ? module.say[guessedRight ? 'guessYes' : 'guessNo']
        : module.say[run.outcome];
    setResult(lines);
    if (run.outcome === 'reached') playSfx('yay');
    const moveOn = level.mode === 'predict' || run.outcome === 'reached';
    void say(lines, `result:${runCount}`).then((finished) => {
      if (finished && moveOn) later(onNext, ADVANCE_PAUSE_MS);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, done]);

  const edit = (next: (Move | null)[]) => {
    setProgram(next);
    setPhase('edit');
    setResult([]);
  };

  const tapBox = (i: number) => {
    if (phase === 'running') return;
    if (level.mode === 'build') {
      if (program[i]) edit(program.map((m, j) => (j === i ? null : m)));
    } else if (level.mode === 'fix') {
      setSelected(selected === i ? null : i);
    } else if (level.mode === 'stop') {
      edit(given.map((m, j) => (j === i && program[i] !== 'stop' ? 'stop' : m)));
    }
  };

  const tapCard = (card: Move) => {
    if (phase === 'running') return;
    if (level.mode === 'build') {
      const empty = program.indexOf(null);
      const at = empty === -1 ? program.length - 1 : empty;
      edit(program.map((m, j) => (j === at ? card : m)));
    } else if (level.mode === 'fix' && selected !== null) {
      edit(program.map((m, j) => (j === selected ? card : m)));
      setSelected(null);
    }
  };

  const go = () => {
    if (phase === 'running') return;
    stopNarration();
    setRun(runMoves(level.grid, program));
    setRunCount((n) => n + 1);
    setPhase('running');
    setResult([]);
  };

  const canGo =
    phase !== 'running' &&
    (level.mode === 'build' ? program.some(Boolean) : level.mode === 'predict' ? !!guess : true);

  const trail: Cell[] = showRun
    ? frames
        .slice(1, index + 1)
        .filter((f) => !f.bump)
        .map((f) => [f.x, f.y])
    : [];
  const mood = phase === 'result' && reached ? 'happy' : showRun && at.bump ? 'bump' : 'idle';
  const runningBox = phase === 'running' ? at.box : -1;
  const lockedBoxes = level.mode === 'predict' || phase === 'running';

  return (
    <section className="scene-body with-art pip-body">
      <div className="scene-art">
        <PipBoard
          grid={level.grid}
          pip={pipAt}
          mood={mood}
          trail={trail}
          guess={level.mode === 'predict' ? guess : null}
          onPick={level.mode === 'predict' && phase === 'edit' ? (c) => setGuess(c) : undefined}
          hasSpanner={phase === 'result' && reached}
        />
      </div>
      <div className="scene-text">
        <p ref={heading} tabIndex={-1} className="sr-only">
          Level {number}
        </p>
        {/* Only the newest lines: what to do, or what just happened. */}
        <Narration
          key={result.length ? `r${runCount}` : 'arrival'}
          lines={result.length ? result : arrival}
          speakers={module.speakers}
          chapterId={module.id}
        />

        <div className="pip-program" role="group" aria-label="PIP's arrows">
          {program.map((m, i) => (
            <button
              key={i}
              type="button"
              className={`pip-box ${m ? 'filled' : 'empty'} ${m === 'stop' ? 'is-stop' : ''} ${selected === i ? 'selected' : ''} ${runningBox === i ? 'running' : ''}`}
              aria-label={`Box ${i + 1}: ${m ? CARD_WORDS[m] : 'empty'}`}
              aria-pressed={level.mode === 'fix' ? selected === i : undefined}
              disabled={lockedBoxes || (level.mode === 'build' && !m)}
              onClick={() => tapBox(i)}
              data-box={i}
            >
              {m ? (
                <>
                  <MoveIcon move={m} />
                  <span className="pip-word">{CARD_WORDS[m]}</span>
                </>
              ) : (
                <span className="pip-num">{i + 1}</span>
              )}
            </button>
          ))}
        </div>

        {(level.mode === 'build' || level.mode === 'fix') && (
          <div className="pip-cards" role="group" aria-label="Arrow cards">
            {level.palette.map((card) => (
              <button
                key={card}
                type="button"
                className="pip-card"
                onClick={() => tapCard(card)}
                disabled={phase === 'running' || (level.mode === 'fix' && selected === null)}
                data-card={card}
              >
                <MoveIcon move={card} size={44} />
                <span className="pip-word">{CARD_WORDS[card]}</span>
              </button>
            ))}
          </div>
        )}

        <div className="pip-actions">
          {canMoveOn ? (
            <button type="button" className="primary pip-go" onClick={onNext}>
              Next <span aria-hidden="true">→</span>
            </button>
          ) : (
            <button type="button" className="primary pip-go" onClick={go} disabled={!canGo}>
              Go!
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function PipDone({ module, onAgain, onDone }: { module: PipModule; onAgain: () => void; onDone: () => void }) {
  const { say } = useReadAloud(module.id);
  useSayOnArrival(say, module.outro, 'outro');
  useEffect(() => playSfx('yay'), []);
  return (
    <section className="scene-body with-art pip-body">
      <div className="scene-art pip-done-art">
        <svg viewBox="0 0 100 100" width="280" height="280" role="img" aria-label="PIP, happy">
          <Pip mood="happy" />
        </svg>
      </div>
      <div className="scene-text">
        <Narration lines={module.outro} speakers={module.speakers} chapterId={module.id} />
        <div className="pip-actions">
          <button type="button" onClick={onAgain}>
            Play again
          </button>
          <button type="button" className="primary" onClick={onDone}>
            Done <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
