import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import { expect, test, type Page } from "@playwright/test";
import { COL, cell, mod, setClipboard } from "../helpers";

/**
 * Benchmark of the playground's 10,000 rows (GRID-027). It reports numbers and
 * only asserts that rows are virtualized; see docs/performance.md for how to
 * read them. Every sample starts from a fresh page load.
 */
const RUNS = 7;
const ROWS = 10_000;
const ROW_HEIGHT = 35;
const OVERSCAN = 5;

test.use({
  permissions: ["clipboard-read", "clipboard-write"],
  viewport: { width: 1440, height: 900 },
});

type Stats = { median: number; min: number; max: number; runs: number[] };
type Sample = { ms: number; longestTask: number; mutations?: number; rowsTouched?: number };

declare global {
  interface Window {
    __t0: number;
    __longTasks: number[];
  }
}

function stats(values: number[]): Stats {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    median: round(median),
    min: round(sorted[0]!),
    max: round(sorted[sorted.length - 1]!),
    runs: values.map(round),
  };
}

async function load(page: Page, query = ""): Promise<number> {
  const params = new URLSearchParams(query);
  // Row checkboxes are on by default; off, as in the runs of docs/performance.md.
  params.set("selectRows", "0");
  const started = Date.now();
  await page.goto(`/playground?${params}`, { waitUntil: "commit" });
  await page.locator("tbody tr[data-index]").first().waitFor();
  const elapsed = Date.now() - started;
  // The server's HTML still has them: they go once the page has read the address. Not timed.
  await expect(page.locator(".gridly-select-box")).toHaveCount(0);
  // Settings start open beside the table; hidden, the table is as wide as in those runs.
  await page.getByRole("button", { name: "Hide settings" }).click();
  await page.evaluate(() => {
    window.__longTasks = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__longTasks.push(entry.duration);
    }).observe({ entryTypes: ["longtask"] });
  });
  return elapsed;
}

/**
 * Times `action` until `ready` (a page expression) is true and two frames have
 * painted. A string action runs in the page right after the clock starts; a function action adds the
 * Playwright round trip of a key press, a few ms.
 */
async function timed(
  page: Page,
  action: string | (() => Promise<void>),
  ready: string,
  watch?: string,
): Promise<Sample> {
  await page.evaluate(
    ({ selector, inPage }) => {
      window.__longTasks = [];
      const w = window as unknown as { __mutations: number; __rows: Set<string> };
      w.__mutations = 0;
      w.__rows = new Set();
      if (selector) {
        const target = document.querySelector(selector);
        if (target) {
          new MutationObserver((records) => {
            w.__mutations += records.length;
            for (const record of records) {
              const row = (record.target as Element).closest?.("tr[data-index]");
              if (row) w.__rows.add(row.getAttribute("data-index") ?? "");
            }
          }).observe(target, {
            subtree: true,
            childList: true,
            attributes: true,
            characterData: true,
          });
        }
      }
      // An in-page action starts in the same task as the clock, with no Playwright round trip.
      window.__t0 = performance.now();
      if (inPage) (0, eval)(inPage);
    },
    { selector: watch ?? null, inPage: typeof action === "string" ? action : null },
  );
  if (typeof action !== "string") await action();
  await page.waitForFunction(ready, undefined, { polling: "raf", timeout: 60_000 });
  return page.evaluate(
    () =>
      new Promise<Sample>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const w = window as unknown as { __mutations: number; __rows: Set<string> };
            resolve({
              ms: performance.now() - window.__t0,
              longestTask: Math.max(0, ...window.__longTasks),
              mutations: w.__mutations,
              rowsTouched: w.__rows.size,
            });
          }),
        ),
      ),
  );
}

const results: Record<
  string,
  Stats & { longestTask?: number; mutations?: number; rowsTouched?: number }
> = {};

function record(name: string, samples: Sample[]) {
  const summary = stats(samples.map((sample) => sample.ms));
  const mutations = samples.map((sample) => sample.mutations ?? 0);
  const rows = samples.map((sample) => sample.rowsTouched ?? 0);
  results[name] = {
    ...summary,
    longestTask: Math.round(Math.max(...samples.map((sample) => sample.longestTask))),
    mutations: stats(mutations).median,
    rowsTouched: stats(rows).median,
  };
}

const firstName = (page: Page) => cell(page, 0, COL.name).innerText();

async function measure(
  name: string,
  page: Page,
  prepare: (page: Page) => Promise<void>,
  run: (page: Page) => Promise<Sample>,
  query = "",
) {
  const samples: Sample[] = [];
  for (let index = 0; index < RUNS; index++) {
    await load(page, query);
    await prepare(page);
    samples.push(await run(page));
  }
  record(name, samples);
}

const none = async () => {};
const summaryText = (text: string) =>
  `document.querySelector('.gridly-toolbar-status')?.textContent === ${JSON.stringify(text)}`;

test("benchmark", async ({ page, browser }) => {
  // Initial render.
  const loads: number[] = [];
  const heaps: number[] = [];
  let mounted = 0;
  for (let index = 0; index < RUNS; index++) {
    loads.push(await load(page));
    mounted = await page.locator("tbody tr[data-index]").count();
    heaps.push(
      await page.evaluate(
        () =>
          (performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize,
      ),
    );
  }
  results["initial render: navigation to first row"] = { ...stats(loads) };

  // Only the visible rows plus overscan are mounted.
  const viewportRows = await page.evaluate(
    (rowHeight) =>
      Math.ceil((document.querySelector(".gridly-grid") as HTMLElement).clientHeight / rowHeight),
    ROW_HEIGHT,
  );
  const limit = viewportRows + 2 * OVERSCAN + 2;
  expect(mounted).toBeLessThanOrEqual(limit);
  await page.locator(".gridly-grid").evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(page.locator('tbody tr[data-index="9999"]')).toBeVisible();
  const mountedAtEnd = await page.locator("tbody tr[data-index]").count();
  expect(mountedAtEnd).toBeLessThanOrEqual(limit);

  const grid = ".gridly-grid";
  await measure("scroll to the last row", page, none, (p) =>
    timed(
      p,
      async () => {
        await p.locator(grid).evaluate((el) => void (el.scrollTop = el.scrollHeight));
      },
      `!!document.querySelector('tbody tr[data-index="9999"]')`,
    ),
  );

  await measure("sort by name (text, 10,000 rows)", page, none, async (p) => {
    const before = await firstName(p);
    return timed(
      p,
      `document.querySelector('th[data-column-id="name"] .gridly-header-sort').click()`,
      `document.querySelector('tbody tr[data-index="0"] td.gridly-cell').innerText !== ${JSON.stringify(before)}`,
      "tbody",
    );
  });

  await measure("sort by salary (number, 10,000 rows)", page, none, async (p) => {
    const before = await cell(p, 0, COL.salary).innerText();
    return timed(
      p,
      `document.querySelector('th[data-column-id="salary"] .gridly-header-sort').click()`,
      `document.querySelectorAll('tbody tr[data-index="0"] td.gridly-cell')[${COL.salary}].innerText !== ${JSON.stringify(before)}`,
      "tbody",
    );
  });

  await measure(
    "filter role contains Designer",
    page,
    async (p) => {
      // Open the menu first; only the filter itself is timed.
      await p.getByRole("button", { name: /^Role column options/ }).click();
      await p.getByLabel("Filter Role").evaluate((el) => el.setAttribute("data-bench", ""));
    },
    (p) =>
      timed(
        p,
        `(() => {
          const input = document.querySelector("[data-bench]");
          const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
          set.call(input, "Designer");
          input.dispatchEvent(new Event("input", { bubbles: true }));
        })()`,
        `document.querySelector('[role=grid]').getAttribute('aria-rowcount') !== '${ROWS + 1}'`,
        "tbody",
      ),
  );

  const editOne = async (p: Page) => {
    await cell(p, 3, COL.role).click();
    await p.keyboard.press("F2");
    const input = p.locator(".gridly-editor-input");
    await input.fill("Benchmark");
    return timed(
      p,
      () => input.press("Enter"),
      `document.querySelectorAll('tbody tr[data-index="3"] td.gridly-cell')[${COL.role}].innerText === 'Benchmark'`,
      "tbody",
    );
  };
  await measure("edit one cell, 10,000 rows (F2, type, Enter)", page, none, editOne);
  await measure("edit one cell, 1,000 rows", page, none, editOne, "?rows=1000");
  await measure("edit one cell, 100 rows", page, none, editOne, "?rows=100");

  const block = (rows: number, columns: number) =>
    Array.from({ length: rows }, (_, row) =>
      Array.from({ length: columns }, (_, column) => `r${row}c${column}`).join("\t"),
    ).join("\n");
  const pasteInto = (cells: string, changed: string) => async (p: Page) => {
    await setClipboard(p, cells);
    await cell(p, 0, COL.name).click();
    return timed(p, () => p.keyboard.press(mod("v")), summaryText(changed), "tbody");
  };

  await measure("paste 50 cells", page, none, pasteInto(block(10, 5), "50 changed cells"));
  await measure(
    "paste 5,000 cells (1,000 x 5)",
    page,
    none,
    pasteInto(block(1000, 5), "5,000 changed cells"),
  );
  await measure(
    "paste 50,000 cells (10,000 x 5)",
    page,
    none,
    pasteInto(block(10_000, 5), "50,000 changed cells"),
  );

  await measure(
    "undo a 5,000-cell paste",
    page,
    async (p) => {
      await setClipboard(p, block(1000, 5));
      await cell(p, 0, COL.name).click();
      await p.keyboard.press(mod("v"));
      await expect(p.getByText("5,000 changed cells", { exact: true })).toBeVisible();
    },
    (p) => timed(p, () => p.keyboard.press(mod("z")), summaryText("No changes"), "tbody"),
  );

  await measure(
    "sort by name after a 5,000-cell paste",
    page,
    async (p) => {
      await setClipboard(p, block(1000, 5));
      await cell(p, 0, COL.name).click();
      await p.keyboard.press(mod("v"));
      await expect(p.getByText("5,000 changed cells", { exact: true })).toBeVisible();
    },
    async (p) => {
      const before = await firstName(p);
      return timed(
        p,
        `document.querySelector('th[data-column-id="name"] .gridly-header-sort').click()`,
        `document.querySelector('tbody tr[data-index="0"] td.gridly-cell').innerText !== ${JSON.stringify(before)}`,
        "tbody",
      );
    },
  );

  const environment = {
    date: new Date().toISOString(),
    browser: `Chromium ${browser.version()}`,
    userAgent: await page.evaluate(() => navigator.userAgent),
    logicalCores: await page.evaluate(() => navigator.hardwareConcurrency),
    cpu: os.cpus()[0]?.model.trim(),
    memoryGB: Math.round(os.totalmem() / 2 ** 30),
    os: `${os.type()} ${os.release()}`,
    node: process.version,
    viewport: page.viewportSize(),
    server: "next start (production build)",
    rows: ROWS,
    columns: 12,
    rowHeight: ROW_HEIGHT,
    overscan: OVERSCAN,
    runsPerMeasurement: RUNS,
    mountedRowsAtTop: mounted,
    mountedRowsAtEnd: mountedAtEnd,
    mountedRowLimit: limit,
    jsHeapMBAfterLoad: stats(heaps.map((bytes) => bytes / 2 ** 20)).median,
  };

  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/performance.json", JSON.stringify({ environment, results }, null, 2));
  console.log(JSON.stringify({ environment, results }, null, 2));
});
