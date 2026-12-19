import { describe, it, expect } from "vitest";
import { cellAddress, resolveRowId, type GridRow } from "../index.js";
import { updateCell, updateRowData, updateRowFields, type UpdateResult } from "./update.js";
import type { GridColumn } from "../types/column.js";

type Person = { id: string; name: string; age: number };

function buildRows(): GridRow<Person>[] {
  const source = [
    { id: "r1", name: "alpha" },
    { id: "r2", name: "beta" },
  ];
  return source.map((row, index) => ({
    id: resolveRowId(row, index, (r) => r.id),
    data: { id: row.id, name: row.name, age: 30 + index },
  }));
}

const columns: GridColumn[] = [
  { id: "col-name", accessorKey: "name" },
  { id: "col-age", accessorKey: "age" },
];

describe("updateCell", () => {
  it("updates the target cell immutably by stable IDs", () => {
    const rows = buildRows();
    const result = updateCell(rows, cellAddress("r1", "col-name"), "ALPHA", columns);
    expect(result.status).toBe("updated");
    if (result.status !== "updated") throw new Error("unreachable");
    const updated = result.rows.find((row) => row.id === "r1");
    expect(updated?.data.name).toBe("ALPHA");
    const untouched = result.rows.find((row) => row.id === "r2");
    expect(untouched?.data.name).toBe("beta");
  });

  it("falls back to column id when accessorKey is absent", () => {
    const rows = buildRows();
    const localColumns: GridColumn[] = [{ id: "name" }];
    const result = updateCell(rows, cellAddress("r2", "name"), "BETA", localColumns);
    expect(result.status).toBe("updated");
    if (result.status !== "updated") throw new Error("unreachable");
    expect(result.rows.find((row) => row.id === "r2")?.data.name).toBe("BETA");
  });

  it("rejects unknown rows explicitly", () => {
    const rows = buildRows();
    const result = updateCell(rows, cellAddress("missing", "col-name"), "x", columns);
    expect(result).toEqual({ status: "rejected", reason: "unknown-row" });
  });

  it("rejects unknown columns explicitly", () => {
    const rows = buildRows();
    const result = updateCell(rows, cellAddress("r1", "col-nope"), "x", columns);
    expect(result).toEqual({ status: "rejected", reason: "unknown-column" });
  });

  it("rejects invalid addresses", () => {
    const rows = buildRows();
    expect(updateCell(rows, cellAddress("", "col-name"), "x", columns)).toEqual({
      status: "rejected",
      reason: "invalid-address",
    });
    expect(updateCell(rows, cellAddress(" r1 ", "col-name"), "x", columns)).toEqual({
      status: "rejected",
      reason: "invalid-address",
    });
  });

  it("never mutates consumer-owned input", () => {
    const rows = buildRows();
    const before = JSON.stringify(rows);
    updateCell(rows, cellAddress("r1", "col-age"), 99, columns);
    updateCell(rows, cellAddress("r2", "col-name"), "zzz", columns);
    expect(JSON.stringify(rows)).toBe(before);
    expect(rows[0]?.data.age).toBe(30);
  });

  it("returns a new rows array without partial writes on rejection", () => {
    const rows = buildRows();
    const rejected = updateCell(rows, cellAddress("missing", "col-name"), "x", columns) as {
      status: "rejected";
    };
    expect(rejected.status).toBe("rejected");
    expect(rows.every((row) => row.data.name !== undefined)).toBe(true);
  });
});

describe("updateRowData", () => {
  it("replaces row data immutably by stable row ID", () => {
    const rows = buildRows();
    const replacement: Person = { id: "r1", name: "replaced", age: 1 };
    const result = updateRowData(rows, "r1", replacement);
    expect(result.status).toBe("updated");
    if (result.status !== "updated") throw new Error("unreachable");
    expect(result.rows.find((row) => row.id === "r1")?.data.name).toBe("replaced");
    expect(rows.find((row) => row.id === "r1")?.data.name).toBe("alpha");
  });

  it("rejects unknown rows", () => {
    const rows = buildRows();
    expect(updateRowData(rows, "missing", { id: "x", name: "y", age: 0 })).toEqual({
      status: "rejected",
      reason: "unknown-row",
    });
  });
});

describe("updateRowFields", () => {
  it("patches top-level fields by stable row ID", () => {
    const rows = buildRows();
    const result = updateRowFields(rows, "r1", { age: 99 });
    expect(result.status).toBe("updated");
    if (result.status !== "updated") throw new Error("unreachable");
    expect(result.rows.find((row) => row.id === "r1")?.data.age).toBe(99);
    expect(result.rows.find((row) => row.id === "r1")?.data.name).toBe("alpha");
  });

  it("rejects unknown rows", () => {
    const rows = buildRows();
    const result: UpdateResult<Person> = updateRowFields(rows, "missing", { age: 1 });
    expect(result).toEqual({ status: "rejected", reason: "unknown-row" });
  });

  it("leaves other rows untouched", () => {
    const rows = buildRows();
    const result = updateRowFields(rows, "r2", { name: "BETA" });
    expect(result.status).toBe("updated");
    if (result.status !== "updated") throw new Error("unreachable");
    expect(result.rows.find((row) => row.id === "r1")?.data.name).toBe("alpha");
  });
});
