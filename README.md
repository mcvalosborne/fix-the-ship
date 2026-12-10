# Fix the Ship

**Play it:** https://fix-the-ship.vercel.app
**Teacher notes:** https://fix-the-ship.vercel.app/teacher/

A story game that teaches primary-school children to debug. A spaceship's robot crew have gone wrong, and the child works out why and fixes them. There are no right-or-wrong quizzes. Children watch what happens, form a guess, change one thing, and test it.

## Two missions

|                         | Hop, Pip, hop!                                                                                       | The robot crew                                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Age**                 | Key Stage 1 (5 to 7)                                                                                 | Key Stage 2 (7 to 11)                                                                                                                        |
| **What the child does** | Lays out arrow cards so Pip the robot hops to a spanner, then predicts, finds a bug, and adds a stop | Chapter 1: ENGINE-1 keeps adding fuel and floods the engine room. The child inspects, diagnoses, and rewrites its rule as `REPEAT … UNTIL …` |
| **Idea taught**         | Programs are a sequence of steps, run in order. A wrong step is a bug you can find and fix.          | A loop needs a stopping rule (a loop condition). Debug by testing, not guessing.                                                             |

The KS2 chapter supports these statements from the England Computing programme of study: design, write and debug programs; use sequence, selection and repetition; use logical reasoning to detect and correct errors.

## How it plays

- **Read aloud:** every line is narrated by recorded voices, one per character. Scenes move on by themselves once a line has been read, and ticks show what has been heard. Pre-readers can play.
- **Gentle guidance:** a step strip, a "tap here" pointer on new ideas, and hints that appear after a few tries or when a child sits still.
- **Touch, mouse or keyboard:** tap or drag. Everything also works with the keyboard alone.
- **Teacher page:** printable A4 notes in two parts, plus a data statement.
  - *Part 1 · Hop, Pip, hop! (KS1):* a 30-minute lesson plan, the answer to every level, talk prompts and an unplugged "program your teacher" warm-up.
  - *Part 2 · The robot crew (KS2):* lesson flow, talk prompts and the full rule table.

## Safe for schools

- No accounts, no names, no free-text entry, no analytics, no live AI. All text and audio are made in advance.
- The game makes no network requests to other sites, and a Content Security Policy blocks them.
- Progress is saved only on the device.
- After one visit it works with no connection: a service worker keeps every file on the device.

## Built with

Vite, React and TypeScript, with `@dnd-kit` for accessible drag and drop. The chapters are JSON data checked by a validator (reading level, banned words, every path reachable). Vitest covers the rules engine and data. Playwright plays the full game by keyboard only and by touch only, and also tests offline play. The voices were recorded in advance with ElevenLabs. It is hosted as a static site on Vercel. The whole download is under 1.5 MB.

## Run it locally

```bash
npm install
npm run dev        # play at http://localhost:5173
npm test           # engine and data tests
npm run validate   # check chapter files
npm run e2e        # full browser runs
```

## Status

Chapter 1 and the Pip pre-module are finished. Two more chapters are designed but not built yet (see `docs/chapter-designs.md`). Children have not playtested it yet.
