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
  /** Cells in this column can be edited (double-click opens the editor). Default false. */
  editable?: boolean;
  /** Column can be filtered through the header filter input. Default false. */
  filterable?: boolean;
  /** Editor kind; defaults to number for numeric values, text otherwise. */
  editor?: "text" | "number";
  /** Optional Zod schema overriding the default editor validation. */
  schema?: import("zod").ZodTypeAny;
  /** Optional plain validator (value) => error message or null; takes precedence over schema. */
  validate?: (value: unknown) => string | null;
}
