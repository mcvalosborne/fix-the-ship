import pipData from "../pip/pip.json";
import {
  ARROWS,
  runMoves,
  type Level,
  type Move,
  type PipModule,
} from "../engine/pip.ts";

// Teacher notes for the KS1 module. The level table and its answers are worked
// out from the level file, so they always match the game.

const pip = pipData as unknown as PipModule;
const ARROW: Record<Move, string> = {
  up: "↑ up",
  down: "↓ down",
  left: "← left",
  right: "→ right",
  stop: "■ stop",
};
const list = (moves: (Move | null)[]) =>
  moves.map((m) => (m ? ARROW[m] : "–")).join(", ");
const where = ([col, row]: [number, number]) =>
  `row ${row + 1}, square ${col + 1}`;

/** Try every list of arrows that fills the boxes; return the first that reaches the spanner. */
function solve(level: Level): Move[] | null {
  const go = (prefix: Move[]): Move[] | null => {
    if (prefix.length === level.boxes)
      return runMoves(level.grid, prefix).outcome === "reached" ? prefix : null;
    for (const m of ARROWS) {
      const found = go([...prefix, m]);
      if (found) return found;
    }
    return null;
  };
  return go([]);
}

function answer(level: Level): string {
  const given = level.given ?? [];
  switch (level.mode) {
    case "build": {
      const s = solve(level);
      return s ? `One way: ${list(s)}.` : "";
    }
    case "predict":
      {
      const run = runMoves(level.grid, given);
      return `Pip lands on ${where(run.end)}${run.outcome === "reached" ? ", on the spanner" : ""}.`;
    }
    case "fix":
      for (let i = 0; i < given.length; i++)
        for (const m of level.palette)
          if (
            m !== given[i] &&
            runMoves(
              level.grid,
              given.map((g, j) => (j === i ? m : g)),
            ).outcome === "reached"
          )
            return `Box ${i + 1} (${ARROW[given[i]!]}) is the bug. Change it to ${ARROW[m]}.`;
      return "";
    case "stop":
      for (let i = 0; i < given.length; i++)
        if (
          runMoves(
            level.grid,
            given.map((g, j) => (j === i ? "stop" : g)),
          ).outcome === "reached"
        )
          return `Put stop in box ${i + 1}. Pip hops ${i} time${i === 1 ? "" : "s"}, then stops on the spanner.`;
      return "";
  }
}

const TEACHES: Record<string, string> = {
    predict: "Predicting what a program will do before running it.",
  fix: "Debugging: finding the one instruction that went the wrong way.",
  stop: "A first taste of a stopping rule (the idea in Chapter 1).",
};
const WHAT: Record<string, (l: Level) => string> = {
  build: (l) =>
    `Fills ${l.boxes === 1 ? "one box" : `${l.boxes} boxes`} with arrow cards, then presses Go.`,
  predict: () =>
    "Sees Pip's arrows, taps the square where Pip will land, then presses Go.",
  fix: () =>
    "Presses Go and watches Pip bump into a crate, taps the arrow that went the wrong way, swaps it.",
  stop: () =>
    "Watches Pip hop past the spanner, then puts a stop card in the right box.",
};

export function PipNotes() {
  return (
    <div className="part part-pip">
      <h2 className="part-title">Part 1 · Hop, Pip, hop!</h2>
      <p className="sub">
        KS1 Computing · one 30-minute session · ages 5 to 7, designed for Year 1
        · works best with an adult nearby
      </p>

      <section>
        <h3>Learning objective</h3>
        <p>
          <strong>
            Children can give a robot a short list of instructions, predict
            where it will go, and fix an instruction that sends it the wrong
            way.
          </strong>{" "}
          It is the same idea as floor robots and arrow cards, on screen.
        </p>
        <p>
          It supports these statements from the KS1 Computing programme of study
          (England):
        </p>
        <ul>
          <li>
            Understand what algorithms are, how they are implemented as programs
            on digital devices, and that programs execute by following precise
            and unambiguous instructions.
          </li>
          <li>Create and debug simple programs.</li>
          <li>
            Use logical reasoning to predict the behaviour of simple programs.
          </li>
        </ul>
        <p className="small">
          <strong>Words to use:</strong> instruction, program (a list of
          instructions), bug (an instruction that does the wrong thing), debug
          (find and fix it), predict (say what will happen first).
        </p>
      </section>

      <section>
        <h3>Session plan (30 minutes)</h3>
        <table className="plan">
          <tbody>
            <tr>
              <th>10 min</th>
              <td>
                <strong>Unplugged first: program your teacher.</strong> See the
                activity below. Children remember this part most, and it makes
                the screen version obvious.
              </td>
            </tr>
            <tr>
              <th>12 min</th>
              <td>
                <strong>Play the five levels</strong>, alone or in pairs. Every
                line is read aloud, so children do not need to read. Headphones
                help in a busy room. Pairs can take turns: one taps, one
                predicts.
              </td>
            </tr>
            <tr>
              <th>8 min</th>
              <td>
                <strong>Talk</strong> using the prompts below. End with: "Pip
                does exactly what the arrows say. If Pip goes the wrong way, we
                find the bug and fix it."
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h3>The five levels</h3>
        <p className="small">
          Each level takes one to three minutes. The deck is 4 squares by 4. Pip
          has to reach the spanner. Tapping an arrow card drops it into the next
          empty box in "Pip's boxes"; tapping a filled box empties it.
        </p>
        <table className="levels">
          <thead>
            <tr>
              <th>Level</th>
              <th>What the child does</th>
              <th>What it teaches</th>
              <th>Answer</th>
            </tr>
          </thead>
          <tbody>
            {pip.levels.map((l, i) => (
              <tr key={l.id}>
                <th>{i + 1}</th>
                <td>{WHAT[l.mode](l)}</td>
                <td>{l.mode === 'build' ? (l.boxes === 1 ? 'A command makes the robot move.' : 'Order: the robot does the instructions one by one, in order.') : TEACHES[l.mode]}</td>
                <td>{answer(l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small">
          <strong>Help built into the game.</strong> A strip at the top shows
          the steps ("Tap an arrow card → It hops into Pip's box → Tap Go!")
          with the current step lit. On levels that bring in something new, a
          bouncing yellow arrow points at what to tap next. When Pip bumps into
          something or stops in the wrong place, the game says what happened
          ("Boing! Pip bumped into something.") and the child can change an
          arrow and try again, as many times as they like. There is no score,
          timer or "wrong". After a success the game moves on by itself.
        </p>
      </section>

      <section>
        <h3>Talk prompts</h3>
        <ul>
          <li>
            Why did Pip go that way? (Pip did exactly what the arrows said.)
          </li>
          <li>Which arrow was the bug? How did you know?</li>
          <li>
            Before you pressed Go, where did you think Pip would land? Were you
            right?
          </li>
          <li>
            On the last level Pip kept hopping. What did the stop card do?
          </li>
          <li>
            What else follows instructions exactly? (A recipe, a washing
            machine, a game of Simon says.)
          </li>
        </ul>
      </section>

      <section>
        <h3>Unplugged activity: program your teacher (10 minutes)</h3>
        <p>
          You need a grid on the floor (masking tape, or 9 to 16 sheets of
          paper), a soft toy or picture as the "spanner", and arrow cards (↑ ↓ ←
          →). Agree which wall is "up", so ↑ always means one step towards it, just like on the screen.
        </p>
        <ol>
          <li>
            You are the robot. Children lay out arrow cards to get you to the
            spanner. Do <em>exactly</em> what the cards say, one at a time,
            saying "Hop!" each step. If they lead you off the grid or into a
            chair, stop and look puzzled.
          </li>
          <li>
            Ask: "Did I do what the cards said?" Let them find the card that
            sent you the wrong way, swap it, and run it again.
          </li>
          <li>
            Swap roles. You lay the cards, and sneak in one wrong arrow. A child
            is the robot. Before they move, the class predicts where they will
            end up. Then they find the bug.
          </li>
          <li>
            Finish with a long row of ↑ cards: the robot keeps going, so add a
            stop card in the right place.
          </li>
        </ol>
      </section>
    </div>
  );
}
