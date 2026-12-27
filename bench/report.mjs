/**
 * `pnpm bench:report`: turns `results/<label>.json` (default `v040`) and the bundle sizes into
 * the data of /docs/performance and into docs/performance.md. Run it after `pnpm bench`.
 */
/* global URL, console */
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { markdown } from "./report-markdown.mjs";
import { measureSizes } from "./size.mjs";

/** The workspace packages keep the last version number until they are released. */
const NEXT_VERSION = "0.4.0";
const METRICS = ["ms", "domMs", "heapMount", "fps", "framesOver20", "blankFrames"];

const path = (to) => fileURLToPath(new URL(to, import.meta.url));
const label = process.argv[2] ?? "v040";
const data = JSON.parse(readFileSync(path(`./results/${label}.json`), "utf8"));

const round = (value) => Math.round(value * 10) / 10;
const version = (grid) => /(\d+\.\d+\.\d+)/.exec(data.environment[grid].version)[1];
const { date, cpu, cores, memoryGB, os, node, browser, react, viewport } = data.environment.next;

const results = {};
for (const [key, ops] of Object.entries(data.results)) {
  const [rows, , mode] = key.split(" ");
  if (mode !== "form") continue;
  results[rows] = Object.fromEntries(
    Object.entries(ops).map(([op, grids]) => [
      op,
      Object.fromEntries(
        Object.entries(grids).map(([grid, entry]) => [
          grid,
          {
            runs: entry.runs,
            ...(entry.failed ? { failed: true } : {}),
            ...Object.fromEntries(
              METRICS.filter((metric) => entry.median[metric] !== undefined).map((metric) => [
                metric,
                round(entry.median[metric]),
              ]),
            ),
          },
        ]),
      ),
    ]),
  );
}

const report = {
  environment: {
    date: date.slice(0, 10),
    cpu,
    cores,
    memoryGB,
    os,
    node,
    browser,
    react,
    viewport,
  },
  versions: { prev: version("prev"), next: NEXT_VERSION, ag: version("ag") },
  sizes: await measureSizes(),
  ops: data.ops,
  results,
};

writeFileSync(
  path("../apps/playground/components/docs/performance-results.json"),
  `${JSON.stringify(report, null, 2)}\n`,
);
writeFileSync(path("../docs/performance.md"), markdown(report));
console.log("Wrote performance-results.json and docs/performance.md");
