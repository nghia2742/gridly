import { expect, it } from "vitest";
import type { GridCellContext, GridColumnDef, GridColumnMeta } from "./types.js";

/** `tsc` checks these; the assertions only show that the calls are real ones. */
interface Row {
  id: string;
  min: number;
}

const columns: GridColumnDef<Row>[] = [
  { id: "a", validate: (value, row) => (Number(value) < row.min ? "low" : null) },
  { id: "b", validate: (value) => (value === "" ? "required" : null) },
  { id: "c", validate: () => null, editable: (row) => row.min > 1 },
];

// Each on its own: in one array TypeScript does not report them all.
// @ts-expect-error -- the row is a Row
void ({ id: "d", validate: (_value, row) => row.missing } satisfies GridColumnDef<Row>);
// @ts-expect-error -- the value is unknown
void ({ id: "e", validate: (value) => value } satisfies GridColumnDef<Row>);
// @ts-expect-error -- the row is a Row
void ({ id: "f", editable: (row) => row.missing } satisfies GridColumnDef<Row>);

it("can be called with the value alone, and keeps the row typed", () => {
  const metas: GridColumnMeta[] = columns;
  const inCell = (context: GridCellContext<Row>) => context.column.validate?.(context.value);
  const wrap = <T>(column: GridColumnDef<T>): GridColumnDef<T> => ({
    ...column,
    validate: (value) => (value === null ? "none" : (column.validate?.(value) ?? null)),
  });
  const withRow = <T>(column: GridColumnDef<T>, value: unknown, row: T) =>
    column.validate?.(value, row);

  expect(metas[1]?.validate?.("")).toBe("required");
  expect(metas[0]?.validate?.(1, { min: 2 })).toBe("low");
  expect(columns[1]?.validate?.("")).toBe("required");
  expect(columns[0]?.validate?.(1, { id: "r", min: 2 })).toBe("low");
  expect(withRow(columns[0]!, 3, { id: "r", min: 2 })).toBeNull();
  expect(inCell({ column: metas[1]!, value: "" } as GridCellContext<Row>)).toBe("required");
  expect(wrap(columns[1]!).validate?.("")).toBe("required");
  // @ts-expect-error -- not a Row
  columns[1]?.validate?.("", { min: "2" });
});
