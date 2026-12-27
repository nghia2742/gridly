import type { FocusEvent, MouseEvent, PointerEvent, ReactNode } from "react";
import type { CellAddress } from "@niano/gridly-core";
import type { ColumnSlot } from "../columns/columnWindow.js";
import type { ColumnLayout } from "../columns/layout.js";
import type { GridLabels } from "../labels.js";
import type { pinProps } from "./GridCell.js";
import type { GridColumnDef } from "./types.js";

/** What all cells share. A new object renders every one again. */
export interface CellShape<TData> {
  /** The consumer's array: a new one can bring new renderers. */
  columns: GridColumnDef<TData>[];
  /** Everything about the shown columns and where they stand. */
  signature: string;
  /** Counts `data` arrays that Gridly's own edits did not make. */
  dataVersion: number;
  columnIds: readonly string[];
  byId: ReadonlyMap<string, GridColumnDef<TData>>;
  /** Whether a column has its own `cell` renderer. */
  hasRenderer: boolean;
  layout: readonly ColumnLayout[];
  pinnedWidth: { left: number; right: number };
  /** Whether cells say which column they are in. */
  indexed: boolean;
  leadingColumns: number;
  rowHeight: number;
  labels: GridLabels;
  errorIdPrefix: string;
}

/** What rows share: a new column window renders the rows, and only the cells it adds. */
export interface RowShape<TData> {
  cells: CellShape<TData>;
  slots: readonly ColumnSlot[];
}

/** What rows and cells call. Read through a ref, so that it is always that of the last render. */
export interface RowApi<TData> {
  readValue: (row: TData, column: GridColumnDef<TData> | undefined) => unknown;
  focus: (event: FocusEvent<HTMLTableCellElement>, address: CellAddress) => void;
  mouseDown: (
    event: MouseEvent<HTMLTableCellElement>,
    address: CellAddress,
    selected: boolean,
  ) => void;
  mouseEnter: (address: CellAddress) => void;
  pointerDown: (event: PointerEvent<HTMLTableCellElement>, address: CellAddress) => void;
  click: (event: MouseEvent<HTMLTableCellElement>, address: CellAddress) => void;
  doubleClick: (address: CellAddress) => void;
  contextMenu: (event: MouseEvent<HTMLTableCellElement>, address: CellAddress) => void;
  startFill: (event: PointerEvent<HTMLElement>) => void;
  toggleRow: (rowId: string, extend: boolean) => void;
}

export type ApiRef<TData> = { readonly current: RowApi<TData> };

/** The cell with the open editor. A new one on every render, as the editor's inputs are. */
export interface EditingCell<TData> {
  columnIndex: number;
  render: (cell: {
    row: TData;
    rowId: string;
    columnId: string;
    column: GridColumnDef<TData> | undefined;
    value: unknown;
    cellLayout: ColumnLayout | undefined;
    messageInset: { left: number; right: number } | null;
    position: ReturnType<typeof pinProps>;
  }) => ReactNode;
}

export interface CellProps<TData> {
  shape: CellShape<TData>;
  api: ApiRef<TData>;
  row: TData;
  rowId: string;
  rowIndex: number;
  columnIndex: number;
  /** The `CELL_` bits. */
  flags: number;
  error: string | undefined;
  isActive: boolean;
  isTabStop: boolean;
  hasFillHandle: boolean;
  editing: EditingCell<TData> | null;
  /**
   * For a custom `cell` only, else null: new when the consumer rendered, as the renderer may
   * read state of its own.
   */
  consumer: object | null;
}

export interface RowProps<TData> {
  shape: RowShape<TData>;
  api: ApiRef<TData>;
  /** As in `CellProps`; null without any custom `cell`. */
  consumer: object | null;
  measure: (node: HTMLTableRowElement | null) => void;
  row: TData;
  rowId: string;
  /** Among the loaded rows. */
  rowIndex: number;
  /** Among all rows, when they differ: rows from a server. */
  position: number | undefined;
  ariaRowIndex: number;
  /** Position from 1, for the label of the checkbox. */
  place: number;
  /** Undefined in a grid without row selection. */
  ticked: boolean | undefined;
  /** By place in `shape.slots`. */
  flags: readonly number[];
  /** By place in `shape.slots`; null without errors. */
  errors: readonly (string | undefined)[] | null;
  activeColumn: string | null;
  tabColumn: string | null;
  /** -1 without the fill handle. */
  fillColumn: number;
  editing: EditingCell<TData> | null;
}
