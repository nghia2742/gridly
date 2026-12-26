import { describe, expect, it } from "vitest";
import { applyBatch, type BatchCellEdit } from "../data/batch.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { TransactionHistory } from "./history.js";
import { replayHistory } from "./replay.js";

type Row = { a: unknown; b: unknown };
const columns: GridColumn[] = [{ id: "a" }, { id: "col-b", accessorKey: "b" }];
const start: GridRow<Row>[] = [
  { id: "r1", data: { a: 1, b: "x" } },
  { id: "r2", data: { a: 2, b: "y" } },
];

function setup() {
  const history = new TransactionHistory<Row>();
  let rows = start;
  const edit = (...edits: BatchCellEdit[]) => {
    const result = applyBatch(rows, edits, columns);
    if (result.status !== "applied") throw new Error("unreachable");
    history.commit(result.transaction);
    rows = result.rows;
    return rows;
  };
  return { history, edit };
}

describe("replayHistory", () => {
  it("undoes and redoes against the current rows", () => {
    const { history, edit } = setup();
    const edited = edit(
      { rowId: "r1", columnId: "a", value: 10 },
      { rowId: "r2", columnId: "col-b", value: "z" },
    );
    const undone = replayHistory(history, "undo", edited, columns);
    if (undone.status !== "applied") throw new Error("unreachable");
    expect(undone.rows).toEqual(start);
    const redone = replayHistory(history, "redo", undone.rows, columns);
    if (redone.status !== "applied") throw new Error("unreachable");
    expect(redone.rows).toEqual(edited);
    expect(replayHistory(history, "redo", redone.rows, columns).status).toBe("empty");
  });

  it("skips an edit the consumer rejected and undoes the one before it", () => {
    const { history, edit } = setup();
    const accepted = edit({ rowId: "r1", columnId: "a", value: 10 });
    edit({ rowId: "r2", columnId: "a", value: 20 });
    const undone = replayHistory(history, "undo", accepted, columns);
    if (undone.status !== "applied") throw new Error("unreachable");
    expect(undone.rows).toEqual(start);
  });

  it("never overwrites a value changed from outside, and keeps older entries", () => {
    const { history, edit } = setup();
    edit({ rowId: "r1", columnId: "a", value: 10 });
    const rows = edit({ rowId: "r2", columnId: "a", value: 20 });
    const outside = rows.map((row) =>
      row.id === "r2" ? { ...row, data: { ...row.data, a: 99 } } : row,
    );
    expect(replayHistory(history, "undo", outside, columns)).toEqual({ status: "conflict" });
    const undone = replayHistory(history, "undo", outside, columns);
    if (undone.status !== "applied") throw new Error("unreachable");
    expect(undone.rows.map((row) => row.data.a)).toEqual([1, 99]);
  });

  it("reports a conflict when an edited row or column is gone", () => {
    const first = setup();
    const rows = first.edit({ rowId: "r1", columnId: "a", value: 10 });
    expect(replayHistory(first.history, "undo", rows.slice(1), columns).status).toBe("conflict");
    const second = setup();
    second.edit({ rowId: "r1", columnId: "a", value: 10 });
    expect(replayHistory(second.history, "undo", rows, columns.slice(1)).status).toBe("conflict");
  });

  it("keeps at most `limit` undo steps", () => {
    const history = new TransactionHistory<Row>({ limit: 2 });
    for (const id of ["1", "2", "3"]) history.commit({ id, changes: [] });
    expect(history.undoDepth()).toBe(2);
    expect(history.peek("undo")?.id).toBe("3");
    history.discard("undo");
    expect(history.peek("undo")?.id).toBe("2");
  });
});

describe("large tables", () => {
  it("writes and undoes every row of a 10,000-row table quickly", () => {
    const rows = Array.from({ length: 10_000 }, (_, i) => ({ id: `r${i}`, data: { a: i, b: "" } }));
    const edits = rows.map((row) => ({ rowId: row.id, columnId: "a", value: -1 }));
    const history = new TransactionHistory<Row>();
    const started = performance.now();
    const result = applyBatch<Row>(rows, edits, columns);
    if (result.status !== "applied") throw new Error("unreachable");
    history.commit(result.transaction);
    const undone = replayHistory(history, "undo", result.rows, columns);
    // About 60 ms here; copying all rows once per edit took over 5 s.
    expect(performance.now() - started).toBeLessThan(1500);
    if (undone.status !== "applied") throw new Error("unreachable");
    expect(undone.rows).toEqual(rows);
  });

  it("copies an edited row once and shares every other row", () => {
    const result = applyBatch(
      start,
      [
        { rowId: "r1", columnId: "a", value: 5 },
        { rowId: "r1", columnId: "col-b", value: "q" },
      ],
      columns,
    );
    if (result.status !== "applied") throw new Error("unreachable");
    expect(result.rows[0]?.data).toEqual({ a: 5, b: "q" });
    expect(result.rows[1]).toBe(start[1]);
    expect(start[0]?.data).toEqual({ a: 1, b: "x" });
  });

  it("compares with the column's own `equals`", () => {
    const { history, edit } = setup();
    edit({ rowId: "r1", columnId: "a", value: ["x", "y"] });
    // The consumer kept the edit, but as another array.
    const saved = [{ id: "r1", data: { a: ["x", "y"], b: "x" } }, start[1]!];
    const lists = [
      { ...columns[0]!, equals: (a: unknown, b: unknown) => String(a) === String(b) },
      columns[1]!,
    ];
    const undone = replayHistory(history, "undo", saved, lists);
    if (undone.status !== "applied") throw new Error("unreachable");
    expect(undone.rows).toEqual(start);
  });
});
