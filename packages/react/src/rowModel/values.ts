import type { GridColumnMeta } from "../components/types.js";

/** Reads the value a column shows of a row. A field with dots, such as `a.b`, is a path. */
export function valueReader(column: GridColumnMeta | undefined): (row: unknown) => unknown {
  if (column === undefined) return () => undefined;
  const field = (column.accessorKey ?? column.id) as string;
  if (typeof field !== "string" || !field.includes(".")) {
    return (row) => (row as Record<string, unknown>)[field];
  }
  const keys = field.split(".");
  return (row) => {
    let value = row as Record<string, unknown> | null | undefined;
    for (const key of keys) value = value?.[key] as typeof value;
    return value;
  };
}

/**
 * Values of rows by field, kept while `data` is the same array, so that rendering again does not
 * read them again. A row that is no object is read every time.
 */
export function valueCache(): (row: unknown, column: GridColumnMeta | undefined) => unknown {
  const rows = new WeakMap<object, Map<unknown, unknown>>();
  return (row, column) => {
    if (column === undefined) return undefined;
    if (typeof row !== "object" || row === null) return valueReader(column)(row);
    let values = rows.get(row);
    if (values === undefined) rows.set(row, (values = new Map()));
    const field = column.accessorKey ?? column.id;
    if (!values.has(field)) values.set(field, valueReader(column)(row));
    return values.get(field);
  };
}

/** Equal content: a consumer may pass a new array with the same sort on every render. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  const plain = (value: object) =>
    Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype;
  if (!plain(a) || !plain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && sameValue(a[key as never], b[key as never]))
  );
}
