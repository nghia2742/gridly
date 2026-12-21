import { expect, test } from "@playwright/test";
import { COL, cell, mod, openPlayground, setClipboard } from "./helpers";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

// GRID-038: the result and the conditions are recorded in docs/agents/testing.md.
const ROWS = 1000;
const COLUMNS = 5;

test(`pasting ${ROWS * COLUMNS} cells into 10,000 rows`, async ({ page }, testInfo) => {
  await openPlayground(page);
  const block = Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLUMNS }, (_, column) => `r${row}c${column}`).join("\t"),
  ).join("\n");
  await setClipboard(page, block);

  // Long tasks are the frozen stretches of the main thread.
  await page.evaluate(() => {
    const longTasks: number[] = [];
    (window as unknown as { longTasks: number[] }).longTasks = longTasks;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) longTasks.push(entry.duration);
    }).observe({ entryTypes: ["longtask"] });
  });

  await cell(page, 0, COL.name).click();
  const started = Date.now();
  await page.keyboard.press(mod("v"));
  await expect(cell(page, 0, COL.name)).toHaveText("r0c0");
  const shown = Date.now() - started;
  await expect(
    page.getByText(`${(ROWS * COLUMNS).toLocaleString("en-US")} changed cells`, { exact: true }),
  ).toBeVisible({
    timeout: 30_000,
  });
  const done = Date.now() - started;

  const longTasks = await page.evaluate(
    () => (window as unknown as { longTasks: number[] }).longTasks,
  );
  const longest = Math.round(Math.max(0, ...longTasks));
  const summary = `first paste result visible after ${shown} ms, summary updated after ${done} ms, longest frozen stretch ${longest} ms (${longTasks.length} long tasks)`;
  console.log(summary);
  testInfo.annotations.push({ type: "paste-5000-cells", description: summary });

  // A loose bound, so a slow CI machine passes but a real regression (seconds) does not.
  expect(done).toBeLessThan(5000);
});
