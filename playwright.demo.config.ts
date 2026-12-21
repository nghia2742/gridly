import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

/**
 * Records the demo video (GRID-030) to docs/assets/gridly-demo.webm. Not a test
 * suite and not in CI. Run `pnpm build` first, then `pnpm demo:video`.
 */
const size = { width: 1280, height: 800 };

export default defineConfig({
  ...base,
  testDir: "./e2e/demo",
  testIgnore: [],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  reporter: "list",
  outputDir: "test-results/demo",
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: size,
        video: { mode: "on", size },
        permissions: ["clipboard-read", "clipboard-write"],
        // Slow enough for a viewer to follow each step.
        launchOptions: { slowMo: 60 },
      },
    },
  ],
});
