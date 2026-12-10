import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pip, PipBoard, MoveIcon } from '../art/pip/PipBoard.tsx';
import { playSfx } from '../audio/chirps.ts';
import { stop as stopNarration } from '../audio/player.ts';
import { Narration } from '../components/Narration.tsx';
import { ReadAloudToggle } from '../components/ReadAloudToggle.tsx';
import { MainMenuButton } from '../components/MainMenuButton.tsx';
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
import { prefersReducedMotion, useRun } from '../hooks/useRun.ts';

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
          Hop, Pip, hop!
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
      <MainMenuButton onClick={onExit} />
    </main>
  );
}

/** What to do next on this level: the step strip, and where the pointer goes. */
function guide(
  level: Level,
  state: { program: (Move | null)[]; given: (Move | null)[]; selected: number | null; guess: Cell | null; ran: boolean },
): { steps: string[]; now: number; point: string } {
  const go = '.pip-go';
  const { program, given, selected, guess, ran } = state;
  switch (level.mode) {
    case 'build': {
      const any = program.some(Boolean);
      return {
        steps: ['Tap an arrow card', "It hops into Pip's box", 'Tap Go!'],
        now: any ? 2 : 0,
        point: any ? go : level.coachCard ? `[data-card="${level.coachCard}"]` : '.pip-cards',
      };
    }
    case 'predict':
      return { steps: ['Tap a square', 'Tap Go!'], now: guess ? 1 : 0, point: guess ? go : '.pip-board' };
    case 'fix': {
      const changed = program.some((m, i) => m !== given[i]);
      const now = !ran ? 0 : selected !== null ? 2 : changed ? 3 : 1;
      return {
        steps: ['Tap Go to watch Pip', 'Tap the bug', 'Tap a new arrow', 'Tap Go!'],
        now,
        point: [go, '.pip-program', '.pip-cards', go][now],
      };
    }
    case 'stop': {
      const now = !ran ? 0 : program.includes('stop') ? 2 : 1;
      return { steps: ['Tap Go to watch Pip', 'Tap a box for stop', 'Tap Go!'], now, point: [go, '.pip-program', go][now] };
    }
  }
}

/** A bouncing "tap here" pointer above an element. Never blocks taps. */
function Pointer({ host, target, deps }: { host: React.RefObject<HTMLElement | null>; target: string | null; deps: unknown[] }) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const h = host.current;
      const el = target ? h?.querySelector(target) : null;
      if (!h || !el) return setPos(null);
      const a = h.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const above = b.top - a.top - 58;
      setPos({ left: b.left - a.left + b.width / 2 - 24, top: above >= 0 ? above : b.top - a.top + 8 });
    };
    // The container's ref is attached after this child's first layout pass,
    // so measure again on the next frame.
    place();
    const frame = requestAnimationFrame(place);
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, ...deps]);
  if (!pos) return null;
  return (
    <div className="pip-pointer" style={{ left: pos.left, top: pos.top }} aria-hidden="true">
      <svg viewBox="0 0 48 52" width="48" height="52">
        <circle cx="24" cy="22" r="21" fill="#e0a526" stroke="#22304a" strokeWidth="3" />
        <path d="M24 10 V32 M14 23 L24 33 L34 23" stroke="#22304a" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/** Fly a copy of a tapped card into its box, so the child sees where it went. */
function flyCard(from: HTMLElement, to: HTMLElement, done: () => void) {
  if (prefersReducedMotion() || !from.animate) return done();
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('data-card');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('tabindex', '-1');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    margin: '0',
    zIndex: '50',
    pointerEvents: 'none',
  });
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1)' },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 30}px) scale(1.1)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${b.width / a.width})` },
    ],
    { duration: 420, easing: 'ease-in-out' },
  );
  anim.onfinish = () => {
    ghost.remove();
    done();
  };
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
  const [landing, setLanding] = useState<number | null>(null);
  const flight = useRef<{ from: HTMLElement; box: number } | null>(null);
  const host = useRef<HTMLElement>(null);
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

  // When Pip finishes: say what happened, and move on by itself after a success.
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

  // After a card lands in the program, fly a copy of it there.
  useLayoutEffect(() => {
    const f = flight.current;
    flight.current = null;
    const box = f && host.current?.querySelector<HTMLElement>(`[data-box="${f.box}"]`);
    if (!f || !box) return;
    setLanding(f.box);
    flyCard(f.from, box, () => setLanding(null));
  }, [program]);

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

  const tapCard = (card: Move, from: HTMLElement) => {
    if (phase === 'running') return;
    if (level.mode === 'build') {
      const empty = program.indexOf(null);
      const box = empty === -1 ? program.length - 1 : empty;
      flight.current = { from, box };
      edit(program.map((m, j) => (j === box ? card : m)));
    } else if (level.mode === 'fix' && selected !== null) {
      flight.current = { from, box: selected };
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

  const g = guide(level, { program, given, selected, guess, ran: runCount > 0 });
  const allDone = canMoveOn;
  const point = phase === 'running' || landing !== null ? null : allDone ? '.pip-go' : level.coach ? g.point : null;

  return (
    <section className="scene-body with-art pip-body" ref={host}>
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

        <ol className="pip-steps" aria-label="What to do">
          {g.steps.map((step, i) => (
            <li
              key={step}
              className={allDone || i < g.now ? 'done' : i === g.now ? 'now' : ''}
              aria-current={!allDone && i === g.now ? 'step' : undefined}
            >
              <span className="pip-step-num">{allDone || i < g.now ? '✓' : i + 1}</span>
              {step}
            </li>
          ))}
        </ol>

        {/* Only the newest lines: what to do, or what just happened. */}
        <Narration
          key={result.length ? `r${runCount}` : 'arrival'}
          lines={result.length ? result : arrival}
          speakers={module.speakers}
          chapterId={module.id}
        />

        <div className="pip-rail">
          <span className="pip-rail-label" aria-hidden="true">
            Pip's boxes
          </span>
          <div className="pip-program" role="group" aria-label="Pip's boxes">
            {program.map((m, i) => (
              <button
                key={i}
                type="button"
                className={`pip-box ${m ? 'filled' : 'empty'} ${m === 'stop' ? 'is-stop' : ''} ${selected === i ? 'selected' : ''} ${runningBox === i ? 'running' : ''} ${landing === i ? 'landing' : ''}`}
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
        </div>

        {(level.mode === 'build' || level.mode === 'fix') && (
          <div className="pip-tray">
            <span className="pip-tray-label" aria-hidden="true">
              <MoveIcon move="up" size={18} /> Tap a card to put it in a box
            </span>
            <div className="pip-cards" role="group" aria-label="Arrow cards">
              {level.palette.map((card) => (
                <button
                  key={card}
                  type="button"
                  className="pip-card"
                  onClick={(e) => tapCard(card, e.currentTarget)}
                  disabled={phase === 'running' || (level.mode === 'fix' && selected === null)}
                  data-card={card}
                >
                  <MoveIcon move={card} size={40} />
                  <span className="pip-word">{CARD_WORDS[card]}</span>
                </button>
              ))}
            </div>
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
      <Pointer host={host} target={point} deps={[program, phase, result.length, selected, guess]} />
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
        <svg viewBox="0 0 100 100" width="280" height="280" role="img" aria-label="Pip, happy">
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
