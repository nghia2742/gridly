import { defineConfig, devices } from "@playwright/test";

const port = 3100;

/**
 * Real-browser journeys against the playground, built and served like a
 * consumer would see it. Run `pnpm build` first (CI already does).
 */
export default defineConfig({
  testDir: "./e2e",
  // The benchmark and the demo recording have their own configs.
  testIgnore: ["**/perf/**", "**/demo/**"],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // The site scrolls smoothly (`scroll-behavior: smooth`, off under reduced
        // motion). When Playwright scrolls a target into view, a smooth scroll keeps
        // moving the page after the action, so a pointer position measured next is
        // already wrong: the fill drag pressed beside its handle on a busy CI runner.
        contextOptions: { reducedMotion: "reduce" },
      },
    },
  ],
  webServer: {
    command: `pnpm --filter playground exec next start --port ${port}`,
    url: `http://localhost:${port}/playground`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
