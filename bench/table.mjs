/** The medians as a markdown table, with each Gridly against AG Grid. */
const METRICS = [
  ["ms", "ms"],
  ["domMs", "ms to DOM"],
  ["tbt", "blocking ms"],
  ["longestTask", "longest task ms"],
  ["fps", "FPS"],
  ["framesOver20", "frames > 20 ms"],
  ["blankFrames", "blank frames"],
];

const number = (value) => (value >= 100 ? Math.round(value) : Math.round(value * 10) / 10);

export function markdown(data, keys, ops) {
  const lines = [
    "| Rows | Operation | Metric | prev | next | ag | prev/ag | next/ag |",
    "|---|---|---|---|---|---|---|---|",
  ];
  const failures = new Set();
  const add = (key, op, label, grids, read, ratio = true) => {
    const value = (grid) => {
      const entry = grids[grid];
      if (!entry) return "–";
      const found = read(entry.median);
      if (entry.failed) failures.add(`- ${key} rows, ${op}, ${grid}: ${entry.failed}`);
      if (found === undefined) return entry.failed ? "failed" : "–";
      return entry.failed ? `${number(found)} (${entry.failures} failed)` : number(found);
    };
    const over = (grid) => {
      const [a, b] = [read(grids[grid]?.median ?? {}), read(grids.ag?.median ?? {})];
      return ratio && a !== undefined && b ? `${(a / b).toFixed(2)}x` : "–";
    };
    lines.push(
      `| ${key} | ${op} | ${label} | ${value("prev")} | ${value("next")} | ${value("ag")} | ` +
        `${over("prev")} | ${over("next")} |`,
    );
  };
  for (const key of keys) {
    for (const op of ops) {
      const grids = data.results[key]?.[op];
      if (!grids) continue;
      const scrolls = op.startsWith("scroll");
      const rows = key.split(" ")[0];
      // This one never runs on more rows: say so beside the larger counts.
      const name = op === "scrollWide" && Number(rows) > 100_000 ? `${op} (100000 rows)` : op;
      for (const [metric, label] of METRICS) {
        const wanted = scrolls
          ? ["fps", "framesOver20", "blankFrames", "longestTask"]
          : op.startsWith("sort")
            ? ["ms", "domMs", "tbt", "longestTask"]
            : ["ms", "domMs", "tbt"];
        if (!wanted.includes(metric)) continue;
        add(rows, name, label, grids, (median) => median[metric], metric !== "blankFrames");
      }
      if (op === "mount") add(rows, name, "heap MB", grids, (median) => median.heapMount);
      else if (/sort|edit|paste|undo/.test(op)) {
        add(rows, op, "heap MB after", grids, (median) => median.heapAfter);
      }
    }
  }
  return [...lines, "", ...failures].join("\n");
}
