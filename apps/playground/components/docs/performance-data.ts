/**
 * The few numbers on /docs/performance, copied from docs/performance.md, which holds
 * the rest. After a new measurement, edit both. Times are medians in milliseconds.
 */
export const performance = {
  date: "2026-12-22",
  totalRows: 10_000,
  mountedRows: 17,
  actions: [
    { action: "Edit a cell", median: 121 },
    { action: "Sort 10,000 rows", median: 132 },
    { action: "Paste 5,000 cells", median: 167 },
    { action: "Paste 50,000 cells", median: 368 },
  ],
};
