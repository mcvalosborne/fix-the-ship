// Narration playback. Recorded files ship with the game (made in advance by
// scripts/generate-audio.ts); nothing is fetched from anywhere else. If a line has
// no up-to-date recording, the browser's own en-GB voice reads it. If neither
// exists, Listen buttons hide.

import manifest from "./manifest.json";
import { lineHash } from "./hash.ts";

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

// ---- browser voice fallback (Web Speech API, en-GB, rate 0.9) ----

let gbVoice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  gbVoice =
    voices.find((v) => v.lang === "en-GB" && v.localService) ??
    voices.find((v) => v.lang === "en-GB") ??
    null;
  notify();
}

export function canSpeak(line: Speakable): boolean {
  return recordingFor(line) !== null || gbVoice !== null;
}

// ---- one player for the whole game ----

let playingKey: string | null = null;
let audio: HTMLAudioElement | null = null;
let cancelQueue: (() => void) | null = null;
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
export const nowPlaying = () => playingKey;

export function stop() {
  cancelQueue?.();
  cancelQueue = null;
  audio?.pause();
  audio = null;
  globalThis.speechSynthesis?.cancel();
  playingKey = null;
  notify();
}

function playOne(line: Speakable): Promise<void> {
  return new Promise((resolve) => {
    const url = recordingFor(line);
    if (url) {
      audio = new Audio(url);
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      audio.play().catch(() => resolve());
      return;
    }
    if (gbVoice && globalThis.speechSynthesis) {
      const u = new SpeechSynthesisUtterance(line.text);
      u.voice = gbVoice;
      u.lang = "en-GB";
      u.rate = 0.9;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      globalThis.speechSynthesis.speak(u);
      return;
    }
    resolve();
  });
}

/** Play lines in order. `key` identifies the button that started it. */
export async function play(key: string, lines: Speakable[]) {
  stop();
  let cancelled = false;
  cancelQueue = () => {
    cancelled = true;
  };
  playingKey = key;
  notify();
  for (const line of lines) {
    if (cancelled) return;
    await playOne(line);
  }
  if (!cancelled) {
    playingKey = null;
    cancelQueue = null;
    notify();
  }
}

// Start looking for a voice once everything above exists.
if (globalThis.speechSynthesis) {
  pickVoice();
  globalThis.speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
}
