/**
 * Every number on /docs/performance, copied from docs/performance.md.
 * After a new measurement, edit both. Times are in milliseconds.
 */

/** The 12-column playground grid. */
export const rowRun = {
  runs: 7,
  totalRows: 10_000,
  columns: 12,
  mountedRows: 17,
  /** What the fastest operations take with this method, whatever the row count. */
  floorMs: 85,
  /** `longest`: null when it was not measured, 0 when no task passed 50 ms. */
  results: [
    { action: "Load the page", median: 175, min: 125, max: 320, longest: null },
    { action: "Scroll to the last row", median: 105, min: 78, max: 161, longest: 50 },
    { action: "Sort by name", median: 132, min: 90, max: 273, longest: 206 },
    { action: "Sort by salary", median: 127, min: 91, max: 160, longest: 94 },
    { action: "Filter a column", median: 73, min: 61, max: 222, longest: 0 },
    { action: "Edit one cell", median: 121, min: 103, max: 142, longest: 63 },
    { action: "Paste 50 cells", median: 134, min: 98, max: 148, longest: 55 },
    { action: "Paste 5,000 cells", median: 167, min: 143, max: 180, longest: 103 },
    { action: "Paste 50,000 cells", median: 368, min: 351, max: 417, longest: 332 },
    { action: "Undo the 5,000-cell paste", median: 99, min: 77, max: 127, longest: 55 },
    { action: "Sort after that paste", median: 138, min: 120, max: 223, longest: 97 },
  ],
  pastes: [
    { cells: 50, median: 134 },
    { cells: 5_000, median: 167 },
    { cells: 50_000, median: 368 },
  ],
  largePasteTaskMs: 332,
};

/** The same grid with 120 and 300 columns, with column virtualization on and off. */
export const columnRun = {
  runs: 5,
  mountedColumns: 13,
  grids: [
    { columns: 120, on: { cells: 221, keys: 1211 }, off: { cells: 2040, keys: 1815 } },
    { columns: 300, on: { cells: 221, keys: 1812 }, off: { cells: 5100, keys: 3638 } },
  ],
};

/** Both runs were made one after the other, on one machine. */
export const conditions = {
  date: "2026-12-22",
  browser: "Chromium 159 through Playwright, headless, 1440 x 900",
  machine: "4 vCPU Xeon at 2.1 GHz, 16 GB, Linux container",
};
