# KS1 pre-module: "Hop, Pip, hop!" (ages 5 to 7)

Status: paper design. A short prequel for Year 1 and Year 2, played with an adult.

## What KS1 asks for (England, Key Stage 1 Computing)

The three programming statements in the programme of study:

- Understand what algorithms are, how they are implemented as programs on digital devices,
  and that programs execute by following precise and unambiguous instructions.
- Create and debug simple programs.
- Use logical reasoning to predict the behaviour of simple programs.

In most schools this is taught with floor robots (Bee-Bots) and arrow cards in Year 1,
then ScratchJr in Year 2. The idea is always the same: give a robot a short list of
moves, press Go, watch it follow them exactly, fix the list if it goes wrong.

So the KS1 version of "Fix the Ship" is: **a robot follows your arrows exactly; if it goes
the wrong way, find the bad arrow and swap it.** That is sequence and debugging, and it sets
up Chapter 1 (a robot follows its rule exactly, even when that is silly).

## Reading level (Year 1)

Year 1 children are learning phonics and take the phonics screening check in June. Most
can blend simple words with one sound per letter (c-a-t) by the spring term.

Rules for this module:

- **Everything is spoken.** Read aloud is on by default (the grown-up can switch it off). Text is there to sound out, not needed.
- **On-screen words are decodable or very common.** Short words with one sound per letter,
  plus a few common "tricky" words.
- **One to three words per caption** on buttons and cards. Narration lines up to 8 words.
- **Pictures carry the meaning.** Every card is an arrow or an icon first, a word second.

Word bank: Pip, hop, up, go, stop, fix, it, bug, red, big, can, get, on, in, a, the, to,
I, no, yes, you, said.

So buttons read "Go!", "Fix it", "Hop", "Stop". Cards read "up", "hop", "stop".

## The robot

**PIP**: a small hopping repair robot, the ship's youngest crew member. Round, one big eye,
springy legs. Short name, easy to sound out (P-i-p).

## How it plays

A 4×4 grid on the ship's deck. PIP starts in one square. A spanner (or a lost sock, a
battery, a ship's cat) sits in another square.

Arrow cards: ↑ up, ↓ down, ← left, → right. Later: "stop".

### Level ladder (each level is 1–3 minutes)

| #   | What the child does                                                                                                           | Teaches                                     |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 1   | One arrow: get PIP to the spanner next door. Press Go.                                                                        | A command makes the robot move.             |
| 2   | Two or three arrows in a row.                                                                                                 | Order: the robot does them one by one.      |
| 3   | **Predict**: here are PIP's arrows. Where will PIP land? Tap the square. Then Go.                                             | Predicting (KS1 logical reasoning).         |
| 4   | **Fix the bug**: PIP's arrows are given, one is the wrong way. PIP bumps into a crate. Tap the bad arrow, pick the right one. | Debugging. The word "bug" is decodable!     |
| 5   | **Hop, hop, hop… stop**: PIP keeps hopping right. Where should the stop card go?                                              | A first taste of Chapter 1's stopping rule. |

No timer, no score, no stars. Success is PIP picking up the spanner and doing a happy hop.

### When it goes wrong

PIP follows the arrows exactly and bumps gently into a crate with a "boing", or stops in the
wrong square looking puzzled. The computer says "PIP did what the arrows said. Let's look."
Then the arrows replay one at a time with the current one lit up, so the child can see
which one went the wrong way.

### Sample narration (8 words or fewer)

- "This is PIP. PIP can hop!"
- "Can you get PIP to the spanner?"
- "PIP did what the arrows said."
- "Which arrow went the wrong way?"
- "You fixed the bug!"
- "Hop, hop, hop… stop!"

## Unplugged version (best done first, at home)

**"Program your grown-up."** Lay out a grid on the floor (tape, or squares of paper). The
child is the programmer and has arrow cards. The adult is the robot and does _exactly_
what the cards say, including walking into the sofa if the cards say so. Then swap: the
adult writes the cards, sneaks in one wrong arrow, and the child finds the bug.

This is the same game as the screen version, and it is usually the part children
remember. It needs no screen at all.

## How it fits the main game

- KS1 module: "a robot follows exactly what you tell it" (sequence, debugging).
- Chapter 1: "a robot keeps going until its rule says stop" (repetition).
- COOK-3: "order matters" (sequence again, harder).
- DOOR-5: "test with everyone" (testing, selection).

## Engine work (if built)

New rule shape `moves`: a list of arrow cards run on a grid. Pure-function simulator
(position, walls, target), same 30-step cap. Grid art in the paper cut-out style.
About 2 days. Same safeguarding rules: no data, no network, everything recorded in advance.
Audio would need about 30 new short lines.

## For a family-made version

If you build a version with your own child at home, their drawings, ideas and voice are
lovely to include. Keep that version private (on your own device or an unlisted link). If any
of it goes into the public game, it becomes a real child's personal data, which the
safeguarding rules and the ICO's Children's Code say to avoid.
