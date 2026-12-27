/**
 * What /docs/performance shows. Every number comes from performance-results.json, which
 * `pnpm bench:report` writes from the benchmark; nothing here is typed in by hand.
 */
import measured from "@/components/docs/performance-results.json";

export type GridId = "prev" | "next" | "ag";
type Entry = { runs: number; ms?: number; fps?: number; heapMount?: number; failed?: boolean };
type Results = Record<string, Record<string, Partial<Record<GridId, Entry>>>>;

const results = measured.results as Results;
const { versions, environment } = measured;

export { environment, versions };
export const grids: ReadonlyArray<{ id: GridId; name: string }> = [
  { id: "prev", name: `Gridly ${versions.prev}` },
  { id: "next", name: `Gridly ${versions.next}` },
  { id: "ag", name: `AG Grid Community ${versions.ag}` },
];
export const rowCounts = [10_000, 100_000, 1_000_000] as const;
export const count = (value: number) => value.toLocaleString("en-US");

export const actions = [
  { op: "mount", label: "Open the table" },
  { op: "edit", label: "Edit a cell" },
  { op: "sortText", label: "Sort by text" },
  { op: "sortNumber", label: "Sort by number" },
  { op: "filter", label: "Filter" },
  { op: "paste5k", label: "Paste 5,000 cells" },
  { op: "undo", label: "Undo a paste" },
  { op: "find", label: "Find a value" },
  { op: "lastRow", label: "Jump to the last row" },
] as const;

/** Why a grid has no number: AG Grid Community cannot paste or find, and a paste needs both. */
const AG_ENTERPRISE: Record<string, string> = {
  paste5k: "Enterprise only",
  undo: "Paste is Enterprise only",
  find: "Enterprise only",
};

export type Value = { value: number } | { missing: string };

function read(op: string, rows: number, grid: GridId, metric: "ms" | "fps" | "heapMount"): Value {
  const entry = results[rows]?.[op]?.[grid];
  const value = entry?.[metric];
  if (value !== undefined) return { value };
  if (entry?.failed) {
    return { missing: op === "lastRow" ? "Could not reach it" : "Did not finish" };
  }
  return { missing: (grid === "ag" && !entry && AG_ENTERPRISE[op]) || "Not measured" };
}

/** Milliseconds until the result is on screen. */
export const timing = (op: string, rows: number, grid: GridId) => read(op, rows, grid, "ms");
export const scrolling = (rows: number, grid: GridId) => read("scroll", rows, grid, "fps");
export const memory = (rows: number, grid: GridId) => read("mount", rows, grid, "heapMount");

export function duration(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`;
}

/** The new version against the last one. Within 5% counts as the same. */
export function speedup(op: string, rows: number): { factor: string; note: string } {
  const before = timing(op, rows, "prev");
  const now = timing(op, rows, "next");
  if (!("value" in now)) return { factor: "–", note: "not measured" };
  if (!("value" in before)) return { factor: "New", note: "did not work before" };
  const faster = before.value >= now.value;
  const ratio = faster ? before.value / now.value : now.value / before.value;
  if (ratio <= 1.05) return { factor: "Same", note: `as ${versions.prev}` };
  return {
    factor: `${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)}×`,
    note: `${faster ? "faster" : "slower"} than ${versions.prev}`,
  };
}

/** The time of one edit at the largest size, for the headline. */
const headline = timing("edit", 1_000_000, "next");
export const headlineEdit = "value" in headline ? duration(headline.value) : "";

const draft = "Gridly also keeps a draft and checks the value. AG Grid writes straight into the row.";
const compared = [
  ...actions,
  { op: "edit1000", label: "Many edits one after another" },
] as ReadonlyArray<{ op: string; label: string }>;

/** Scrolling is not in the list of actions, and there more frames per second are better. */
const scrolls = [
  { op: "scroll", label: "Scrolling" },
  { op: "scrollWide", label: "Scrolling sideways over 120 columns" },
];

/** Every measured action where AG Grid's median is more than 5% better at some size. */
export const agAhead = [...compared, ...scrolls].flatMap(({ op, label }) => {
  const fps = op.startsWith("scroll");
  const metric = fps ? "fps" : "ms";
  const sizes = rowCounts.flatMap((rows) => {
    const ag = read(op, rows, "ag", metric);
    const next = read(op, rows, "next", metric);
    if (!("value" in ag) || !("value" in next)) return [];
    const [more, less] = fps ? [ag.value, next.value] : [next.value, ag.value];
    return more > less * 1.05 ? [{ rows, ag: ag.value, next: next.value }] : [];
  });
  if (sizes.length === 0) return [];
  const format = fps ? (value: number) => `${Math.round(value)} FPS` : duration;
  return [{ op, label, sizes, format, reason: op.startsWith("edit") ? draft : undefined }];
});

export const downloads = grids.map(({ id, name }) => ({
  id,
  name,
  kB: Number((measured.sizes[id].gzip / 1024).toFixed(1)),
}));

/** Samples per median, as the runner took them. */
export const runs = {
  usual: results[10_000]?.mount?.next?.runs ?? 0,
  largest: results[1_000_000]?.mount?.next?.runs ?? 0,
};
