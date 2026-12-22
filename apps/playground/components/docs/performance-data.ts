/**
 * Every number on /docs/performance, copied from docs/performance.md.
 * After a new measurement, edit both. Times are in milliseconds.
 */

/** The 12-column playground grid. */
export const rowRun = {
  date: "2026-12-21",
  browser: "Chromium 149 through Playwright, headless, 1440 x 900",
  machine: "Intel Core i5-10210U (8 logical cores), 16 GB, Windows 11",
  runs: 7,
  totalRows: 10_000,
  columns: 12,
  mountedRows: 17,
  /** What the fastest operations take with this method, whatever the row count. */
  floorMs: 200,
  results: [
    { action: "Load the page", median: 292, min: 210, max: 571, longest: null },
    { action: "Scroll to the last row", median: 253, min: 239, max: 345, longest: 63 },
    { action: "Sort by name", median: 273, min: 246, max: 314, longest: 147 },
    { action: "Sort by salary", median: 272, min: 227, max: 285, longest: 110 },
    { action: "Filter a column", median: 202, min: 114, max: 228, longest: 56 },
    { action: "Edit one cell", median: 220, min: 180, max: 302, longest: 106 },
    { action: "Paste 50 cells", median: 221, min: 203, max: 340, longest: 103 },
    { action: "Paste 5,000 cells", median: 284, min: 279, max: 324, longest: 91 },
    { action: "Paste 50,000 cells", median: 638, min: 581, max: 1147, longest: 486 },
    { action: "Undo the 5,000-cell paste", median: 535, min: 394, max: 863, longest: 155 },
    { action: "Sort after that paste", median: 450, min: 334, max: 639, longest: 277 },
  ],
  pastes: [
    { cells: 50, median: 221 },
    { cells: 5_000, median: 284 },
    { cells: 50_000, median: 638 },
  ],
  largePasteTaskMs: 486,
};

/** A wide grid with column virtualization on and off, on another machine. */
export const columnRun = {
  date: "2026-12-21",
  browser: "Chromium 158 through Playwright, headless, 1440 x 900",
  machine: "4 vCPU Xeon at 2.3 GHz, 16 GB, Linux container",
  runs: 5,
  rows: 1_000,
  mountedRows: 17,
  mountedColumns: 21,
  grids: [
    { columns: 120, on: { cells: 357, keys: 1536 }, off: { cells: 2520, keys: 2663 } },
    { columns: 300, on: { cells: 357, keys: 2164 }, off: { cells: 6300, keys: 8653 } },
  ],
};
