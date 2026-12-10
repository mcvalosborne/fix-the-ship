// CI gate: validate chapter JSON files. Exits 1 if any chapter has a problem.
// Usage: node scripts/validate-chapters.ts [file.json ...]   (default: src/chapters/*.json)

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { validateChapter } from "../src/engine/chapter.ts";
import { validatePip } from "../src/engine/pip.ts";

const dir = "src/chapters";
const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => join(dir, f))
      .concat("src/pip/pip.json");

let failed = 0;
for (const file of files) {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    console.error(`✗ ${file}: cannot parse JSON (${(e as Error).message})`);
    failed++;
    continue;
  }
  const { ok, errors } = file.endsWith("pip.json") ? validatePip(data) : validateChapter(data);
  if (ok) {
    console.log(`✓ ${file}`);
  } else {
    failed++;
    console.error(`✗ ${file}`);
    for (const e of errors) console.error(`    ${e}`);
  }
}

console.log(`\n${files.length - failed}/${files.length} modules valid`);
process.exit(failed ? 1 : 0);
