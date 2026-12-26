import type { ColumnId } from "./identity.js";

/**
 * Column metadata needed by the core engine.
 *
 * `meta` is the extension point for framework features (for example
 * `editable` flags layered by the React integration) so consumer-facing
 * options never leak into core internals.
 */
export interface GridColumnMeta {
  /** Optional human-readable header text. Core never renders it. */
  header?: string;
  /** Optional free-form extension metadata. */
  [key: string]: unknown;
}

/**
 * Framework-independent column definition needed by the core engine.
 *
 * Every column must expose a stable column ID. Column IDs survive sorting,
 * filtering, hiding and reordering; they never follow visual position.
 */
export interface GridColumn<TMeta extends GridColumnMeta = GridColumnMeta> {
  /** Stable column identifier. Required and validated at ingest. */
  id: ColumnId;
  /** Plain object-key accessor, aligned with TanStack V9 accessorKey form. */
  accessorKey?: string;
  /**
   * Whether two values of the column are the same, for values such as arrays that are
   * equal without being identical. Default `Object.is`.
   */
  equals?: (a: unknown, b: unknown) => boolean;
  /** Optional column metadata. */
  meta?: TMeta;
}
