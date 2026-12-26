import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import { expect, test, type Page } from "@playwright/test";

/**
 * Benchmark of column virtualization on /playground: 10,000 rows by 120 or 300
 * columns, with virtualization on and off (`columnVirtualization`). It reports numbers and only asserts
 * that few columns are mounted. See docs/performance.md. Every sample starts from a fresh load.
 */
const RUNS = 5;
const ROWS = 10_000;

test.use({ viewport: { width: 1440, height: 900 } });

type Sample = { ms: number; longestTask: number };

declare global {
  interface Window {
    __t0: number;
    __longTasks: number[];
  }
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};
const round = (value: number) => Math.round(value * 10) / 10;

async function load(page: Page, query: string): Promise<number> {
  const started = Date.now();
  // Row checkboxes are on by default; off, as in the runs of docs/performance.md.
  await page.goto(`/playground${query}&selectRows=0`, { waitUntil: "commit" });
  // The added columns appear once the page has read the address: Settings checks the column
  // count in the same render that adds them.
  await page.waitForFunction(
    (columns) =>
      !!document.querySelector(
        `[role="radiogroup"][aria-label="Columns"] input[value="${columns}"]:checked`,
      ),
    new URLSearchParams(query).get("columns"),
  );
  await page.locator("tbody tr[data-index]").first().waitFor();
  const elapsed = Date.now() - started;
  // Settings start open beside the table; hidden, it has the width of those runs. Not timed.
  await page.getByRole("button", { name: "Hide settings" }).click();
  await page.evaluate(() => {
    window.__longTasks = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__longTasks.push(entry.duration);
    }).observe({ entryTypes: ["longtask"] });
  });
  return elapsed;
}

/** Time from the start of `action` until `ready` is true and two frames have painted. */
async function timed(
  page: Page,
  action: string | (() => Promise<void>),
  ready: string,
): Promise<Sample> {
  await page.evaluate(
    (inPage) => {
      window.__longTasks = [];
      window.__t0 = performance.now();
      if (inPage) (0, eval)(inPage);
    },
    typeof action === "string" ? action : null,
  );
  if (typeof action !== "string") await action();
  await page.waitForFunction(ready, undefined, { polling: "raf", timeout: 60_000 });
  return page.evaluate(
    () =>
      new Promise<Sample>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            resolve({
              ms: performance.now() - window.__t0,
              longestTask: Math.max(0, ...window.__longTasks),
            }),
          ),
        ),
      ),
  );
}

const results: Record<string, unknown> = {};

test("wide grid benchmark", async ({ page, browser }) => {
  for (const columns of [120, 300]) {
    for (const virtual of [true, false]) {
      const query = `?columns=${columns}&columnVirtualization=${virtual ? "on" : "off"}`;
      const label = `${columns} columns, virtualization ${virtual ? "on" : "off"}`;
      const loads: number[] = [];
      const cells: number[] = [];
      const scrolls: Sample[] = [];
      const moves: Sample[] = [];
      for (let run = 0; run < RUNS; run++) {
        loads.push(await load(page, query));
        const cellCount = await page.locator("tbody td").count();
        cells.push(cellCount);
        if (virtual) {
          const perRow = await page.locator('tbody tr[data-index="0"] td').count();
          expect(perRow).toBeLessThan(40);
        }
        // Scroll to the middle of the columns.
        scrolls.push(
          await timed(
            page,
            `(() => { const el = document.querySelector('.gridly-grid'); el.scrollLeft = el.scrollWidth / 2; })()`,
            `(() => { const el = document.querySelector('.gridly-grid'); return el.scrollLeft > 0 && !!document.querySelector('tbody tr[data-index="0"] td:nth-child(5)'); })()`,
          ),
        );
        // Thirty presses of the arrow key, from the first column.
        await page.evaluate(() => {
          (document.querySelector(".gridly-grid") as HTMLElement).scrollLeft = 0;
        });
        await page.locator('tbody tr[data-index="0"] td.gridly-cell').first().click();
        moves.push(
          await timed(
            page,
            async () => {
              for (let step = 0; step < 30; step++) await page.keyboard.press("ArrowRight");
            },
            `document.querySelector('td.gridly-cell-active')?.textContent === '31'`,
          ),
        );
      }
      results[label] = {
        columns,
        virtualization: virtual,
        loadToFirstRowMs: round(median(loads)),
        cellsInBody: median(cells),
        scrollToMiddleMs: round(median(scrolls.map((s) => s.ms))),
        scrollLongestTaskMs: Math.round(Math.max(...scrolls.map((s) => s.longestTask))),
        thirtyArrowPressesMs: round(median(moves.map((s) => s.ms))),
        arrowLongestTaskMs: Math.round(Math.max(...moves.map((s) => s.longestTask))),
      };
      console.log(label, JSON.stringify(results[label]));
    }
  }

  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    "test-results/performance-wide.json",
    JSON.stringify(
      {
        environment: {
          date: new Date().toISOString(),
          browser: `Chromium ${browser.version()}`,
          cpu: os.cpus()[0]?.model.trim(),
          logicalCores: os.cpus().length,
          memoryGB: Math.round(os.totalmem() / 2 ** 30),
          os: `${os.type()} ${os.release()}`,
          node: process.version,
          viewport: page.viewportSize(),
          rows: ROWS,
          runsPerMeasurement: RUNS,
        },
        results,
      },
      null,
      2,
    ),
  );
});
