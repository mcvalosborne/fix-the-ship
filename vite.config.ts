/// <reference types="vitest/config" />
import { resolve } from "node:path";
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

export default defineConfig({
  // Relative base so the build works at any GitHub Pages path.
  base: "./",
  plugins: [react(), contentSecurityPolicy()],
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
