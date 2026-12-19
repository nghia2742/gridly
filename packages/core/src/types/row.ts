import type { RowId } from "./identity.js";

/**
 * Row metadata needed by the core engine.
 *
 * Rows are identified by their stable row ID. Visual position (`index`) is
 * ingest-time only: it is captured once and never used as identity.
 */
export interface GridRow<TData = unknown> {
  /** Stable row identifier captured at ingest time. */
  id: RowId;
  /** Consumer-owned row data. Gridly never mutates it. */
  data: TData;
}
