import { describe, it, expect } from "vitest";
import { cellAddress } from "../index.js";
import { applyBatch, type BatchCellEdit } from "./batch.js";
import { invertTransaction, applyTransaction } from "./transaction.js";
import type { GridColumn } from "../types/column.js";
import { buildPersonRows } from "./fixtures.js";

const columns: GridColumn[] = [
  { id: "col-name", accessorKey: "name" },
  { id: "col-age", accessorKey: "age" },
];

describe("applyBatch", () => {
  it("applies an empty batch deterministically", () => {
    const rows = buildPersonRows();
    const result = applyBatch(rows, [], columns);
    expect(result.status).toBe("applied");
    if (result.status !== "applied") throw new Error("unreachable");
    expect(result.rows).toEqual(rows);
    expect(result.transaction.changes).toEqual([]);
    const again = applyBatch(result.rows, [], columns);
    expect(again).toEqual(result);
  });

  it("applies a valid multi-cell batch as one unit", () => {
    const rows = buildPersonRows();
    const edits: BatchCellEdit[] = [
      { rowId: "r1", columnId: "col-name", value: "ALPHA" },
      { rowId: "r2", columnId: "col-age", value: 99 },
    ];
    const result = applyBatch(rows, edits, columns);
    expect(result.status).toBe("applied");
    if (result.status !== "applied") throw new Error("unreachable");
    expect(result.rows.find((row) => row.id === "r1")?.data.name).toBe("ALPHA");
    expect(result.rows.find((row) => row.id === "r2")?.data.age).toBe(99);
    expect(result.transaction.changes).toHaveLength(2);
  });

  it("rejects a partially invalid batch atomically without writing", () => {
    const rows = buildPersonRows();
    const before = JSON.stringify(rows);
    const edits: BatchCellEdit[] = [
      { rowId: "r1", columnId: "col-name", value: "OK" },
      { rowId: "missing", columnId: "col-name", value: "x" },
      { rowId: "r2", columnId: "col-nope", value: "y" },
    ];
    const result = applyBatch(rows, edits, columns);
    expect(result.status).toBe("rejected");
    if (result.status !== "rejected") throw new Error("unreachable");
    expect(result.errors.map((error) => error.index)).toEqual([1, 2]);
    expect(result.errors[0]?.reason).toBe("unknown-row");
    expect(result.errors[1]?.reason).toBe("unknown-column");
    expect(JSON.stringify(rows)).toBe(before);
  });

  it("rejects invalid addresses in batch order", () => {
    const rows = buildPersonRows();
    const edits: BatchCellEdit[] = [
      { rowId: "", columnId: "col-name", value: "x" },
      { rowId: "r1", columnId: " spaced ", value: "x" },
    ];
    const result = applyBatch(rows, edits, columns);
    expect(result.status).toBe("rejected");
    if (result.status !== "rejected") throw new Error("unreachable");
    expect(result.errors.map((error) => error.reason)).toEqual([
      "invalid-address",
      "invalid-address",
    ]);
  });

  it("collapses duplicate cell edits last-wins inside one transaction", () => {
    const rows = buildPersonRows();
    const edits: BatchCellEdit[] = [
      { rowId: "r1", columnId: "col-name", value: "first" },
      { rowId: "r1", columnId: "col-name", value: "second" },
    ];
    const result = applyBatch(rows, edits, columns);
    expect(result.status).toBe("applied");
    if (result.status !== "applied") throw new Error("unreachable");
    expect(result.rows.find((row) => row.id === "r1")?.data.name).toBe("second");
    expect(result.transaction.changes).toHaveLength(1);
    const change = result.transaction.changes[0];
    expect(change?.previous).toBe("alpha");
    expect(change?.next).toBe("second");
  });

  it("never mutates input rows", () => {
    const rows = buildPersonRows();
    const before = JSON.stringify(rows);
    applyBatch(
      rows,
      [
        { rowId: "r1", columnId: "col-age", value: 1 },
        { rowId: "r2", columnId: "col-age", value: 2 },
      ],
      columns,
    );
    expect(JSON.stringify(rows)).toBe(before);
  });
});

describe("transaction undo", () => {
  it("reverses a whole batch with one inverted transaction", () => {
    const rows = buildPersonRows();
    const edits: BatchCellEdit[] = [
      { rowId: "r1", columnId: "col-name", value: "ALPHA" },
      { rowId: "r2", columnId: "col-age", value: 77 },
    ];
    const applied = applyBatch(rows, edits, columns);
    expect(applied.status).toBe("applied");
    if (applied.status !== "applied") throw new Error("unreachable");
    const undone = applyTransaction(applied.rows, invertTransaction(applied.transaction), columns);
    expect(undone.status).toBe("updated");
    if (undone.status !== "updated") throw new Error("unreachable");
    expect(undone.rows.find((row) => row.id === "r1")?.data.name).toBe("alpha");
    expect(undone.rows.find((row) => row.id === "r2")?.data.age).toBe(31);
    expect(JSON.stringify(undone.rows)).toBe(JSON.stringify(rows));
  });

  it("keeps the transaction id through inversion", () => {
    const rows = buildPersonRows();
    const applied = applyBatch(rows, [{ rowId: "r1", columnId: "col-name", value: "X" }], columns);
    expect(applied.status).toBe("applied");
    if (applied.status !== "applied") throw new Error("unreachable");
    const withId = { ...applied.transaction, id: "tx-1" };
    expect(invertTransaction(withId).id).toBe("tx-1");
  });

  it("rejects applying a transaction with unknown cells without writing", () => {
    const rows = buildPersonRows();
    const bogus = {
      changes: [{ address: cellAddress("missing", "col-name"), previous: "a", next: "b" }],
    };
    const result = applyTransaction(rows, bogus, columns);
    expect(result.status).toBe("rejected");
    expect(result).toEqual({ status: "rejected", reason: "unknown-row" });
  });
});
