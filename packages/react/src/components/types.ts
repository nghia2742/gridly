import type { ReactNode } from "react";

/**
 * Initial typed column adapter for the Grid component.
 *
 * Aligned with the TanStack V9 plain object-key form (`accessorKey`); the
 * column ID doubles as the accessor when `accessorKey` is absent. Custom
 * renderers/editors and `meta` extension points are added by later issues.
 */
export interface GridColumnDef {
  /** Stable column identifier. Required. */
  id: string;
  /** Plain object-key accessor; falls back to the column ID. */
  accessorKey?: string;
  /** Optional header text. */
  header?: ReactNode;
}
