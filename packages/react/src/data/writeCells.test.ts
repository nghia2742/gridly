import { describe, expect, it } from "vitest";
import { writeCells, type SourceRow } from "./writeCells.js";

type Row = { id: string; name: string; qty: number };

const rows: SourceRow<Row>[] = [
  { id: "a", original: { id: "a", name: "Apple", qty: 1 } },
  { id: "b", original: { id: "b", name: "Banana", qty: 2 } },
];
const columns = [{ id: "name" }, { id: "count", accessorKey: "qty" }];

describe("writeCells", () => {
  it("applies edits in row order through the column's accessorKey", () => {
    const result = writeCells(rows, columns, [
      { rowId: "b", columnId: "count", value: 20 },
      { rowId: "a", columnId: "name", value: "Avocado" },
    ]);
    expect(result?.nextData).toEqual([
      { id: "a", name: "Avocado", qty: 1 },
      { id: "b", name: "Banana", qty: 20 },
    ]);
    expect(result?.transaction.changes).toHaveLength(2);
  });

  it("does not mutate the rows it was given", () => {
    const before = structuredClone(rows);
    writeCells(rows, columns, [{ rowId: "a", columnId: "name", value: "X" }]);
    expect(rows).toEqual(before);
  });

  it("leaves unchanged rows as the same objects", () => {
    const result = writeCells(rows, columns, [{ rowId: "a", columnId: "name", value: "X" }]);
    expect(result?.nextData[1]).toBe(rows[1]?.original);
  });

  it("keeps only cells whose value really changed in the transaction", () => {
    const result = writeCells(rows, columns, [
      { rowId: "a", columnId: "name", value: "Apple" },
      { rowId: "b", columnId: "name", value: "Berry" },
    ]);
    expect(result?.transaction.changes.map((change) => change.address)).toEqual([
      { rowId: "b", columnId: "name" },
    ]);
  });

  it("gives an empty transaction when nothing changes", () => {
    const result = writeCells(rows, columns, [{ rowId: "a", columnId: "name", value: "Apple" }]);
    expect(result?.transaction.changes).toEqual([]);
  });

  it("writes nothing when one target no longer exists", () => {
    expect(
      writeCells(rows, columns, [
        { rowId: "a", columnId: "name", value: "X" },
        { rowId: "gone", columnId: "name", value: "Y" },
      ]),
    ).toBeNull();
    expect(writeCells(rows, columns, [{ rowId: "a", columnId: "missing", value: "Y" }])).toBeNull();
  });
});
