/** docs/performance.md, written from the same data as the page. A test keeps the two equal. */

const GRIDS = ["prev", "next", "ag"];
const kB = (bytes) => (bytes / 1024).toFixed(1);
const number = (value) => (value >= 100 ? Math.round(value) : Math.round(value * 10) / 10);
const table = (head, rows) =>
  [head, head.map(() => "---"), ...rows].map((cells) => `| ${cells.join(" | ")} |`).join("\n");

/** Operations Gridly has and AG Grid Community does not, so it has no number for them. */
const NOT_IN_COMMUNITY = {
  paste5k: "Enterprise only",
  paste50k: "Enterprise only",
  // Community can undo; the measured undo takes back a paste.
  undo: "Paste is Enterprise only",
  find: "Enterprise only",
};

function cell(entry, grid, op, metric) {
  if (!entry) {
    return (grid === "ag" && NOT_IN_COMMUNITY[op]) || "Not measured";
  }
  if (entry[metric] === undefined) return op === "lastRow" ? "Could not reach it" : "Failed";
  return `${number(entry[metric])}${entry.failed ? " (some runs failed)" : ""}`;
}

export function markdown({ environment: env, versions, sizes, ops, results }) {
  const names = [
    `Gridly ${versions.prev}`,
    `Gridly ${versions.next}`,
    `AG Grid Community ${versions.ag}`,
  ];
  const sections = Object.keys(results)
    .sort((a, b) => a - b)
    .map((rows) => {
      const lines = [];
      for (const op of Object.keys(ops)) {
        const grids = results[rows][op];
        if (!grids) continue;
        const metrics = op.startsWith("scroll")
          ? [
              ["fps", "FPS"],
              ["framesOver20", "frames over 20 ms"],
              ["blankFrames", "blank frames"],
            ]
          : [
              ["ms", "ms"],
              ["domMs", "ms to DOM"],
              ...(op === "mount" ? [["heapMount", "heap MB"]] : []),
            ];
        for (const [metric, label] of metrics) {
          lines.push([
            `\`${op}\``,
            label,
            ...GRIDS.map((grid) => cell(grids[grid], grid, op, metric)),
          ]);
        }
      }
      return `### ${Number(rows).toLocaleString("en-US")} rows\n\n${table(
        ["Operation", "Metric", ...names],
        lines,
      )}`;
    });

  return `# Performance

<!-- Written by \`pnpm bench:report\`. Do not edit by hand: change bench/report-markdown.mjs. -->

Gridly ${versions.prev} from npm, Gridly ${versions.next} (this repository) and AG Grid Community ${versions.ag} doing the same work on the same data. These are medians from one computer, not a promise. The same numbers, drawn, are on the site at \`/docs/performance\`.

## Conditions

${table(
  ["", ""],
  [
    ["Date", env.date],
    ["Browser", `${env.browser}, headless`],
    ["Machine", `${env.cpu}, ${env.cores} cores, ${env.memoryGB} GB, ${env.os}`],
    ["Node, React", `${env.node}, ${env.react}`],
    ["Grid", `${env.viewport}, 12 columns (120 for \`scrollWide\`)`],
    ["Samples", "5 runs, each in a fresh page (3 from 1,000,000 rows); median"],
  ],
)}

## Method

An operation ends when its result is in the DOM and two frames have passed (\`ms\`). \`ms to DOM\` leaves out the frames. Each operation checks the text it should have produced. Scrolling is in frames per second, where 60 is the limit of the screen. A single edit of 20 to 30 ms is mostly waiting for the two frames, and its median moves by several milliseconds from one run to the next.

Cells are edited the same way in both grids, with DOM events: click, F2, type, Enter, which saves and moves one row down.

${table(
  ["Operation", "What it does"],
  Object.entries(ops).map(([op, what]) => [`\`${op}\``, what]),
)}

## What is not equal

- Gridly runs as a form: it keeps a draft, validates each value and shows a toolbar (one row less on screen). AG Grid writes into its row objects and keeps no draft.
- Sort, filter and the jump to the last row use AG Grid's API, and Gridly's controlled sort and filter props (the jump sets \`scrollTop\`).
- AG Grid always virtualizes columns; Gridly from a number of columns up.
- Paste and find are not in AG Grid Community, so they are measured for Gridly only. Community can undo cell edits, but without paste there is no pasted block to undo.
- \`selectAll\`, \`paste50k\`, \`undo\` and \`find\` are Gridly only in this benchmark.

## Results

${sections.join("\n\n")}

## Download size

What an app that only shows a grid ships for it, React and Zod left out (\`pnpm bench:size\`).

${table(
  ["", "Minified kB", "Gzip kB"],
  [
    ...GRIDS.map((grid, at) => [names[at], kB(sizes[grid].minified), kB(sizes[grid].gzip)]),
    [
      `Gridly ${versions.next} styles (optional, not minified)`,
      kB(sizes.nextCss.minified),
      kB(sizes.nextCss.gzip),
    ],
  ],
)}

## Run it yourself

\`\`\`bash
pnpm install
pnpm bench --label mine   # on an idle machine; takes long
pnpm bench:report mine    # rewrites this file and the page's data
pnpm bench:size
\`\`\`

[\`bench/README.md\`](../bench/README.md) has the options.
`;
}
