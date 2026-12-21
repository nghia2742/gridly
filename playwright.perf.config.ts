import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

/**
 * The 10,000-row benchmark (GRID-027). One worker and no retries, so runs do
 * not compete for the CPU. Run `pnpm build` first, then `pnpm perf`.
 */
export default defineConfig({
  ...base,
  testDir: "./e2e/perf",
  testIgnore: [],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300_000,
  reporter: "list",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
