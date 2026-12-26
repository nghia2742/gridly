import type { CellChange } from "./transaction.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";

/**
 * The cells whose value differs between two versions of the same rows, matched
 * by stable row ID and read through each column's `accessorKey` (falling back
 * to the column ID). Values compare with the column's `equals`, else `Object.is`.
 *
 * Rows in `current` keep their order and columns theirs. Rows that exist in
 * only one of the two versions are left out. A row whose object did not change
 * is skipped without reading its fields, so a large table costs little.
 */
export function diffRows<TData>(
  base: readonly GridRow<TData>[],
  current: readonly GridRow<TData>[],
  columns: readonly GridColumn[],
): CellChange[] {
  const baseById = new Map(base.map((row) => [row.id, row.data]));
  const diff = createRowDiff(columns);
  const changes: CellChange[] = [];
  for (const row of current) {
    if (!baseById.has(row.id)) continue;
    for (const change of diff(row.id, baseById.get(row.id), row.data)) changes.push(change);
  }
  return changes;
}

const SAME: CellChange[] = [];

/** `diffRows` for one row at a time, for a caller that matches the rows itself. */
export function createRowDiff(
  columns: readonly GridColumn[],
): (rowId: string, before: unknown, after: unknown) => CellChange[] {
  const fields = columns.map((column) => ({
    id: column.id,
    field: column.accessorKey ?? column.id,
    equals: column.equals ?? Object.is,
  }));
  return (rowId, before, after) => {
    if (Object.is(before, after)) return SAME;
    const previousRecord = before as Record<string, unknown> | null | undefined;
    const nextRecord = after as Record<string, unknown> | null | undefined;
    const changes: CellChange[] = [];
    for (const { id, field, equals } of fields) {
      const previous = previousRecord?.[field];
      const next = nextRecord?.[field];
      if (!equals(previous, next)) {
        changes.push({ address: { rowId, columnId: id }, previous, next });
      }
    }
    return changes;
  };
}
