import { describe, it, expect } from "vitest";
import { applyBatch, type BatchCellEdit } from "../data/batch.js";
import { TransactionHistory } from "./history.js";
import type { GridColumn } from "../types/column.js";
import { buildPersonRows } from "../data/fixtures.js";

const columns: GridColumn[] = [
  { id: "col-name", accessorKey: "name" },
  { id: "col-age", accessorKey: "age" },
];

describe("TransactionHistory undo/redo", () => {
  it("undo restores previous values for a single-cell change", () => {
    const history = new TransactionHistory<{ id: string; name: string; age: number }>();
    const rows = buildPersonRows();
    const applied = applyBatch(
      rows,
      [{ rowId: "r1", columnId: "col-name", value: "ALPHA" }],
      columns,
    );
    expect(applied.status).toBe("applied");
    if (applied.status !== "applied") throw new Error("unreachable");
    history.commit(applied.transaction);

    const undone = history.undo(applied.rows, columns);
    expect(undone).not.toBeNull();
    if (!undone) throw new Error("unreachable");
    expect(undone.rows.find((row) => row.id === "r1")?.data.name).toBe("alpha");
    expect(history.canUndo()).toBe(false);

    const redone = history.redo(undone.rows, columns);
    expect(redone).not.toBeNull();
    if (!redone) throw new Error("unreachable");
    expect(redone.rows.find((row) => row.id === "r1")?.data.name).toBe("ALPHA");
    expect(history.canRedo()).toBe(false);
  });

  it("one multi-cell paste transaction undoes in one action", () => {
    const history = new TransactionHistory<{ id: string; name: string; age: number }>();
    const rows = buildPersonRows();
    const edits: BatchCellEdit[] = [
      { rowId: "r1", columnId: "col-name", value: "A1" },
      { rowId: "r1", columnId: "col-age", value: 50 },
      { rowId: "r2", columnId: "col-name", value: "B2" },
    ];
    const applied = applyBatch(rows, edits, columns);
    expect(applied.status).toBe("applied");
    if (applied.status !== "applied") throw new Error("unreachable");
    history.commit(applied.transaction);

    const undone = history.undo(applied.rows, columns);
    expect(undone).not.toBeNull();
    if (!undone) throw new Error("unreachable");
    expect(undone.rows.find((row) => row.id === "r1")?.data.name).toBe("alpha");
    expect(undone.rows.find((row) => row.id === "r1")?.data.age).toBe(30);
    expect(undone.rows.find((row) => row.id === "r2")?.data.name).toBe("beta");
    expect(JSON.stringify(undone.rows)).toBe(JSON.stringify(rows));
  });

  it("redo reapplies the transaction forward", () => {
    const history = new TransactionHistory<{ id: string; name: string; age: number }>();
    const rows = buildPersonRows();
    const applied = applyBatch(rows, [{ rowId: "r2", columnId: "col-age", value: 41 }], columns);
    expect(applied.status).toBe("applied");
    if (applied.status !== "applied") throw new Error("unreachable");
    history.commit(applied.transaction);
    history.undo(applied.rows, columns);
    const redone = history.redo(rows, columns);
    expect(redone).not.toBeNull();
    if (!redone) throw new Error("unreachable");
    expect(redone.rows.find((row) => row.id === "r2")?.data.age).toBe(41);
  });

  it("a new transaction after undo clears the redo branch", () => {
    const history = new TransactionHistory<{ id: string; name: string; age: number }>();
    const rows = buildPersonRows();
    const first = applyBatch(rows, [{ rowId: "r1", columnId: "col-name", value: "X" }], columns);
    expect(first.status).toBe("applied");
    if (first.status !== "applied") throw new Error("unreachable");
    history.commit(first.transaction);
    history.undo(first.rows, columns);
    expect(history.canRedo()).toBe(true);

    const second = applyBatch(rows, [{ rowId: "r2", columnId: "col-name", value: "Y" }], columns);
    expect(second.status).toBe("applied");
    if (second.status !== "applied") throw new Error("unreachable");
    history.commit(second.transaction);
    expect(history.canRedo()).toBe(false);
    expect(history.redoDepth()).toBe(0);
    expect(history.undoDepth()).toBe(1);
  });

  it("undo and redo on empty stacks are no-ops", () => {
    const history = new TransactionHistory<{ id: string; name: string; age: number }>();
    const rows = buildPersonRows();
    expect(history.undo(rows, columns)).toBeNull();
    expect(history.redo(rows, columns)).toBeNull();
    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);
  });

  it("undo returns null and leaves input untouched when application fails", () => {
    const history = new TransactionHistory<{ id: string; name: string; age: number }>();
    const rows = buildPersonRows();
    const applied = applyBatch(rows, [{ rowId: "r1", columnId: "col-name", value: "X" }], columns);
    expect(applied.status).toBe("applied");
    if (applied.status !== "applied") throw new Error("unreachable");
    const tampered = {
      ...applied.transaction,
      changes: applied.transaction.changes.map((change) => ({
        ...change,
        address: { ...change.address, rowId: "missing" },
      })),
    };
    history.commit(tampered);
    const before = JSON.stringify(rows);
    const result = history.undo(rows, columns);
    expect(result).toBeNull();
    expect(history.canUndo()).toBe(true);
    expect(JSON.stringify(rows)).toBe(before);
  });
});
