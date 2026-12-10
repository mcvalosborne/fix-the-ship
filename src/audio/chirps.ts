// Short sounds played before a speaker starts talking: a chime for the ship
// computer, static and a blip for ENGINE-1. Made on the device with the Web
// Audio API, so there are no files to download and nothing leaves the device.
// Kept quiet and under a third of a second each.

type Chirp = (ctx: AudioContext, at: number) => number; // returns length in seconds

const VOLUME = 0.07;

function tone(
  ctx: AudioContext,
  at: number,
  freq: number,
  len: number,
  type: OscillatorType,
  vol: number,
  slideTo?: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.linearRampToValueAtTime(slideTo, at + len);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + len);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + len + 0.02);
}

/** Ship computer: two soft rising notes. */
const computer: Chirp = (ctx, at) => {
  tone(ctx, at, 880, 0.09, "sine", VOLUME);
  tone(ctx, at + 0.1, 1320, 0.12, "sine", VOLUME);
  return 0.24;
};

/**
 * ENGINE-1: a warm engine hum. Two slightly detuned low saws plus a sine sub,
 * through a low-pass filter that opens as it powers up, then fades.
 * "spool" rises in pitch like an engine starting; "throb" holds and pulses.
 */
function hum(style: 'spool' | 'throb'): Chirp {
  return (ctx, at) => {
    const len = 0.5;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, at);
    out.gain.linearRampToValueAtTime(VOLUME * 1.6, at + 0.12);
    out.gain.setValueAtTime(VOLUME * 1.6, at + len - 0.18);
    out.gain.exponentialRampToValueAtTime(0.0001, at + len);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 4;
    filter.frequency.setValueAtTime(180, at);
    filter.frequency.exponentialRampToValueAtTime(style === 'spool' ? 1100 : 700, at + 0.3);
    filter.frequency.exponentialRampToValueAtTime(300, at + len);
    filter.connect(out).connect(ctx.destination);

    const base = 70;
    const rise = style === 'spool' ? 1.5 : 1;
    const voices: [OscillatorType, number, number][] = [
      ['sawtooth', base, 0.5],
      ['sawtooth', base * 1.008, 0.5],
      ['sine', base / 2, 0.9],
    ];
    for (const [type, f, vol] of voices) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, at);
      osc.frequency.exponentialRampToValueAtTime(f * rise, at + 0.35);
      g.gain.value = vol;
      osc.connect(g).connect(filter);
      osc.start(at);
      osc.stop(at + len + 0.02);
    }

    if (style === 'throb') {
      // A slow pulse in volume, like an engine idling.
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 9;
      depth.gain.value = VOLUME * 0.6;
      lfo.connect(depth).connect(out.gain);
      lfo.start(at);
      lfo.stop(at + len);
    }
    return len;
  };
}

export const hums = { spool: hum('spool'), throb: hum('throb') };

export const chirps: Record<string, Chirp> = { computer, "engine-1": hums.throb };

/** Which lines get a sound first: a speaker with a sound who takes over from someone else. */
export function chirpBefore(lines: { speaker: string }[]): boolean[] {
  return lines.map(
    (l, i) =>
      l.speaker in chirps && (i === 0 || lines[i - 1].speaker !== l.speaker),
  );
}

let ctx: AudioContext | null = null;
function context(): AudioContext | null {
  const AC =
    globalThis.AudioContext ??
    (globalThis as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  return (ctx ??= new AC());
}

/** Call inside a tap so iPads let the sounds play later. */
export function primeChirps() {
  void context()
    ?.resume()
    .catch(() => {});
}

/** Play a speaker's sound. Resolves when it has finished (at once if it can't play). */
export function playChirp(speaker: string): Promise<void> {
  const c = context();
  const chirp = chirps[speaker];
  if (!c || !chirp) return Promise.resolve();
  if (c.state === "suspended") void c.resume().catch(() => {});
  if (c.state !== "running") return Promise.resolve();
  const len = chirp(c, c.currentTime + 0.01);
  return new Promise((r) => setTimeout(r, len * 1000 + 60));
}

// ---- PIP's sound effects ----

/** Hop: a quick rising blip. Boing: a soft wobbly drop. Yay: three happy notes. */
const sfx: Record<"hop" | "boing" | "yay", Chirp> = {
  hop: (c, at) => {
    tone(c, at, 520, 0.08, "triangle", VOLUME * 0.8, 880);
    return 0.09;
  },
  boing: (c, at) => {
    tone(c, at, 300, 0.32, "sine", VOLUME * 1.2, 110);
    tone(c, at, 306, 0.32, "triangle", VOLUME * 0.4, 112);
    return 0.33;
  },
  yay: (c, at) => {
    [660, 830, 990].forEach((f, i) => tone(c, at + i * 0.1, f, 0.14, "sine", VOLUME));
    return 0.4;
  },
};

export type Sfx = keyof typeof sfx;

/** Play a sound effect now. Does nothing if the device can't play sound yet. */
export function playSfx(name: Sfx) {
  const c = context();
  if (!c) return;
  if (c.state === "suspended") void c.resume().catch(() => {});
  if (c.state === "running") sfx[name](c, c.currentTime + 0.01);
}
