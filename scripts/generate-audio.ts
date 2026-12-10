// Records every narration line with ElevenLabs, ahead of time. The game ships the
// files; nothing calls ElevenLabs while a child plays.
//
//   node --env-file=.env scripts/generate-audio.ts --list-voices   pick voices
//   node --env-file=.env scripts/generate-audio.ts --dry-run       what would be recorded
//   node --env-file=.env scripts/generate-audio.ts                 record new/changed lines
//
// Only lines whose words, speaker or voice changed are re-recorded.
// The key comes from ELEVENLABS_API_KEY (in .env, which git ignores). Never commit it.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { lineHash } from "../src/audio/hash.ts";
import {
  loadChapter,
  speakableLines,
  type ReadyChapter,
} from "../src/engine/chapter.ts";
import { pipLines, type PipModule } from "../src/engine/pip.ts";

const API = "https://api.elevenlabs.io";
const AUDIO_DIR = "src/audio";
const MANIFEST = join(AUDIO_DIR, "manifest.json");
const VOICES = "scripts/voices.json";
// Small files: speech at 22kHz/32kbps is clear and keeps Chapter 1 well under budget.
const OUTPUT_FORMAT = "mp3_22050_32";

interface VoiceConfig {
  model: string;
  speakers: Record<
    string,
    { voiceId: string; name: string; settings?: Record<string, number> }
  >;
}
type Manifest = Record<string, { file: string; hash: string; voice: string }>;

const args = new Set(process.argv.slice(2));
const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error(
    "ELEVENLABS_API_KEY is not set. Run with: node --env-file=.env scripts/generate-audio.ts",
  );
  process.exit(1);
}
const headers = { "xi-api-key": key, "Content-Type": "application/json" };

async function listVoices() {
  const res = await fetch(`${API}/v1/voices`, { headers });
  if (!res.ok) throw new Error(`voices: ${res.status} ${await res.text()}`);
  const { voices } = (await res.json()) as {
    voices: {
      voice_id: string;
      name: string;
      category: string;
      labels?: Record<string, string>;
    }[];
  };
  for (const v of voices) {
    const l = v.labels ?? {};
    console.log(
      [
        v.voice_id,
        v.name,
        v.category,
        l.accent,
        l.gender,
        l.age,
        l.description ?? l.descriptive,
        l.use_case ?? l.use_cases,
      ]
        .filter(Boolean)
        .join(" | "),
    );
  }
}

/** Every module a child can hear: the ready chapters plus the PIP module. */
function readModules(): { id: string; lines: { id: string; speaker: string; text: string }[] }[] {
  const pip = JSON.parse(readFileSync("src/pip/pip.json", "utf8")) as PipModule;
  return [
    ...readChapters().map((c) => ({ id: c.id, lines: speakableLines(c) })),
    { id: pip.id, lines: pipLines(pip) },
  ];
}

function readChapters(): ReadyChapter[] {
  return readdirSync("src/chapters")
    .filter((f) => f.endsWith(".json"))
    .map((f) =>
      loadChapter(JSON.parse(readFileSync(join("src/chapters", f), "utf8"))),
    )
    .filter((c): c is ReadyChapter => c.status === "ready");
}

async function tts(
  text: string,
  voice: VoiceConfig["speakers"][string],
  model: string,
): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(
      `${API}/v1/text-to-speech/${voice.voiceId}?output_format=${OUTPUT_FORMAT}`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          text,
          model_id: model,
          voice_settings: voice.settings,
        }),
      },
    );
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if ((res.status === 429 || res.status >= 500) && attempt < 5) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }
    throw new Error(`text-to-speech ${res.status}: ${await res.text()}`);
  }
}

async function generate() {
  const config = JSON.parse(readFileSync(VOICES, "utf8")) as VoiceConfig;
  const manifest: Manifest = existsSync(MANIFEST)
    ? JSON.parse(readFileSync(MANIFEST, "utf8"))
    : {};
  const wanted = new Set<string>();
  const todo: {
    key: string;
    file: string;
    text: string;
    speaker: string;
    hash: string;
  }[] = [];

  for (const chapter of readModules()) {
    for (const line of chapter.lines) {
      const k = `${chapter.id}/${line.id}`;
      wanted.add(k);
      const voice = config.speakers[line.speaker];
      if (!voice)
        throw new Error(`No voice for speaker "${line.speaker}" in ${VOICES}`);
      const hash = lineHash(line.speaker, line.text);
      const file = `${chapter.id}/${line.id}.mp3`;
      const have = manifest[k];
      if (
        have &&
        have.hash === hash &&
        have.voice === voice.voiceId &&
        existsSync(join(AUDIO_DIR, file))
      )
        continue;
      todo.push({ key: k, file, text: line.text, speaker: line.speaker, hash });
    }
  }

  const stale = Object.keys(manifest).filter((k) => !wanted.has(k));
  const chars = todo.reduce((n, t) => n + t.text.length, 0);
  console.log(
    `${wanted.size} lines; ${todo.length} to record (${chars} characters); ${stale.length} to remove.`,
  );
  if (args.has("--dry-run")) {
    for (const t of todo) console.log(`  ${t.key}  [${t.speaker}]  ${t.text}`);
    return;
  }

  for (const k of stale) {
    rmSync(join(AUDIO_DIR, manifest[k].file), { force: true });
    delete manifest[k];
  }

  // Three at a time, saving the manifest as we go so a failure loses nothing.
  let next = 0;
  let done = 0;
  const save = () =>
    writeFileSync(MANIFEST, JSON.stringify(sortKeys(manifest), null, 2) + "\n");
  async function worker() {
    while (next < todo.length) {
      const t = todo[next++];
      const voice = config.speakers[t.speaker];
      const audio = await tts(t.text, voice, config.model);
      const path = join(AUDIO_DIR, t.file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, audio);
      manifest[t.key] = { file: t.file, hash: t.hash, voice: voice.voiceId };
      save();
      console.log(
        `  ✓ ${++done}/${todo.length}  ${t.key}  (${(audio.length / 1024).toFixed(1)} KB)`,
      );
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  save();
}

function sortKeys<T>(o: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(o).sort(([a], [b]) => a.localeCompare(b)),
  );
}

if (args.has("--list-voices")) await listVoices();
else await generate();
