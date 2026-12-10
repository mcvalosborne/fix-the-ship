import ch1 from "../chapters/ch1-engine.json";
import { PipNotes } from "./PipNotes.tsx";
import type { OutcomeKind } from "../engine/simulator.ts";

// Printable teacher notes (A4). Written for a teacher with no other prep.
// The rule table is built from the chapter file, so it always matches the game.

const WHAT_HAPPENS: Record<OutcomeKind, string> = {
  success: "Fills the tank to 10 and stops by itself.",
  "needs-watcher":
    "Works, but only because the captain watches the gauge. Accepted as a partial fix; the game asks whether ENGINE-1 could stop by itself.",
  "stops-too-soon":
    "Stops straight away. The check is true before the loop starts, so nothing is added.",
  "never-stops":
    "Never fills the tank, so it never stops. The ship ends the test after 30 steps.",
};

type Ch = typeof ch1;
const fix = (ch1 as Ch).scenes.find((s) => s.beat === "fix") as Extract<
  Ch["scenes"][number],
  { outcomes: object }
>;
const label = (id: string) =>
  [...ch1.simulation.actions, ...ch1.simulation.conditions].find(
    (x) => x.id === id,
  )?.label ?? id;
const rows = Object.entries(
  fix.outcomes as Record<string, { kind: OutcomeKind }>,
).map(([key, o]) => {
  const [action, condition] = key.split("|");
  return {
    rule: `REPEAT ${label(action)} UNTIL ${label(condition)}`,
    kind: o.kind,
  };
});

export function TeacherNotes() {
  return (
    <main className="notes">
      <nav className="screen-only">
        <a href="../">← Back to the game</a>
        <button type="button" onClick={() => window.print()}>
          Print these notes
        </button>
      </nav>

      <header>
        <h1>Fix the Ship: teacher notes</h1>
        <p className="sub">
          Two missions. Part 1, Hop, Pip, hop!, is for ages 5 to 7 (KS1). Part
          2, the robot crew, is for ages 7 to 11 (KS2). The data and safety
          statement at the end covers both.
        </p>
      </header>

      <PipNotes />

      <div className="part part-crew">
        <h2 className="part-title">Part 2 · The robot crew</h2>
        <p className="sub">
          Chapter 1: ENGINE-1 and the missing stopping rule · KS2 Computing ·
          one 45-minute lesson · ages 7 to 11, designed for Year 4
        </p>

      <section>
        <h3>1. Learning objective</h3>
        <p>
          <strong>
            Children can explain that a loop needs a stopping rule, and fix a
            loop that never stops.
          </strong>{" "}
          For the curious, the grown-up name for a stopping rule is a{" "}
          <em>loop condition</em>.
        </p>
        <p>
          It supports these statements from the KS2 Computing programme of study
          (England):
        </p>
        <ul>
          <li>
            Design, write and debug programs that accomplish specific goals,
            including controlling or simulating physical systems.
          </li>
          <li>Use sequence, selection, and repetition in programs.</li>
          <li>
            Use logical reasoning to explain how some simple algorithms work and
            to detect and correct errors in algorithms and programs.
          </li>
        </ul>
      </section>

      <section>
        <h3>2. Lesson plan (45 minutes)</h3>
        <table className="plan">
          <tbody>
            <tr>
              <th>5 min</th>
              <td>
                <strong>Intro.</strong> "Robots only do exactly what their rules
                say. Today a robot on our ship has a rule with something
                missing." Do not explain loops yet; the game does that.
              </td>
            </tr>
            <tr>
              <th>20 min</th>
              <td>
                <strong>Play Chapter 1</strong>, alone or in pairs. The
                chapter is designed to take under 20 minutes. Early finishers try every
                rule in the table below and predict each one before pressing
                Test.
              </td>
            </tr>
            <tr>
              <th>15 min</th>
              <td>
                <strong>Discussion</strong> using the prompts below. Then the
                unplugged activity if there is room to move.
              </td>
            </tr>
            <tr>
              <th>5 min</th>
              <td>
                <strong>Wrap-up.</strong> Each child finishes the sentence: "A
                loop needs a stopping rule because…"
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h3>What happens in the game</h3>
        <ol className="beats">
          <li>
            <strong>Alarm.</strong> The captain reports fuel spilling. ENGINE-1
            keeps saying "Adding fuel!".
          </li>
          <li>
            <strong>Look closer.</strong> The gauge says FULL, and ENGINE-1's
            rule card says only <code>REPEAT: add fuel</code>.
          </li>
          <li>
            <strong>Why?</strong> Three ideas. The two that don't fit show
            evidence (the battery light is OK, the fuel is the usual colour) and
            are ruled out. The game never says "wrong".
          </li>
          <li>
            <strong>Fix it.</strong> Children build{" "}
            <code>REPEAT [do] UNTIL [check]</code> from five blocks and press
            Test. The ship plays the rule out, step by step.
          </li>
        </ol>
        <table className="rules">
          <thead>
            <tr>
              <th>Rule</th>
              <th>What happens</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.rule} className={r.kind === "success" ? "answer" : ""}>
                <td>
                  <code>{r.rule}</code>
                </td>
                <td>{WHAT_HAPPENS[r.kind]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small">
          <strong>Help built into the game.</strong> If a child sits still, the
          ship computer suggests what to try. After two tests that don't work,
          ENGINE-1 gives a clue. After three, the right block is highlighted.
          With Read aloud on (the default), every line is spoken and the game
          moves on by itself when there is nothing to choose. Headphones help in
          a busy room. Turn Read aloud off from the switch at the top of the
          screen.
        </p>
      </section>

      <section>
        <h3>3. Discussion prompts</h3>
        <ul>
          <li>Why did ENGINE-1 keep going even though the tank was full?</li>
          <li>
            What did "UNTIL tank is empty" do? Why did it stop before adding any
            fuel?
          </li>
          <li>
            "UNTIL the captain says stop" worked. Why is it better if ENGINE-1
            can stop by itself?
          </li>
          <li>
            What other machines need a stopping rule? (A kettle, a washing
            machine, a bath tap, a microwave.)
          </li>
          <li>
            Can you think of a loop that should never stop? (Traffic lights, a
            heartbeat, a clock.)
          </li>
          <li>
            Which idea did you try first in "Why?" What made you change your
            mind?
          </li>
        </ul>
      </section>

      <section>
        <h3>4. Unplugged activity: be ENGINE-1 (10 minutes)</h3>
        <p>
          You need a box or tub that holds about 10 cubes or bricks, a pile of
          20 or more, and three rule cards.
        </p>
        <ol>
          <li>
            One child is ENGINE-1. Give them the card{" "}
            <code>REPEAT: add a brick</code>. They follow it exactly, saying
            "Adding a brick!" each time. Let it overflow, then call "stop". Ask:
            why didn't ENGINE-1 stop?
          </li>
          <li>
            Empty the box. New card:{" "}
            <code>REPEAT: add a brick UNTIL the box is full</code>. ENGINE-1
            checks the box before each brick. The class watches for the moment
            it stops.
          </li>
          <li>
            Challenge: <code>REPEAT: add a brick UNTIL the box is empty</code>.
            Ask the class to predict first. (It stops at once, because the box
            is already empty.)
          </li>
          <li>
            Swap roles. Children write their own rule card for another machine
            from the discussion.
          </li>
        </ol>
      </section>

      </div>

      <section className="statement">
        <h2>5. Data and safety statement</h2>
        <p className="small">
          Written so it can be copied into a data protection review.
        </p>
        <ul>
          <li>
            <strong>No personal data is collected.</strong> There are no names,
            accounts, logins, class codes or places to type.
          </li>
          <li>
            <strong>Nothing leaves the device.</strong> The game makes no
            network requests while it is played. It has no analytics, no
            cookies, no advertising and no third-party scripts. A security
            setting in the page blocks it from contacting any other website.
          </li>
          <li>
            <strong>No live AI.</strong> Every word in the game is written in
            advance. Nothing a child does is sent to an AI model. The voices
            were recorded in advance using ElevenLabs text-to-speech and are
            part of the game's files. The sound effects are made on the device.
          </li>
          <li>
            <strong>What is stored, and where.</strong> Only on the device, in
            the browser's local storage: which mission, level, chapter and
            step the child reached, and whether Read aloud is on. Clearing the browser's data
            for this site removes it. Nothing is stored on a server.
          </li>
          <li>
            <strong>No links out.</strong> Child-facing screens have no links to
            other websites. The only link is to this page.
          </li>
          <li>
            <strong>No rewards that pull children back.</strong> No points,
            coins, stars, streaks, leaderboards or timers.
          </li>
        </ul>
      </section>

      <section>
        <h2>6. Known limits of this early version</h2>
        <ul>
          <li>
            Hop, Pip, hop! (5 levels) and Chapter 1 are playable. Chapters 2 to 6 show as "Coming later".
          </li>
          <li>
            Progress is saved per device and browser. On a shared device the
            next child sees "Carry on"; press "Start again" for a fresh start.
          </li>
          <li>There is no teacher view of class progress.</li>
          <li>
            It has been tested with scripted runs in Chrome and with
            keyboard-only and touch-only play. It has not yet been playtested
            with children or tried on a 2018 iPad or a low-end Chromebook.
          </li>
          <li>
            The first visit needs an internet connection. After that the game
            and these notes work with no connection, on that device and browser.
          </li>
        </ul>
      </section>
      <p className="signature">Made by @mcval</p>
    </main>
  );
}
