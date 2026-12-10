/// <reference types="vitest/config" />
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// Safeguarding: the built game may only load files from its own origin and may not
// send data anywhere. Added at build time only (the dev server needs inline scripts).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'none'",
  "base-uri 'self'",
].join("; ");

const contentSecurityPolicy = (): Plugin => ({
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace(
      "<head>",
      `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
    ),
});

// Offline: after the build, list every file and write sw.js, which saves them all
// on the device at first visit. The version changes whenever any file changes.
const offlineWorker = (): Plugin => ({
  name: "offline-worker",
  apply: "build",
  writeBundle({ dir }) {
    if (!dir) return;
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((f) => {
        const full = join(d, f);
        return statSync(full).isDirectory() ? walk(full) : [full];
      });
    const files = walk(dir)
      .map((f) => relative(dir, f).split("\\").join("/"))
      .filter((f) => f !== "sw.js")
      .sort();
    const hash = createHash("sha256");
    for (const f of files) hash.update(f).update(readFileSync(join(dir, f)));
    const list = ["./", "teacher/", ...files];
    const template = readFileSync(resolve(import.meta.dirname, "src/offline/sw-template.js"), "utf8");
    writeFileSync(
      join(dir, "sw.js"),
      template
        .replace("__VERSION__", hash.digest("hex").slice(0, 12))
        .replace("__FILES__", JSON.stringify(list, null, 0)),
    );
  },
});

export default defineConfig({
  // Relative base so the build works at any path.
  base: "./",
  plugins: [react(), contentSecurityPolicy(), offlineWorker()],
  // Two pages: the game, and the printable teacher notes at teacher/.
  build: {
    rolldownOptions: {
      input: {
        game: resolve(import.meta.dirname, "index.html"),
        teacher: resolve(import.meta.dirname, "teacher/index.html"),
      },
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
