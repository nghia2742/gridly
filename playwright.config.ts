import { defineConfig, devices } from "@playwright/test";

const port = 3100;

// The site scrolls smoothly (`scroll-behavior: smooth`, off under reduced
// motion). When Playwright scrolls a target into view, a smooth scroll keeps
// moving the page after the action, so a pointer position measured next is
// already wrong: the fill drag pressed beside its handle on a busy CI runner.
const contextOptions = { reducedMotion: "reduce" } as const;

// Every journey in these files copies to or pastes from the real clipboard,
// which needs `clipboard-read` and `clipboard-write`. Playwright can grant
// them only in Chromium, so Firefox and WebKit skip the files. See
// docs/agents/testing.md.
const clipboardSpecs = [
  // A project's testIgnore replaces the top-level one, so repeat it.
  "**/perf/**",
  "**/demo/**",
  "**/clipboard.spec.ts",
  "**/core-features.spec.ts",
  "**/choice-editors.spec.ts",
  "**/form.spec.ts",
  "**/bulk-edit.spec.ts",
  "**/bulk-edit-checklist.spec.ts",
  "**/docs-home.spec.ts",
  "**/paste-performance.spec.ts",
  "**/selection-checklist.spec.ts",
  "**/toolbar.spec.ts",
];

// Touch and IME journeys drive Chromium through the DevTools protocol, which
// the other engines do not offer. Phone emulation (`isMobile`) is not in Firefox.
// The link check reads HTML and opens no page, so one project is enough.
const chromiumOnlySpecs = [
  "**/touch.spec.ts",
  "**/ime.spec.ts",
  "**/phone.spec.ts",
  "**/site-links.spec.ts",
];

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
      use: { ...devices["Desktop Chrome"], contextOptions },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], contextOptions },
      testIgnore: [...clipboardSpecs, ...chromiumOnlySpecs],
      // Slower than Chromium at loading the 10,000-row page on a
      // busy machine; the journeys pass with room to spare at 60 s.
      timeout: 60_000,
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"], contextOptions },
      testIgnore: [...clipboardSpecs, ...chromiumOnlySpecs],
      // Slower than Chromium at loading the 10,000-row page on a
      // busy machine; the journeys pass with room to spare at 60 s.
      timeout: 60_000,
    },
  ],
  webServer: {
    command: `pnpm --filter playground exec next start --port ${port}`,
    url: `http://localhost:${port}/playground`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
