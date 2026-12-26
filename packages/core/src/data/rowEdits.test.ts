import { describe, expect, it } from "vitest";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { applyEdits, type GridEdits } from "./rowEdits.js";
import { applyTransaction, invertTransaction } from "./transaction.js";

type Row = { a: number };
const columns: GridColumn[] = [{ id: "a" }];
const row = (id: string, a = 0): GridRow<Row> => ({ id, data: { a } });
const start = ["r1", "r2", "r3", "r4"].map((id, index) => row(id, index + 1));
const ids = (rows: GridRow<Row>[]) => rows.map(({ id }) => id).join(" ");

function apply(edits: GridEdits<Row>, rows = start) {
  const result = applyEdits(rows, edits, columns);
  if (result.status !== "applied") throw new Error(result.reason);
  return result;
}

describe("applyEdits", () => {
  it("adds rows at the end, before a row or after a row", () => {
    const rows = [row("n1"), row("n2")];
    expect(ids(apply({ insert: { rows } }).rows)).toBe("r1 r2 r3 r4 n1 n2");
    expect(ids(apply({ insert: { rows, at: { before: "r1" } } }).rows)).toBe("n1 n2 r1 r2 r3 r4");
    expect(ids(apply({ insert: { rows, at: { after: "r2" } } }).rows)).toBe("r1 r2 n1 n2 r3 r4");
    expect(ids(apply({ insert: { rows } }, []).rows)).toBe("n1 n2");
  });

  it("changes cells, inserts and deletes as one transaction that inverts exactly", () => {
    const { rows, transaction } = apply({
      cells: [{ rowId: "r1", columnId: "a", value: 9 }],
      insert: { rows: [row("n1"), row("n2")], at: { after: "r2" } },
      remove: ["r2", "r4"],
    });
    expect(ids(rows)).toBe("r1 n1 n2 r3");
    expect(rows[0]?.data.a).toBe(9);
    expect(transaction.changes).toHaveLength(1);
    expect(transaction.insertedRows?.map((entry) => entry.rowId)).toEqual(["n1", "n2"]);
    expect(transaction.deletedRows?.map((entry) => entry.rowId)).toEqual(["r2", "r4"]);

    const undone = applyTransaction(rows, invertTransaction(transaction), columns);
    expect(undone).toEqual({ status: "updated", rows: start });
    expect(applyTransaction(start, transaction, columns)).toEqual({ status: "updated", rows });
    expect(ids(start)).toBe("r1 r2 r3 r4");
  });

  it("keeps a cell-only transaction as it was", () => {
    const { transaction } = apply({ cells: [{ rowId: "r1", columnId: "a", value: 9 }] });
    expect(Object.keys(transaction)).toEqual(["changes"]);
    expect(Object.keys(invertTransaction(transaction))).toEqual(["changes"]);
  });

  it("rejects everything when one part does not fit", () => {
    const reason = (edits: GridEdits<Row>) => {
      const result = applyEdits(start, edits, columns);
      return result.status === "rejected" ? result.reason : result.status;
    };
    expect(reason({ insert: { rows: [row("n1"), row("r2")] } })).toBe("duplicate-row");
    expect(reason({ insert: { rows: [row("n1"), row("n1")] } })).toBe("duplicate-row");
    expect(reason({ insert: { rows: [row("")] } })).toBe("invalid-address");
    expect(reason({ insert: { rows: [row("n1")], at: { after: "gone" } } })).toBe("unknown-row");
    expect(reason({ remove: ["r1", "gone"] })).toBe("unknown-row");
    expect(reason({ remove: ["r1"], cells: [{ rowId: "r1", columnId: "a", value: 1 }] })).toBe(
      "unknown-row",
    );
    expect(reason({ cells: [{ rowId: "r1", columnId: "gone", value: 1 }] })).toBe("unknown-column");
  });
});

describe("applyTransaction with rows", () => {
  const { rows: without, transaction } = apply({ remove: ["r2", "r3"] });
  const restore = (rows: GridRow<Row>[]) => {
    const result = applyTransaction(rows, invertTransaction(transaction), columns);
    return result.status === "updated" ? ids(result.rows) : result.reason;
  };

  it("restores rows in place, next to the neighbours that are left", () => {
    expect(restore(without)).toBe("r1 r2 r3 r4");
    // The row before them is gone, and new rows came first.
    expect(restore([row("x"), row("y"), row("r4")])).toBe("x y r2 r3 r4");
    // The row after them is gone.
    expect(restore([row("x"), row("r1"), row("y")])).toBe("x r1 r2 r3 y");
    // Both are gone: the old index, as far as there are rows.
    expect(restore([row("x"), row("y")])).toBe("x r2 r3 y");
    expect(restore([])).toBe("r2 r3");
  });

  it("restores a first row and scattered rows", () => {
    const { rows, transaction: scattered } = apply({ remove: ["r1", "r3"] });
    const undone = applyTransaction(rows, invertTransaction(scattered), columns);
    expect(undone.status === "updated" && ids(undone.rows)).toBe("r1 r2 r3 r4");
  });

  it("does not insert an ID that exists, nor delete a row that is gone", () => {
    expect(restore(start)).toBe("duplicate-row");
    expect(applyTransaction(without, transaction, columns)).toEqual({
      status: "rejected",
      reason: "unknown-row",
    });
  });
});
