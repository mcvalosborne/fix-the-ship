import { defineConfig, devices } from "@playwright/test";

// Runs against the production build (with its Content Security Policy), not the dev server.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:4173",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    // Always a fresh build and server: a reused one can serve an older build.
    reuseExistingServer: false,
  },
  projects: [
    {
      name: "keyboard",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1366, height: 768 },
      },
    },
    // 2018 iPad size, touch only. Chromium stands in for Safari here.
    {
      name: "touch",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
});
