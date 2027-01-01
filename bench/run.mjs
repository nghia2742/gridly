/** `pnpm bench`: drives the built page in headless Chromium, one fresh page per sample. */
/* global URL, console, window, document, setTimeout, clearTimeout */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import { preview } from "vite";
import { markdown } from "./table.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));

/** `skip` says why a combination is left out. */
const gridlyOnly = ({ grid }) => grid === "ag";
const edits = ({ mode }) => mode === "read";
const OPS = {
  mount: { what: "render to first rows", run: () => null },
  sortText: { what: "sort a text column ascending", run: (b) => b.sort(0) },
  sortEmail: {
    what: "sort a column of distinct emails ascending",
    run: (b) => b.sort(0),
    data: "email",
  },
  sortName: {
    what: "sort a column of distinct Vietnamese names ascending",
    run: (b) => b.sort(0),
    data: "name",
  },
  sortNumber: { what: "sort a number column ascending", run: (b) => b.sort(1) },
  filter: { what: 'text column contains "ab"', run: (b) => b.filter(0, "ab") },
  edit: {
    what: "commit an open editor (opening and typing not timed)",
    run: (b) => b.editCell(3, 0, "benchmark"),
    skip: edits,
  },
  edit1000: {
    what: "1000 edits one after another at 10k rows: average of open, type, commit (dom: commit to DOM)",
    run: (b) => b.editMany(1000),
    skip: (c) => edits(c) || c.rows !== 10_000,
    // A thousand edits, not one operation.
    timeout: 600,
  },
  scroll: {
    what: "3 s of vertical scrolling, 300 px a frame",
    run: (b) => b.scrollVertical(),
  },
  lastRow: { what: "jump to the true last row (10 s limit)", run: (b) => b.jumpToLastRow() },
  scrollWide: {
    what: "3 s of horizontal scrolling over 120 columns, 100 px a frame (rows capped at 100k)",
    run: (b) => b.scrollHorizontal(),
    cols: 120,
    maxRows: 100_000,
  },
  paste5k: {
    what: "paste 5,000 cells",
    run: (b) => b.paste(5000),
    skip: (c) => gridlyOnly(c) || edits(c),
  },
  paste50k: {
    what: "paste 50,000 cells",
    run: (b) => b.paste(50_000),
    skip: (c) => gridlyOnly(c) || edits(c),
  },
  undo: {
    what: "undo a 5,000-cell paste",
    run: (b) => b.undo(5000),
    skip: (c) => gridlyOnly(c) || edits(c),
  },
  selectAll: { what: "Ctrl+A", run: (b) => b.selectAll(), skip: gridlyOnly },
  find: { what: "type a value into the find bar", run: (b) => b.find(), skip: gridlyOnly },
};

const { values: args } = parseArgs({
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: {
    grids: { type: "string", default: "prev,next,ag" },
    rows: { type: "string", default: "10k,100k,1M" },
    ops: { type: "string", default: Object.keys(OPS).join(",") },
    mode: { type: "string", default: "form" },
    // Default: 5, and 3 from a million rows on.
    runs: { type: "string" },
    label: { type: "string", default: "latest" },
    timeout: { type: "string", default: "60" },
  },
});
const list = (value) => value.split(",").filter(Boolean);
const count = (value) => {
  const match = /^(\d+)([km]?)$/i.exec(value);
  if (!match) throw new Error(`not a row count: ${value}`);
  return Number(match[1]) * { "": 1, k: 1000, m: 1_000_000 }[match[2].toLowerCase()];
};
const grids = list(args.grids);
const rowCounts = list(args.rows).map(count);
const ops = list(args.ops);
const unknown = [
  ...ops.filter((op) => !OPS[op]),
  ...grids.filter((g) => !/^(prev|next|ag)$/.test(g)),
];
if (unknown.length) throw new Error(`unknown: ${unknown}; ops are ${Object.keys(OPS)}`);
const timeout = Number(args.timeout) * 1000;

const server = await preview({ root, logLevel: "warn" });
const url = server.resolvedUrls.local[0];

const executablePath =
  process.env.BENCH_CHROMIUM ??
  (!existsSync(chromium.executablePath()) && existsSync("/opt/pw-browsers/chromium")
    ? "/opt/pw-browsers/chromium"
    : undefined);
const launch = () =>
  chromium.launch({
    executablePath,
    args: ["--enable-precise-memory-info", "--js-flags=--max-old-space-size=8192"],
  });
let browser = await launch();

const within = (promise, ms, what) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`timeout: ${what}`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
};

/** One sample: a new page, the grid mounted, then the operation. */
async function sample(grid, rows, op) {
  const definition = OPS[op];
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  const crashed = new Promise((_, reject) =>
    page.on("crash", () => reject(new Error("page crashed (out of memory?)"))),
  );
  const step = (promise, ms, what) => within(Promise.race([promise, crashed]), ms, what);
  try {
    const session = await page.context().newCDPSession(page);
    const heap = async () => {
      await session.send("HeapProfiler.collectGarbage");
      return (await session.send("Runtime.getHeapUsage")).usedSize / 2 ** 20;
    };
    const cols = definition.cols ?? 12;
    await page.goto(
      `${url}?grid=${grid}&rows=${rows}&cols=${cols}&mode=${args.mode}${definition.data ? `&data=${definition.data}` : ""}`,
      {
        timeout: 300_000,
      },
    );
    await page.waitForFunction(() => window.bench?.ready, undefined, { timeout: 300_000 });
    const heapData = await step(heap(), timeout, "heap");
    const mount = await step(
      page.evaluate(() => window.bench.mount()),
      120_000 + timeout,
      "mount",
    );
    const heapMount = await step(heap(), timeout, "heap");
    const result =
      op === "mount"
        ? mount
        : await step(
            page.evaluate(`(${definition.run.toString()})(window.bench)`),
            (definition.timeout ?? Number(args.timeout)) * 1000,
            `${op} took over ${definition.timeout ?? args.timeout} s`,
          );
    const heapAfter = await step(heap(), timeout, "heap");
    if (errors.length) throw new Error(`page error: ${errors[0]}`);
    const visible = await page.evaluate(() => document.body.innerText.length);
    if (!visible) throw new Error("the page is empty");
    return { ...result, heapData, heapMount, heapAfter };
  } finally {
    // A hung page cannot be closed: start a new browser.
    await within(page.close(), 10_000, "close").catch(async () => {
      await browser.close().catch(() => {});
      browser = await launch();
    });
  }
}

const median = (numbers) => {
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const summarize = (samples) => {
  const good = samples.filter((entry) => !entry.failed);
  const failed = samples.find((entry) => entry.failed)?.failed;
  const keys = Object.keys(good[0] ?? {});
  return {
    runs: samples.length,
    ...(failed ? { failed, failures: samples.length - good.length } : {}),
    median: Object.fromEntries(keys.map((key) => [key, median(good.map((entry) => entry[key]))])),
    samples,
  };
};

const file = `${root}results/${args.label}.json`;
const data = existsSync(file)
  ? JSON.parse(readFileSync(file, "utf8"))
  : { environment: {}, ops: {}, results: {} };
const version = (name) =>
  JSON.parse(readFileSync(`${root}node_modules/${name}/package.json`, "utf8")).version;
const versions = {
  prev: `@niano/gridly ${version("gridly-prev")} (npm)`,
  next: `@niano/gridly ${version("@niano/gridly")} (workspace)`,
  ag: `ag-grid-community ${version("ag-grid-community")}`,
};
for (const grid of grids) {
  data.environment[grid] = {
    version: versions[grid],
    date: new Date().toISOString(),
    cpu: os.cpus()[0]?.model.trim(),
    cores: os.cpus().length,
    memoryGB: Math.round(os.totalmem() / 2 ** 30),
    os: `${os.type()} ${os.release()}`,
    node: process.version,
    browser: `Chromium ${browser.version()}`,
    react: version("react"),
    viewport: "1200x700 grid, row height 35",
  };
}
for (const op of ops) data.ops[op] = OPS[op].what;
mkdirSync(`${root}results`, { recursive: true });

try {
  for (const rows of rowCounts) {
    const key = `${rows} rows, ${args.mode}`;
    const runs = Number(args.runs ?? (rows >= 1_000_000 ? 3 : 5));
    for (const op of ops) {
      const used = grids.filter((grid) => !OPS[op].skip?.({ grid, rows, mode: args.mode }));
      const samples = Object.fromEntries(used.map((grid) => [grid, []]));
      // Grids take turns, so that a slow stretch of the machine hits all of them.
      for (let run = 0; run < runs; run++) {
        for (const grid of used) {
          const done = samples[grid];
          // A grid that failed twice in a row is not going to do better.
          if (done.length >= 2 && done.slice(-2).every((entry) => entry.failed)) continue;
          const used_rows = Math.min(rows, OPS[op].maxRows ?? rows);
          const result = await sample(grid, used_rows, op).catch((error) => ({
            failed: error.message.split("\n")[0].slice(0, 200),
          }));
          done.push(result);
          console.log(`${key} | ${op} | ${grid} | ${JSON.stringify(result)}`);
          ((data.results[key] ??= {})[op] ??= {})[grid] = summarize(done);
          writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
        }
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(
  `\n${markdown(
    data,
    rowCounts.map((rows) => `${rows} rows, ${args.mode}`),
    ops,
  )}`,
);
console.log(`\nWritten to ${file}`);
