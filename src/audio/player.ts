// Narration playback. Recorded files ship with the game (made in advance by
// scripts/generate-audio.ts); nothing is fetched from anywhere else. If a line has
// no up-to-date recording, the browser's own en-GB voice reads it. If neither
// exists, Listen buttons hide.
//
// One shared <audio> element: iPads only let a page play sound after a tap, and
// that permission belongs to the element. primeAudio() unlocks it on the first tap.

import manifest from "./manifest.json";
import { lineHash } from "./hash.ts";
import { chirpBefore, playChirp, primeChirps } from "./chirps.ts";

const files = import.meta.glob<string>("./**/*.mp3", {
  query: "?url",
  import: "default",
  eager: true,
});

type Manifest = Record<string, { file: string; hash: string }>;

export interface Speakable {
  chapterId: string;
  id: string;
  speaker: string;
  text: string;
}

/** URL of an up-to-date recording, or null if missing or the text has changed since. */
export function recordingFor(line: Speakable): string | null {
  const entry = (manifest as Manifest)[`${line.chapterId}/${line.id}`];
  if (!entry || entry.hash !== lineHash(line.speaker, line.text)) return null;
  return files[`./${entry.file}`] ?? null;
}

// ---- change notifications (for React) ----

const listeners = new Set<() => void>();
let version = 0;
function notify() {
  version += 1;
  listeners.forEach((l) => l());
}
/** Changes whenever playback or the available voices change. */
export const snapshot = () => version;
export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---- browser voice fallback (Web Speech API, en-GB, rate 0.9) ----

let gbVoice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  // Only voices built into the device: some browsers' online voices send the
  // text to a server, which the safeguarding rules forbid.
  gbVoice = voices.find((v) => v.lang === "en-GB" && v.localService) ?? null;
  notify();
}

export function canSpeak(line: Speakable): boolean {
  return recordingFor(line) !== null || gbVoice !== null;
}

// ---- one player for the whole game ----

let el: HTMLAudioElement | null = null;
const element = () => (el ??= new Audio());

let playingKey: string | null = null;
let cancelQueue: (() => void) | null = null;
let finishCurrent: (() => void) | null = null;

let currentLine: string | null = null;
/** Lines read out to the end this visit, as "chapterId/lineId". */
const heard = new Set<string>();
const lineKey = (l: Speakable) => `${l.chapterId}/${l.id}`;

export const nowPlaying = () => playingKey;
/** "chapterId/lineId" of the line being read right now. */
export const nowLine = () => currentLine;
export const hasHeard = (chapterId: string, id: string) => heard.has(`${chapterId}/${id}`);

/** Call inside a tap handler (e.g. Start) so later narration may play on iPads. */
export function primeAudio() {
  primeChirps();
  const a = element();
  const first = Object.values(files)[0];
  if (!first || !a.paused) return;
  a.muted = true;
  a.src = first;
  const primeSrc = a.src;
  a.play()
    .then(() => {
      // Narration may already have taken over the element; leave it alone then.
      if (a.src === primeSrc && playingKey === null) a.pause();
    })
    .catch(() => {})
    .finally(() => {
      if (a.src === primeSrc) a.muted = false;
    });
}

export function stop() {
  cancelQueue?.();
  cancelQueue = null;
  if (el) el.pause();
  globalThis.speechSynthesis?.cancel();
  finishCurrent?.();
  finishCurrent = null;
  playingKey = null;
  currentLine = null;
  notify();
}

/** Resolves true if a voice read the line, false if nothing could. */
function playOne(line: Speakable): Promise<boolean> {
  return new Promise((resolve) => {
    finishCurrent = () => resolve(false);
    const url = recordingFor(line);
    if (url) {
      const a = element();
      a.muted = false;
      a.onended = () => resolve(true);
      a.onerror = () => resolve(false);
      a.src = url;
      a.play().catch(() => resolve(false));
      return;
    }
    if (gbVoice && globalThis.speechSynthesis) {
      const u = new SpeechSynthesisUtterance(line.text);
      u.voice = gbVoice;
      u.lang = "en-GB";
      u.rate = 0.9;
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
      globalThis.speechSynthesis.speak(u);
      return;
    }
    resolve(false);
  });
}

/**
 * Play lines in order. `key` identifies who started it. Resolves true if every
 * line finished, false if something else stopped or replaced it.
 */
export async function play(key: string, lines: Speakable[]): Promise<boolean> {
  stop();
  let cancelled = false;
  cancelQueue = () => {
    cancelled = true;
  };
  playingKey = key;
  // Lines about to be read lose their tick until they are read again.
  lines.forEach((l) => heard.delete(lineKey(l)));
  notify();
  const withSound = chirpBefore(lines);
  for (const [i, line] of lines.entries()) {
    if (cancelled) return false;
    currentLine = lineKey(line);
    notify();
    if (withSound[i] && canSpeak(line)) await playChirp(line.speaker);
    if (cancelled) return false;
    const read = await playOne(line);
    if (cancelled) return false;
    if (read) heard.add(lineKey(line));
  }
  if (cancelled) return false;
  currentLine = null;
  playingKey = null;
  cancelQueue = null;
  finishCurrent = null;
  notify();
  return true;
}

// Start looking for a voice once everything above exists.
if (globalThis.speechSynthesis) {
  pickVoice();
  globalThis.speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
}
