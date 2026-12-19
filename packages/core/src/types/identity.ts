/**
 * Stable identity primitives for rows, columns and cells.
 *
 * Cells are identified by `{ rowId, columnId }` and never by a persistent row
 * index: sorting and filtering change visual positions but must not change row
 * identity. See docs/agents/core-engine.md.
 */

/** Stable identifier for a row. Opaque to the core engine. */
export type RowId = string;

/** Stable identifier for a column. Opaque to the core engine. */
export type ColumnId = string;

/**
 * Framework-independent cell address.
 *
 * Identifies a cell by stable row and column identifiers. Never derive a cell
 * address from a visual row position: it changes when sorting or filtering.
 */
export interface CellAddress {
  rowId: RowId;
  columnId: ColumnId;
}

/** Constructs a cell address from stable identifiers. */
export function cellAddress(rowId: RowId, columnId: ColumnId): CellAddress {
  return { rowId, columnId };
}

/** Structural equality for cell addresses. */
export function isSameCell(a: CellAddress, b: CellAddress): boolean {
  return a.rowId === b.rowId && a.columnId === b.columnId;
}

/** Stable row ID supplied by the consumer, or a documented default otherwise. */
export type GetRowId<TData> = (row: TData, index: number) => RowId;

/** Prefix used by the documented default row ID. */
export const DEFAULT_ROW_ID_PREFIX = "gridly-row-";

/**
 * Validates a row identifier.
 *
 * A row ID must be a non-empty string without leading or trailing whitespace.
 * Whitespace-only IDs are rejected because they cannot round-trip through
 * serialization boundaries (clipboard TSV, storage) unchanged.
 */
export function isValidRowId(value: unknown): value is RowId {
  if (typeof value !== "string") return false;
  if (value.length === 0) return false;
  return value === value.trim();
}

/** Validates a column identifier with the same rules as row IDs. */
export function isValidColumnId(value: unknown): value is ColumnId {
  return isValidRowId(value);
}

/**
 * Error thrown when a row ID contract is violated.
 *
 * Validation fails fast at ingest time: a table with an invalid row ID is
 * rejected before any rendering or mutation runs.
 */
export class RowIdContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RowIdContractError";
  }
}

/**
 * Resolves the stable row ID for a row.
 *
 * - With `getRowId`: the consumer supplies the ID and Gridly validates it.
 * - Without `getRowId`: the documented default `${DEFAULT_ROW_ID_PREFIX}${index}`
 *   where `index` is the row's position **at ingest time**. The ID is captured
 *   once and does not follow sorting or filtering, so visual reordering never
 *   changes row identity.
 *
 * @throws RowIdContractError when a supplied row ID is not a valid RowId.
 */
export function resolveRowId<TData>(
  row: TData,
  index: number,
  getRowId?: GetRowId<TData>,
): RowId {
  if (getRowId) {
    const id = getRowId(row, index);
    if (!isValidRowId(id)) {
      throw new RowIdContractError(
        `getRowId returned an invalid row ID at index ${index}: ${JSON.stringify(id)}. Row IDs must be non-empty strings without leading or trailing whitespace.`,
      );
    }
    return id;
  }
  return `${DEFAULT_ROW_ID_PREFIX}${index}`;
}
