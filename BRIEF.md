# Fix the Ship (working title): MVP brief for a coding agent

## Kickoff prompt

Paste this into Claude Code from an empty repo folder:

```
Read BRIEF.md in full before writing code. Build the MVP it describes, milestone by
milestone. After each milestone, run the checks listed for it and stop to show me the
result. Do not add anything listed under "Out of scope". Ask before adding any
dependency not named in the brief.
```

## What it is

A short story game for primary school children (Key Stage 2, ages 7 to 11). A spaceship is run by a crew of simple robot helpers. Each one has gone wrong in a different way. The child finds out what is wrong, works out why, and fixes the robot's rules by dragging blocks. Each fault is a real failure mode of AI agents, explained in child terms.

It teaches **debugging and computational thinking**, using AI helpers as the setting. The skill is in the KS2 Computing programme of study: "use logical reasoning to explain how some simple algorithms work and to detect and correct errors in algorithms and programs", and "use sequence, selection, and repetition in programs".

## Who it is for

- **Child:** designed for a 9-year-old. Younger children play with a teacher; older ones can use a harder mode later.
- **Teacher:** runs it in one Computing lesson. Needs a lesson plan, learning objectives and discussion prompts, or it will not be used.
- **School and local authority:** need to see that it collects no data and puts no live AI in front of children.

## MVP scope

**Chapter 1 only, end to end, in under 20 minutes.** Build the engine so chapters 2 to 6 are mostly data. Put Chapter 1 in front of three real children before designing Chapter 2.

| In the MVP | Not in the MVP |
|---|---|
| Chapter 1: ENGINE-1 and the missing stopping rule | Chapters 2 to 6 (one-line stubs only) |
| Four-beat loop: symptom, inspect, diagnose, fix and test | Accounts, logins, class codes |
| Drag-and-drop rule blocks, with tap-to-place for accessibility | Live AI model of any kind in the game |
| A rule simulator that animates what the rules do | Leaderboards, points, badges, timers |
| Narration read aloud, with captions | Teacher dashboard with class data |
| Teacher notes page (printable) | Multiplayer |
| Progress saved on the device only | Analytics, cookies, any data leaving the device |
| Works offline after first load | Native apps |

## Safeguarding rules (non-negotiable)

- No live LLM calls in the child-facing product. All text is written in advance.
- No personal data collected. No names, no free-text entry, no accounts.
- No network calls at runtime, no analytics, no third-party scripts.
- No links out of the game from child-facing screens.
- State this on the teacher page in plain words, so a school can copy it into a data protection review.

## Chapter 1: ENGINE-1 (full spec)

**Fault:** ENGINE-1 refuels the ship. Its rule is "REPEAT: add fuel". It never stops. The tank overflows and fuel floods the engine room.

**Concept taught:** a loop needs a stopping rule. (Bridge term for the curious: "loop condition".)

| Beat | What happens | What the child does |
|---|---|---|
| 1. Symptom | Captain's message: alarms, fuel spilling, ENGINE-1 repeating "Adding fuel!" | Taps to go to the engine room |
| 2. Inspect | ENGINE-1's rule card opens: `REPEAT: add fuel`. The fuel gauge shows FULL while it keeps going | Taps the gauge and the rule card to look closer |
| 3. Diagnose | "Why won't ENGINE-1 stop?" Three answers: it never checks if the tank is full / its battery is broken / the fuel is the wrong colour | Picks one. A wrong pick shows evidence that rules it out (the battery light is green), then lets them pick again. No buzzer |
| 4. Fix and test | Rule slots: `REPEAT [action] UNTIL [condition]`. Block tray: add fuel, open hatch, tank is full, tank is empty, the captain says stop | Drags blocks into slots, presses Test. The simulator plays the rule out |
| Debrief | ENGINE-1 thanks them. One card: "You gave ENGINE-1 a stopping rule. Every loop needs one." | Taps Continue to the chapter map |

**Test outcomes the simulator must show:**
- `REPEAT add fuel UNTIL tank is full`: fills, stops at full. Success.
- `REPEAT add fuel UNTIL tank is empty`: adds once and stops at once, tank still low. Shows why.
- `REPEAT add fuel UNTIL the captain says stop`: works, but the captain has to keep watching. A gentle "It works, but can ENGINE-1 stop by itself?" prompt. Accepted as a partial fix, with an option to improve it.
- `REPEAT open hatch UNTIL ...`: shows the hatch flapping, no fuel. Shows why.

Every wrong answer shows what happens. Nothing says "wrong".

## Chapters 2 to 6 (stubs only)

| # | Crew member | Fault | Concept |
|---|---|---|---|
| 2 | NAV-2 | Reports a planet its scanner never saw | Check where information came from |
| 3 | COOK-3 | Forgets the order because it was given at the start of a long list | Where you put an instruction matters |
| 4 | CLEAN-4 | Told to "tidy", tidies everything, including the captain's map | Be clear about the job's limits |
| 5 | DOOR-5 | Works for everyone except a crew member in a wheelchair | Test the unusual cases |
| 6 | TOOL-6 | Has a hammer for every job | Give helpers the right tools |

Finale (later): all five fixed robots have to work together to land the ship.

## Engine design

- A chapter is a JSON file: scenes, narration lines, rule-slot shape, block tray, and a table of outcomes for each block combination.
- The simulator takes a rule (action, condition) and a ship state, and steps through it with a hard cap of 30 steps so a bad rule can never hang the browser. The cap itself becomes the "it never stops" animation.
- Pure TypeScript functions for the simulator, so it is fully unit-tested without a browser.

## Accessibility and reading load

- Every narration line has a Listen button (Web Speech API, `en-GB` voice, rate 0.9) and captions. If no voice is available, the button hides.
- Reading age around 8. No sentence over 15 words on child screens.
- Drag and drop has a tap-to-select, tap-to-place alternative and full keyboard support.
- Touch targets at least 48 px. Colour is never the only signal.
- Each chapter saves a checkpoint, so a lesson can end at any beat.

## Design rules

- Flat illustrated style, or paper cut-out. Cheap to do well. No half-finished cartoon art.
- Robots have character through shape and motion, not jokes.
- Calm palette with one strong accent for alarms. No flashing (photosensitivity).
- The reward is story progress and a robot that works. No coins, stars or streaks.

## Teacher notes page

A separate printable route `/teacher`, reachable from a small link on the title screen. Contents:
1. Learning objective and the KS2 Computing statements it supports
2. Lesson plan for 45 minutes: 5 minutes intro, 20 playing, 15 discussion, 5 wrap-up
3. Discussion prompts ("What other machines need a stopping rule?")
4. Unplugged activity: children act out ENGINE-1 with and without a stopping rule
5. Data and safety statement (see safeguarding rules)
6. Known limits of the MVP

## Offline and low-connectivity requirements

- Static site, no backend. Service worker caches everything on first load.
- Total transfer under 1.5 MB gzipped including art.
- Runs on a 2018 school iPad and a low-end Chromebook at 4x CPU throttle.

## Tech stack

- Vite, React, TypeScript. `@dnd-kit/core` for drag and drop (accessible by default).
- Vitest for the simulator and chapter data. Playwright for one full Chapter 1 run.
- Deploy to GitHub Pages via GitHub Actions.

## Repository layout

```
fix-the-ship/
  BRIEF.md
  README.md
  src/
    engine/
      simulator.ts       pure rule stepping, 30-step cap
      chapter.ts         loads and validates chapter JSON
    chapters/
      ch1-engine.json
      ch2-nav.json ... ch6-tool.json (stubs)
    scenes/              Symptom, Inspect, Diagnose, FixAndTest, Debrief
    components/          RuleCard, BlockTray, Slot, Narration, Gauge
    teacher/             printable notes page
    art/                 SVG robots and rooms
  scripts/validate-chapters.ts
  tests/
  .github/workflows/deploy.yml
```

## Evals

1. **Simulator tests:** every block combination in Chapter 1 gives the outcome in the spec table; no rule can run past 30 steps.
2. **Chapter validator (runs in CI):** every narration line under 15 words; every block combination has an outcome; every scene reachable; no dead ends.
3. **End-to-end test:** a scripted child completes Chapter 1 by keyboard only and by touch only.
4. **Playtest with three children aged 8 to 10 (the real test).** Record:
   - Finished Chapter 1 in under 20 minutes? (target: 3 of 3)
   - Can they explain a stopping rule in their own words afterwards? (target: 2 of 3)
   - Did they want to play Chapter 2? (ask, don't lead)
   - Where did they get stuck, and for how long?

   If two of three are bored or lost, rework Chapter 1 before building anything else.

## Milestones

| # | Milestone | Done when |
|---|---|---|
| 1 | Simulator | All Chapter 1 outcomes pass unit tests |
| 2 | Chapter data and validator | ch1 passes; a broken fixture fails |
| 3 | Scenes 1 to 3 | Symptom, inspect and diagnose playable with placeholder art |
| 4 | Fix and test | Drag, tap and keyboard placement all work; simulator animates outcomes |
| 5 | Narration and art | Every line has audio and captions; final art in |
| 6 | Teacher page | Printable on A4 with no layout breaks |
| 7 | Offline and deploy | Works in airplane mode; live on GitHub Pages |
| 8 | Playtest | Results written up in `PLAYTEST.md` |

## Definition of done for the MVP

- A 9-year-old plays Chapter 1 start to finish in one sitting, unaided.
- A teacher can run it from the teacher page with no other prep.
- No data leaves the device, and the teacher page says so.
- Chapter 2 is a JSON file plus art, not new engine code.

## Next phases (do not build now)

1. Chapters 2 to 6 and the finale
2. Teacher view on a shared device: which chapters were completed, no names
3. Harder mode for Years 5 and 6: write the rule as text instead of blocks
4. Curriculum mapping pack and evaluation design for a school pilot or grant bid
