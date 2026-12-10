# Chapter designs: COOK-3 and DOOR-5

Status: paper designs for review. Not built. Playtest Chapter 1 first (BRIEF.md, eval 4).

Both chapters keep Chapter 1's four beats (Alarm, Look closer, Why?, Fix it) and its rules:
no "wrong", every attempt shows what happens, lines of 15 words or fewer, everything
read aloud, no rewards beyond a robot that works.

Each needs one new rule shape in the engine. Chapter 1's simulator only knows
`REPEAT [do] UNTIL [check]`. That is the real cost of each chapter, so it is spelled out.

|                 | COOK-3                                                | DOOR-5                                                          |
| --------------- | ----------------------------------------------------- | --------------------------------------------------------------- |
| Teaches         | Order matters (sequence)                              | Test everyone, not just the first person (testing, selection)   |
| KS2 statement   | "Use sequence, selection, and repetition in programs" | "Design, write and debug programs…"; "Use sequence, selection…" |
| Rule shape      | Put 4 step cards in order                             | `IF [check] THEN open door`, tested on 4 visitors               |
| New engine work | Sequence runner with "needs" checks                   | Test suite: one rule, several test cases, a result per case     |
| Rough build     | 2–3 days                                              | 2–3 days                                                        |

---

## Chapter 3: COOK-3 and the cold pizza

**Fault.** COOK-3 follows its recipe card exactly. The pizza comes out cold and raw.
The card says "put pizza in oven" before "turn oven on".

**Concept.** A helper does the steps in the order you write them. Order matters.
Bridge term for the curious: "sequence".

**Why this one.** It is the KS2 sequence statement, it builds on Chapter 1's idea that
robots do exactly what the rule says, and every child has seen an oven.

### Beats

| Beat           | What happens                                                                                                              | What the child does                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1. Alarm       | Captain: "Lunch is cold again!" COOK-3 proudly serves a pale, floppy pizza.                                               | Taps to go to the galley.                                                      |
| 2. Look closer | Three things to tap: the oven (light on, warm now), the pizza (raw), the recipe card.                                     | Taps all three.                                                                |
| 3. Why?        | "Why is the pizza cold?" (a) The oven is broken, (b) It is the wrong kind of pizza, (c) The steps are in the wrong order. | Picks. The oven light shows it works now; the box shows it is the right pizza. |
| 4. Fix it      | Four step cards in a column, in COOK-3's order. Reorder them (drag, or tap a card then tap ↑/↓). Press Test.              | Reorders and tests.                                                            |
| Debrief        | "You put the steps in the right order. Order matters to a robot."                                                         | Continue.                                                                      |

### Step cards and what each needs

| Card               | Needs first                | If it is missing                    |
| ------------------ | -------------------------- | ----------------------------------- |
| Turn the oven on   | –                          | –                                   |
| Put the pizza in | Oven on (hot) | "The oven is cold! COOK-3 put the pizza in anyway." |
| Wait 10 minutes | Pizza in | "COOK-3 waited… next to an empty oven." |
| Take the pizza out | Pizza in, waited | "The pizza is still raw." or "There is nothing to take out!" |

4 cards give 24 orders. The simulator runs the steps top to bottom and stops at the first
step whose "needs" are not met. That step picks the outcome, so the outcome table has
about 5 rows, not 24. The validator still runs all 24 orders and checks that each
reaches a row.

### Outcomes (examples)

| Order | What the child sees |
| --- | --- |
| on, in, wait, out | The pizza bubbles and browns. Success. |
| in, on, wait, out | Stops at "put the pizza in": the oven is cold. COOK-3 looks puzzled holding a raw pizza. |
| on, wait, in, out | Stops at "wait": COOK-3 waits next to an empty oven, then takes out a raw pizza. |
| out first | "There is nothing to take out yet!" COOK-3 holds an empty tray. |

The first unmet "needs" picks the outcome, so the child always hears which step was in
the wrong place. Never "wrong": just what COOK-3 did.

### Sample lines (all 15 words or fewer)

- Captain: "Lunch is cold again! Can you find out why?"
- COOK-3: "I followed my recipe card. Every step. In order."
- Computer: "The oven light is on. It works now."
- Computer: "COOK-3 does the steps from top to bottom. Every time."
- COOK-3: "Hot pizza! I did the same steps. Just in a better order."
- Card: "A helper follows the steps in the order you give them."

### Stretch idea for Years 5 and 6 (later, not this chapter)

The captain's note "No mushrooms!" sits at the top of a very long recipe. COOK-3 reads it,
then forgets it by step 20. Where should the note go? This is the brief's original
"given at the start of a long list" fault. It is close to how AI helpers lose early
instructions, but it is too abstract for a first sequence chapter.

### Unplugged activity

Children write a 4-step card for making toast or brushing teeth, cut the steps apart,
shuffle them, and a partner acts out the shuffled order exactly.

### Engine work

- New rule shape `sequence` in the chapter format: cards with `needs` and `effects`.
- Simulator: run steps in order, stop at the first unmet need. Pure functions, unit-tested.
- UI: a reorderable list. Keyboard: pick a card, then ↑/↓ to move. Touch: tap a card, then
  tap ↑/↓ buttons (48px). Drag with `@dnd-kit/core` as now (sortable needs `@dnd-kit/sortable`,
  a new dependency: ask first, or build simple move-up/down without it).

---

## Chapter 5: DOOR-5 and the button nobody can reach

**Fault.** DOOR-5 opens the galley door when someone presses its button. The button is high
on the wall. The Chief Engineer, who uses a wheelchair, cannot reach it. Neither can MOP,
the little cleaning robot. Everyone who tested the door could reach it.

**Concept.** Test with everyone who will use it, not just the first person who tries.
Bridge terms for the curious: "test cases" and "IF … THEN".

**Why this one.** It adds selection (IF/THEN) to the rule shapes, and it teaches testing,
the other half of debugging. It also turns Chapter 1's single Test into a set of tests.

**Care point.** The bug is always the door, never the person. The Chief Engineer is senior,
calm, and the one who reports the fault. Get this chapter checked by disabled adults
and a SENCo before it ships.

### Beats

| Beat           | What happens                                                                                                                            | What the child does                                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1. Alarm       | Chief Engineer: "The galley door will not open for me." Others walk in fine.                                                            | Taps to go to the door.                                      |
| 2. Look closer | Tap the button (high up), DOOR-5's rule card `IF button pressed THEN open`, and the test log ("Tested by: Captain ✓").                  | Taps all three.                                              |
| 3. Why?        | "Why won't the door open for the Chief Engineer?" (a) DOOR-5 is broken, (b) The button is too high to reach, (c) The door is too heavy. | Picks. The captain walks in (not broken); the door is light. |
| 4. Fix it      | `IF [check] THEN open door`. Test runs all four visitors in turn and shows a result for each.                                           | Picks a check, presses Test.                                 |
| Debrief        | "You tested with everyone. Now the door works for the whole crew."                                                                      | Continue.                                                    |

### Checks in the tray, and test results

Visitors: the Captain (walking), the Chief Engineer (wheelchair), MOP (small robot),
a floating dust cloud (should NOT open the door).

| Check                    | Captain | Chief Engineer | MOP        | Dust cloud | Outcome                                            |
| ------------------------ | ------- | -------------- | ---------- | ---------- | -------------------------------------------------- |
| high button pressed      | opens   | stays shut     | stays shut | stays shut | The original bug                                   |
| low button pressed       | opens   | opens          | stays shut | stays shut | **Partial**: "Better! But MOP still can't get in." |
| sensor sees someone near | opens   | opens          | opens      | stays shut | Success                                            |
| always                   | opens   | opens          | opens      | **opens**  | "The door is open all the time. The dust got in!"  |

Each test result shows ✓ or ✗ with words ("opened", "stayed shut"), never colour alone.
The child sees every visitor's result, so the lesson is the table itself.

### Sample lines

- Chief Engineer: "The galley door will not open for me. Can you look?"
- Captain: "It works for me. I tested it myself."
- Computer: "DOOR-5 was only tested by people who could reach the button."
- DOOR-5: "I do exactly what my rule says. Press the button, I open."
- Chief Engineer: "Now it works for me, and for MOP too. Thank you."
- Card: "Test with everyone who will use it. Not just the first person."

### Unplugged activity

Design a "rule" for the classroom door or a lunch queue. Then list five different people
who might use it (someone carrying a tray, someone on crutches, a new child who doesn't
know the rule) and test the rule against each one.

### Engine work

- New rule shape `if-then` with a list of `testCases` in the chapter file. Each case is a
  visitor with some state; the check reads that state.
- Simulator returns a result per test case. The outcome comes from the pattern of results.
- Validator: every check in the tray gives a defined pattern, and exactly one pattern is
  full success.
- UI: a test row that plays each visitor walking up to the door, one after the other,
  then a results table. No new dependencies.
