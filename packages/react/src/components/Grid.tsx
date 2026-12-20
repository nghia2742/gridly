"use client";

import {
  cellSelectionFeature,
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFns,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table";
import {
  defaultRangeExtractor,
  measureElement,
  useVirtualizer,
  type Range,
} from "@tanstack/react-virtual";
import type { CSSProperties, FocusEvent, MouseEvent, ReactNode } from "react";
import { Fragment, useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  rangeBounds,
  replayHistory,
  resolveRowId,
  TransactionHistory,
  type BatchCellEdit,
  type CellAddress,
  type CellPosition,
  type HistoryDirection,
  type RangeBounds,
} from "@gridly/core";
import type {
  GridCellSelectionState,
  GridColumnDef,
  GridColumnFiltersState,
  GridColumnMeta,
  GridSortingState,
} from "./types.js";
import { EditorCell } from "./EditorCell.js";
import { cellKind, defaultColumnValidate } from "./columnValidate.js";
import { copySelection, cutSelection, type ClipboardTable } from "../clipboard/clipboard.js";
import { pasteTsv } from "../clipboard/paste.js";
import { toCoreColumns, toCoreRows, writeCells, type SourceRow } from "../data/writeCells.js";
import { useSelectionScroll } from "../drag/useSelectionScroll.js";
import { fillCells } from "../fill/fillCells.js";
import { useFillDrag } from "../fill/useFillDrag.js";
import { focusIsVisible, moveFocus, type FocusDirection } from "../focus/activeCell.js";
import {
  focusWithin,
  isFocusTarget,
  isInteractiveTarget,
  scrollCellIntoView,
} from "../focus/domFocus.js";
import { useActiveCell } from "../focus/useActiveCell.js";
import { useControllableState } from "../state/useControllableState.js";

const features = tableFeatures({
  cellSelectionFeature,
  rowSortingFeature,
  columnFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns,
  filterFns,
});

/** Default estimated row height in pixels before measurement. */
const DEFAULT_ROW_HEIGHT = 35;

/** Default overscan rows rendered above and below the visible window. */
const DEFAULT_OVERSCAN = 5;

/** Default scroll container height in pixels. */
const DEFAULT_HEIGHT = 400;

/** Undo steps kept per grid; the oldest are dropped. */
const HISTORY_LIMIT = 100;

/** Row shown when the column filters hide every data row. */
const EMPTY_MESSAGE = "No matching rows";

/**
 * Dragging over data cells selects a Gridly range, so the browser's own text
 * selection is turned off. Inline so it also works without the stylesheet;
 * editing cells never get it.
 */
const CELL_STYLE: CSSProperties = { userSelect: "none", WebkitUserSelect: "none" };

/** Inline so the handle also works without the stylesheet; its color is a theme token. */
const FILL_HANDLE_STYLE: CSSProperties = {
  position: "absolute",
  right: 0,
  bottom: 0,
  width: 8,
  height: 8,
  cursor: "crosshair",
  // Dragging the handle by touch must not pan the grid.
  touchAction: "none",
  background: "var(--gridly-color-fill-handle, #2563eb)",
};

/** Cell that holds the fill handle, which is positioned against it. */
const FILL_CORNER_STYLE: CSSProperties = { ...CELL_STYLE, position: "relative" };

const stopEvent = (event: MouseEvent) => event.stopPropagation();

function inBounds(bounds: RangeBounds | null, rowIndex: number, columnIndex: number): boolean {
  return (
    bounds !== null &&
    rowIndex >= bounds.minRowIndex &&
    rowIndex <= bounds.maxRowIndex &&
    columnIndex >= bounds.minColumnIndex &&
    columnIndex <= bounds.maxColumnIndex
  );
}

function sameCell(a: CellAddress | null, b: CellAddress | null): boolean {
  return a !== null && b !== null && a.rowId === b.rowId && a.columnId === b.columnId;
}

/** Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y redo. */
function historyShortcut(event: React.KeyboardEvent): HistoryDirection | undefined {
  // AltGr reports Ctrl+Alt while typing characters on some keyboard layouts.
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return undefined;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  return key === "y" && !event.shiftKey ? "redo" : undefined;
}

/**
 * Public React Grid component with row virtualization.
 *
 * Renders headers always and only the visible rows plus a configurable
 * overscan through TanStack Virtual; the scroll container is the root div.
 * The virtual range is connected to the final displayed row model
 * (`table.getRowModel().rows`), so sorting or filtering that reorders rows
 * re-maps the same stable row IDs to new visual positions without identity
 * changes. Row keys are stable row IDs.
 */
export function Grid<TData extends RowData>({
  data,
  columns,
  getRowId,
  className,
  overscan = DEFAULT_OVERSCAN,
  rowHeight = DEFAULT_ROW_HEIGHT,
  onDataChange,
  activeCell: activeCellProp,
  defaultActiveCell,
  onActiveCellChange,
  cellSelection: cellSelectionProp,
  defaultCellSelection,
  onCellSelectionChange,
  sorting: sortingProp,
  defaultSorting,
  onSortingChange,
  columnFilters: columnFiltersProp,
  defaultColumnFilters,
  onColumnFiltersChange,
}: {
  data: TData[];
  columns: GridColumnDef<TData>[];
  getRowId?: (row: TData, index: number) => string;
  className?: string;
  /** Overscan rows rendered above and below the visible window. Default 5. */
  overscan?: number;
  /** Estimated row height in pixels before measurement. Default 35. */
  rowHeight?: number;
  /** Called with immutable next data when an editor commits; absent means edits are not persisted. */
  onDataChange?: (nextData: TData[]) => void;
  /** Controlled active cell; when provided, the consumer's value is authoritative. */
  activeCell?: CellAddress | null;
  /** Initial active cell when uncontrolled. Default null. */
  defaultActiveCell?: CellAddress | null;
  /** Called with the proposed next active cell (also reports uncontrolled changes). */
  onActiveCellChange?: (next: CellAddress | null) => void;
  /** Controlled cell selection ranges; when provided, the consumer's value is authoritative. */
  cellSelection?: GridCellSelectionState;
  /** Initial cell selection when uncontrolled. Default empty. */
  defaultCellSelection?: GridCellSelectionState;
  /** Called with the proposed next cell selection (also reports uncontrolled changes). */
  onCellSelectionChange?: (next: GridCellSelectionState) => void;
  /** Controlled sorting state; when provided, the consumer's value is authoritative. */
  sorting?: GridSortingState;
  /** Initial sorting state when uncontrolled. Default empty. */
  defaultSorting?: GridSortingState;
  /** Called with the proposed next sorting state (also reports uncontrolled changes). */
  onSortingChange?: (next: GridSortingState) => void;
  /** Controlled column filters; when provided, the consumer's value is authoritative. */
  columnFilters?: GridColumnFiltersState;
  /** Initial column filters when uncontrolled. Default empty. */
  defaultColumnFilters?: GridColumnFiltersState;
  /** Called with the proposed next column filters (also reports uncontrolled changes). */
  onColumnFiltersChange?: (next: GridColumnFiltersState) => void;
}): ReactNode {
  const scrollRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLTableSectionElement>(null);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  /** Cell a key press asked to activate; it gets DOM focus once it is active. */
  const pendingFocus = useRef<CellAddress | null>(null);
  /** Cell whose editor closed while it had focus; it gets DOM focus back. */
  const returnFocusTo = useRef<CellAddress | null>(null);
  /** Set while Gridly itself focuses a cell, so `onFocus` does not re-activate it. */
  const focusingCell = useRef(false);
  /** Cell under the pointer: already in view, and scrolling it would disturb a drag. */
  const skipScrollFor = useRef<CellAddress | null>(null);
  const editorHasFocus = useRef(false);
  // Default row IDs (no consumer getRowId) are captured per row object at first
  // sight so reordering the same rows never changes their identities.
  const rowIdCache = useRef(new WeakMap<object, string>());
  const [sorting, setSorting] = useControllableState<GridSortingState>({
    value: sortingProp,
    defaultValue: defaultSorting ?? [],
    onChange: onSortingChange,
  });
  const [columnFilters, setColumnFilters] = useControllableState<GridColumnFiltersState>({
    value: columnFiltersProp,
    defaultValue: defaultColumnFilters ?? [],
    onChange: onColumnFiltersChange,
  });
  const [cellSelection, setCellSelection] = useControllableState<GridCellSelectionState>({
    value: cellSelectionProp,
    defaultValue: defaultCellSelection ?? [],
    onChange: onCellSelectionChange,
  });
  // A drag spans many renders, so its handlers need the selection of the last one.
  const latestSelection = useRef(cellSelection);
  latestSelection.current = cellSelection;
  /** Set by Shift+Arrow: the extended edge of the selection has to become visible. */
  const revealSelectionEdge = useRef(false);
  const tableColumns = columns.map(
    (column) =>
      ({
        accessorKey: column.accessorKey ?? column.id,
        id: column.id,
        header: column.header,
      }) as ColumnDef<typeof features, RowData, unknown>,
  );
  /** Next data made by a fill: its new selection must survive the reset on data changes. */
  const [filledData] = useState(() => new WeakSet<object>());
  const table = useTable({
    features,
    columns: tableColumns as ColumnDef<typeof features, RowData, unknown>[],
    data,
    state: { sorting, columnFilters, cellSelection },
    autoResetCellSelection: !filledData.has(data),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onCellSelectionChange: setCellSelection,
    getRowId: (row: RowData, index: number) => {
      const resolved = resolveRowId(row as TData, index, getRowId);
      if (getRowId === undefined) {
        const cache = rowIdCache.current;
        const key = row as object;
        if (!cache.has(key)) cache.set(key, resolved);
        return cache.get(key) ?? resolved;
      }
      return resolved;
    },
  });

  const displayedRows = table.getRowModel().rows;
  const columnIds = table
    .getHeaderGroups()
    .flatMap((group) => group.headers.map((header) => header.column.id));
  const focusOrders = {
    rowIds: displayedRows.map((row) => row.id),
    columnIds,
  };
  const { activeCell, activate, clear } = useActiveCell(focusOrders, {
    activeCell: activeCellProp,
    defaultActiveCell,
    onActiveCellChange,
  });
  const columnFilterInput = (columnId: string): boolean =>
    (columns.find((entry) => entry.id === columnId)?.filterable ?? false) === true;
  const [editingCell, setEditingCell] = useState<{ rowId: string; columnId: string } | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [clipboardError, setClipboardError] = useState<string | null>(null);
  const reportError = (message: string) => {
    setClipboardError(message);
    setTimeout(() => setClipboardError(null), 3000);
  };
  /** Cell dismissed with Escape: no longer active, but it keeps DOM focus and stays mounted. */
  const [dismissedCell, setDismissedCell] = useState<CellAddress | null>(null);

  const [history] = useState(() => new TransactionHistory<TData>({ limit: HISTORY_LIMIT }));

  /** Every source row in `data` order, read from the table so it is never stale. */
  const sourceRows = (): SourceRow<TData>[] =>
    table.getCoreRowModel().rows.map((row) => ({ id: row.id, original: row.original as TData }));

  /** Hands next data to the consumer. Replaced row objects keep their default row IDs. */
  const proposeData = (rows: SourceRow<TData>[], nextData: TData[]) => {
    if (getRowId === undefined) {
      rows.forEach((row, index) => {
        const next = nextData[index];
        if (next !== row.original) rowIdCache.current.set(next as object, row.id);
      });
    }
    onDataChange?.(nextData);
  };

  /** Every edit made in the grid goes through here and becomes one undo step. */
  const writeEdits = (edits: BatchCellEdit[], keepSelection = false): boolean => {
    const rows = sourceRows();
    const result = writeCells(rows, columns, edits);
    if (result === null) return false;
    if (onDataChange === undefined) return true;
    if (result.transaction.changes.length > 0) history.commit(result.transaction);
    if (keepSelection) filledData.add(result.nextData);
    proposeData(rows, result.nextData);
    return true;
  };

  const firstRowId = focusOrders.rowIds[0];
  const firstColumnId = focusOrders.columnIds[0];
  const firstCell: CellAddress | null =
    firstRowId !== undefined && firstColumnId !== undefined
      ? { rowId: firstRowId, columnId: firstColumnId }
      : null;
  const visibleActiveCell =
    activeCell !== null && focusIsVisible(activeCell, focusOrders) ? activeCell : null;
  /** The one cell Tab reaches: the active cell, or the first cell without one. */
  const tabStop = visibleActiveCell ?? firstCell;

  // Rows that must stay mounted outside the visible window, because they hold
  // the tab stop, DOM focus, or an open editor.
  const pinnedRows = [tabStop?.rowId, editingCell?.rowId, dismissedCell?.rowId]
    .map((rowId) => (rowId == null ? -1 : focusOrders.rowIds.indexOf(rowId)))
    .filter((index) => index !== -1);
  const pinnedKey = [...new Set(pinnedRows)].sort((a, b) => a - b).join(",");
  const rangeExtractor = useCallback(
    (range: Range) => {
      const pinned = pinnedKey === "" ? [] : pinnedKey.split(",").map(Number);
      return [...new Set([...defaultRangeExtractor(range), ...pinned])].sort((a, b) => a - b);
    },
    [pinnedKey],
  );
  // Measured heights belong to rows, not positions, so they survive a sort.
  const getItemKey = useCallback(
    (index: number) => displayedRows[index]?.id ?? index,
    [displayedRows],
  );
  const rowVirtualizer = useVirtualizer<HTMLDivElement, HTMLTableRowElement>({
    count: displayedRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan,
    rangeExtractor,
    getItemKey,
    // Environments without layout report 0; keep the estimate there.
    measureElement: (element, entry, instance) =>
      measureElement(element, entry, instance) || rowHeight,
    // SSR / pre-measure fallback so the first render (server and hydration)
    // shows the same visible window instead of an empty body.
    initialRect: { width: 0, height: DEFAULT_HEIGHT },
  });
  const virtualItems = rowVirtualizer.getVirtualItems();

  const totalSize = rowVirtualizer.getTotalSize();
  const lastEnd = virtualItems.length > 0 ? (virtualItems[virtualItems.length - 1]?.end ?? 0) : 0;
  const bottomOffset = Math.max(0, totalSize - lastEnd);

  const cellElement = (address: CellAddress): HTMLTableCellElement | null => {
    const rowIndex = focusOrders.rowIds.indexOf(address.rowId);
    const columnIndex = focusOrders.columnIds.indexOf(address.columnId);
    if (rowIndex === -1 || columnIndex === -1) return null;
    const rows = Array.from(bodyRef.current?.rows ?? []);
    const row = rows.find((entry) => entry.dataset.index === String(rowIndex));
    return row?.cells[columnIndex] ?? null;
  };

  const focusCell = (cell: HTMLTableCellElement) => {
    if (focusWithin(cell)) return;
    focusingCell.current = true;
    cell.focus({ preventScroll: true });
    focusingCell.current = false;
  };

  const revealCell = (cell: HTMLTableCellElement) => {
    if (scrollRef.current) scrollCellIntoView(scrollRef.current, headerRef.current, cell);
  };

  // Keep DOM focus and scroll position on the active cell. Focus moves only
  // when the user acted in the grid or a cell already had focus, so a consumer
  // changing `activeCell` never steals focus from elsewhere on the page.
  const activeKey = visibleActiveCell
    ? JSON.stringify([visibleActiveCell.rowId, visibleActiveCell.columnId])
    : null;
  useLayoutEffect(() => {
    const requested = sameCell(pendingFocus.current, visibleActiveCell);
    const keepScroll = sameCell(skipScrollFor.current, visibleActiveCell);
    pendingFocus.current = null;
    skipScrollFor.current = null;
    if (visibleActiveCell === null) return;
    const cell = cellElement(visibleActiveCell);
    if (cell === null) return;
    if (!keepScroll) revealCell(cell);
    const focused = cell.ownerDocument.activeElement;
    const focusOnCell =
      focused instanceof HTMLTableCellElement && bodyRef.current?.contains(focused) === true;
    if (requested || focusOnCell) focusCell(cell);
    // Runs only when the active cell changes; everything else is read as of that render.
  }, [activeKey]);

  // Opening an editor puts focus inside it; closing one gives focus back to
  // its cell, unless the user had already moved focus somewhere else.
  const editingKey = editingCell ? JSON.stringify([editingCell.rowId, editingCell.columnId]) : null;
  useLayoutEffect(() => {
    if (editingCell !== null) {
      const cell = cellElement(editingCell);
      if (cell === null) return;
      revealCell(cell);
      if (editorHasFocus.current) return;
      const target = Array.from(cell.querySelectorAll<HTMLElement>("*")).find(isFocusTarget);
      target?.focus({ preventScroll: true });
      return;
    }
    const address = returnFocusTo.current;
    returnFocusTo.current = null;
    if (address === null) return;
    // The edit itself can filter the row out; stay in the grid then.
    const cell = cellElement(address) ?? (tabStop ? cellElement(tabStop) : null);
    if (cell === null) return;
    revealCell(cell);
    focusCell(cell);
  }, [editingKey]);

  useLayoutEffect(() => {
    const range = cellSelection.at(-1);
    if (!revealSelectionEdge.current || range === undefined) return;
    revealSelectionEdge.current = false;
    const cell = cellElement({ rowId: range.focusRowId, columnId: range.focusColumnId });
    if (cell !== null) {
      revealCell(cell);
      return;
    }
    // The user scrolled away from the edge. Centering keeps it clear of the sticky header.
    const index = focusOrders.rowIds.indexOf(range.focusRowId);
    if (index !== -1) rowVirtualizer.scrollToIndex(index, { align: "center" });
  }, [cellSelection]);

  const selectOnly = (address: CellAddress) => {
    const current = cellSelection[0];
    if (
      cellSelection.length === 1 &&
      current !== undefined &&
      current.operation !== "exclude" &&
      current.anchorRowId === address.rowId &&
      current.focusRowId === address.rowId &&
      current.anchorColumnId === address.columnId &&
      current.focusColumnId === address.columnId
    ) {
      return;
    }
    setCellSelection([
      {
        anchorRowId: address.rowId,
        anchorColumnId: address.columnId,
        focusRowId: address.rowId,
        focusColumnId: address.columnId,
      },
    ]);
  };

  /** Keyboard movement: the active cell, the selection and DOM focus move together. */
  const navigate = (direction: FocusDirection) => {
    const next =
      visibleActiveCell === null ? firstCell : moveFocus(visibleActiveCell, direction, focusOrders);
    if (next === null) return;
    setDismissedCell(null);
    skipScrollFor.current = null;
    selectOnly(next);
    if (sameCell(next, visibleActiveCell)) {
      const cell = cellElement(next);
      if (cell === null) return;
      revealCell(cell);
      focusCell(cell);
      return;
    }
    pendingFocus.current = next;
    activate(next);
  };

  /** Pointer activation, on press (so a drag activates its first cell) or on a bare click. */
  const activateFromPointer = (
    event: MouseEvent<HTMLTableCellElement>,
    address: CellAddress,
  ): void => {
    const cell = event.currentTarget;
    // React also delivers events from portals rendered inside the cell.
    if (!(event.target instanceof Element) || !cell.contains(event.target)) return;
    if (!isInteractiveTarget(event.target, cell)) focusCell(cell);
    if (sameCell(address, activeCell)) return;
    setDismissedCell(null);
    skipScrollFor.current = address;
    activate(address);
  };

  /**
   * Focus arriving by Tab or assistive technology makes the cell active, also
   * when it lands on a control inside the cell (which keeps the focus).
   */
  const activateFromFocus = (
    event: FocusEvent<HTMLTableCellElement>,
    address: CellAddress,
  ): void => {
    // Containment leaves out portals rendered inside the cell.
    if (focusingCell.current || !event.currentTarget.contains(event.target)) return;
    // Returning to the window refocuses a dismissed cell; that is not a new visit.
    if (sameCell(address, activeCell) || sameCell(address, dismissedCell)) return;
    setDismissedCell(null);
    // Without an active cell, keep a selection the consumer provided; otherwise
    // copy, cut and paste must act on the cell that now has focus.
    if (visibleActiveCell !== null || cellSelection.length === 0) selectOnly(address);
    activate(address);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    // When the whole window loses focus the element stays `activeElement`.
    if (event.target.ownerDocument.activeElement === event.target) return;
    setDismissedCell(null);
    const next = event.relatedTarget;
    if (next instanceof Node && bodyRef.current?.contains(next) === true) return;
    // The user left the cells: a move the consumer accepts later must not pull focus back.
    pendingFocus.current = null;
    skipScrollFor.current = null;
  };

  const isTextInput = (target: EventTarget | null): boolean => {
    if (!target || !(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    return target.isContentEditable === true;
  };

  const readClipboardText = async (): Promise<string | null> => {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    if (clipboard !== undefined && typeof clipboard.readText === "function") {
      try {
        return await clipboard.readText();
      } catch {
        return null;
      }
    }
    return null;
  };

  /** Top-left cell of the most recent selected range: where a paste starts. */
  const selectionOrigin = (): CellAddress | null => {
    const { rowIds, columnIds: visibleColumnIds } = focusOrders;
    for (const range of [...cellSelection].reverse()) {
      if (range.operation === "exclude") continue;
      const row = Math.min(rowIds.indexOf(range.anchorRowId), rowIds.indexOf(range.focusRowId));
      const column = Math.min(
        visibleColumnIds.indexOf(range.anchorColumnId),
        visibleColumnIds.indexOf(range.focusColumnId),
      );
      // -1 from either corner means the range is not fully visible; a later
      // Ctrl+click can also have deselected it.
      const rowId = rowIds[row];
      const columnId = visibleColumnIds[column];
      const cells = displayedRows[row]?.getAllCells();
      const selected = cells?.find((cell) => cell.column.id === columnId)?.getIsSelected();
      if (rowId !== undefined && columnId !== undefined && selected) return { rowId, columnId };
    }
    return null;
  };

  /** A cut or paste resets the selection; the next paste must start at the same cell. */
  const finishClipboardEdit = (origin: CellAddress | null) => {
    table.resetCellSelection(true);
    if (origin === null || sameCell(origin, activeCell)) return;
    // The focused cell can unmount as soon as it is no longer the tab stop, so
    // whether focus should follow has to be decided now.
    if (bodyRef.current !== null && focusWithin(bodyRef.current)) pendingFocus.current = origin;
    activate(origin);
  };

  /** Undo or redo one step, then go to the top-left visible cell it changed. */
  const stepHistory = (direction: HistoryDirection) => {
    const rows = sourceRows();
    const step = replayHistory(history, direction, toCoreRows(rows), toCoreColumns(columns));
    if (step.status === "empty") return;
    if (step.status === "conflict") {
      reportError(`${direction === "undo" ? "Undo" : "Redo"} unavailable: the data has changed`);
      return;
    }
    proposeData(
      rows,
      step.rows.map((row) => row.data),
    );
    const changedRows = new Set(step.transaction.changes.map(({ address }) => address.rowId));
    const changedColumns = new Set(step.transaction.changes.map(({ address }) => address.columnId));
    const rowId = focusOrders.rowIds.find((id) => changedRows.has(id));
    const columnId = focusOrders.columnIds.find((id) => changedColumns.has(id));
    const origin = rowId !== undefined && columnId !== undefined ? { rowId, columnId } : null;
    setDismissedCell(null);
    finishClipboardEdit(origin);
    if (sameCell(origin, visibleActiveCell)) {
      const cell = origin === null ? null : cellElement(origin);
      if (cell !== null) revealCell(cell);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if ((event.nativeEvent as KeyboardEvent).isComposing) return;
    // Handled by a control in a cell, or sent from a portal such as its menu.
    if (event.defaultPrevented) return;
    if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
    if (isTextInput(event.target)) return;
    if (event.target instanceof Element && event.target.closest("[data-gridly-editor]") !== null) {
      return;
    }
    // Caps Lock reports "C"; Ctrl+Shift+C/V stay with the browser.
    const shortcut =
      (event.ctrlKey || event.metaKey) && !event.shiftKey ? event.key.toLowerCase() : undefined;
    const historyStep = historyShortcut(event);
    if (historyStep !== undefined && onDataChange !== undefined) {
      event.preventDefault();
      stepHistory(historyStep);
      return;
    }
    if (shortcut === "c" || shortcut === "x") {
      event.preventDefault();
      if (table.getSelectedCellCount() === 0) return;
      if (shortcut === "c") {
        copySelection(table as unknown as ClipboardTable)
          .then((ok) => {
            if (!ok) reportError("Clipboard copy failed");
          })
          .catch(() => reportError("Clipboard copy failed"));
        return;
      }
      const origin = selectionOrigin();
      cutSelection(table as unknown as ClipboardTable<TData>, columns, writeEdits)
        .then((result) => {
          if (!result.ok) {
            reportError(result.error ?? "Clipboard cut failed");
            return;
          }
          finishClipboardEdit(origin);
        })
        .catch(() => reportError("Clipboard cut failed"));
      return;
    }
    if (shortcut === "v") {
      event.preventDefault();
      readClipboardText()
        .then((text) => {
          if (text === null || text === undefined) {
            reportError("Clipboard paste failed");
            return;
          }
          const anchor = selectionOrigin() ?? activeCell ?? firstCell;
          if (anchor === null) return;
          const result = pasteTsv({
            tsv: text,
            anchor,
            orders: focusOrders,
            columns,
            displayedRows: displayedRows.map((row) => ({
              id: row.id,
              original: row.original as TData,
            })),
            write: writeEdits,
          });
          if (!result.ok) {
            reportError(result.error ?? "Clipboard paste failed");
            return;
          }
          finishClipboardEdit(anchor);
        })
        .catch(() => reportError("Clipboard paste failed"));
      return;
    }
    const direction =
      event.key === "ArrowUp"
        ? "up"
        : event.key === "ArrowDown"
          ? "down"
          : event.key === "ArrowLeft"
            ? "left"
            : event.key === "ArrowRight"
              ? "right"
              : undefined;
    if (event.shiftKey) {
      if (direction === undefined) return;
      event.preventDefault();
      revealSelectionEdge.current = true;
      const focus =
        visibleActiveCell !== null && cellSelection.length === 0
          ? moveFocus(visibleActiveCell, direction, focusOrders)
          : null;
      if (visibleActiveCell !== null && focus !== null) {
        // Nothing selected yet (for example after an edit): start at the active cell.
        setCellSelection([
          {
            anchorRowId: visibleActiveCell.rowId,
            anchorColumnId: visibleActiveCell.columnId,
            focusRowId: focus.rowId,
            focusColumnId: focus.columnId,
          },
        ]);
        return;
      }
      table.extendCellSelection(direction);
      return;
    }
    if (direction !== undefined) {
      event.preventDefault();
      navigate(direction);
      return;
    }
    if (event.key === "Enter") {
      // Enter belongs to a focused button or link: sort control, cell renderer.
      if (event.target instanceof Element && isInteractiveTarget(event.target)) return;
      event.preventDefault();
      navigate("down");
      return;
    }
    if (event.key === "F2") {
      if (visibleActiveCell === null) return;
      event.preventDefault();
      openEditor(visibleActiveCell);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setDismissedCell(visibleActiveCell);
      clear();
      table.resetCellSelection(true);
      return;
    }
  };

  const openEditor = (address: { rowId: string; columnId: string }) => {
    const column = columns.find((entry) => entry.id === address.columnId);
    if (!column?.editable) return;
    editorHasFocus.current = false;
    setEditorError(null);
    setEditingCell(address);
  };

  const closeEditor = () => {
    // A select editor can commit and then cancel as its menu closes; the second
    // call must not undo the focus return of the first.
    if (editorHasFocus.current) returnFocusTo.current = editingCell;
    editorHasFocus.current = false;
    setEditorError(null);
    setEditingCell(null);
  };

  const commitEditor = (address: { rowId: string; columnId: string }, value: unknown) => {
    closeEditor();
    writeEdits([{ ...address, value }]);
  };

  const validateEditorValue = (
    column: GridColumnMeta,
    initialValue: unknown,
    value: unknown,
  ): string | null => {
    const kind = cellKind(column, initialValue);
    const validate = column.validate ?? defaultColumnValidate(kind, column.schema);
    return validate(value);
  };

  const commitCustomEditor = (address: { rowId: string; columnId: string }, value: unknown) => {
    const column = columns.find((entry) => entry.id === address.columnId);
    if (!column) return;
    const row = displayedRows.find((entry) => entry.id === address.rowId);
    if (!row) return;
    const field = column.accessorKey ?? column.id;
    const initialValue = (row.original as Record<string, unknown>)[field];
    const message = validateEditorValue(column, initialValue, value);
    if (message !== null) {
      setEditorError(message);
      return;
    }
    commitEditor(address, value);
  };

  // React focus events also cover portals opened by the editor (for example a
  // select popup), which DOM containment would miss.
  const editorFocusHandlers = {
    onFocusCapture: () => {
      editorHasFocus.current = true;
    },
    onBlurCapture: (event: FocusEvent<HTMLTableCellElement>) => {
      // When the whole window loses focus the element stays `activeElement`.
      editorHasFocus.current = event.target.ownerDocument.activeElement === event.target;
    },
  };

  const dragElements = () =>
    scrollRef.current !== null && bodyRef.current !== null
      ? { container: scrollRef.current, header: headerRef.current, body: bodyRef.current }
      : null;
  const fillDrag = useFillDrag(dragElements, [data, sorting, columnFilters]);
  const startSelectionScroll = useSelectionScroll(dragElements, [data, sorting, columnFilters]);

  /** Moves the free corner of the range being dragged; its anchor may be unmounted by now. */
  const extendSelectionTo = ({ rowIndex, columnIndex }: CellPosition) => {
    const focusRowId = focusOrders.rowIds[rowIndex];
    const focusColumnId = focusOrders.columnIds[columnIndex];
    const range = latestSelection.current.at(-1);
    if (focusRowId === undefined || focusColumnId === undefined || range === undefined) return;
    if (range.focusRowId === focusRowId && range.focusColumnId === focusColumnId) return;
    setCellSelection((ranges) => [...ranges.slice(0, -1), { ...range, focusRowId, focusColumnId }]);
  };

  /** The range the fill handle belongs to; null when there is nothing to fill from. */
  const fillSource = ((): RangeBounds | null => {
    const range = cellSelection[0];
    if (onDataChange === undefined || editingCell !== null) return null;
    if (range === undefined || cellSelection.length > 1 || range.operation === "exclude") {
      return null;
    }
    const bounds = rangeBounds(
      { rowId: range.anchorRowId, columnId: range.anchorColumnId },
      { rowId: range.focusRowId, columnId: range.focusColumnId },
      focusOrders.rowIds,
      focusOrders.columnIds,
    );
    if (bounds === undefined) return null;
    const editable = columnIds
      .slice(bounds.minColumnIndex, bounds.maxColumnIndex + 1)
      .some((id) => columns.find((column) => column.id === id)?.editable === true);
    return editable ? bounds : null;
  })();

  const fillRange = (source: RangeBounds, target: RangeBounds) => {
    const filledColumns = columnIds.slice(target.minColumnIndex, target.maxColumnIndex + 1);
    // New values in a sorted or filtered column can move rows, and the range
    // between the old corners would then cover other cells.
    const rowsMayMove = [...sorting, ...columnFilters].some(({ id }) => filledColumns.includes(id));
    const result = fillCells({
      source,
      target,
      columnIds,
      columns,
      displayedRows: displayedRows.map((row) => ({ id: row.id, original: row.original as TData })),
      write: (edits) => writeEdits(edits, !rowsMayMove),
    });
    if (!result.ok) {
      reportError(result.error ?? "Fill failed");
      return;
    }
    if (rowsMayMove) {
      table.resetCellSelection(true);
      return;
    }
    const firstRow = focusOrders.rowIds[Math.min(source.minRowIndex, target.minRowIndex)];
    const lastRow = focusOrders.rowIds[Math.max(source.maxRowIndex, target.maxRowIndex)];
    const firstColumn = columnIds[Math.min(source.minColumnIndex, target.minColumnIndex)];
    const lastColumn = columnIds[Math.max(source.maxColumnIndex, target.maxColumnIndex)];
    if (!firstRow || !lastRow || !firstColumn || !lastColumn) return;
    setCellSelection([
      {
        anchorRowId: firstRow,
        anchorColumnId: firstColumn,
        focusRowId: lastRow,
        focusColumnId: lastColumn,
      },
    ]);
  };

  const headerRowCount = table.getHeaderGroups().length;
  const showEmptyRow = data.length > 0 && displayedRows.length === 0;

  const rootClasses = ["gridly-grid", className].filter(Boolean).join(" ");

  return (
    <div
      ref={scrollRef}
      className={rootClasses}
      style={{ height: `${DEFAULT_HEIGHT}px`, overflow: "auto" }}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <table
        className="gridly-table"
        role="grid"
        aria-multiselectable="true"
        aria-rowcount={headerRowCount + (showEmptyRow ? 1 : displayedRows.length)}
      >
        <thead ref={headerRef} className="gridly-header">
          {table.getHeaderGroups().map((group, groupIndex) => (
            <tr
              key={group.id}
              role="row"
              aria-rowindex={groupIndex + 1}
              className="gridly-header-row"
            >
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  role="columnheader"
                  className="gridly-header-cell"
                  aria-sort={
                    header.column.getIsSorted() === "asc"
                      ? "ascending"
                      : header.column.getIsSorted() === "desc"
                        ? "descending"
                        : undefined
                  }
                >
                  <button
                    type="button"
                    className="gridly-header-sort"
                    onClick={() => header.column.toggleSorting()}
                  >
                    {header.isPlaceholder ? null : (header.column.columnDef.header as ReactNode)}
                    <span
                      className="gridly-sort-indicator"
                      data-sort={header.column.getIsSorted() || "none"}
                      aria-hidden="true"
                    >
                      {header.column.getIsSorted() === "asc"
                        ? "▲"
                        : header.column.getIsSorted() === "desc"
                          ? "▼"
                          : "↕"}
                    </span>
                  </button>
                  {columnFilterInput(header.column.id) ? (
                    <input
                      className="gridly-filter-input"
                      placeholder="Filter"
                      aria-label={`Filter ${String(header.column.columnDef.header ?? header.column.id)}`}
                      value={(header.column.getFilterValue() as string) ?? ""}
                      onChange={(event) => header.column.setFilterValue(event.target.value)}
                    />
                  ) : null}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody ref={bodyRef}>
          {showEmptyRow ? (
            <tr role="row" aria-rowindex={headerRowCount + 1} className="gridly-empty-row">
              <td role="gridcell" className="gridly-empty-cell" colSpan={columnIds.length}>
                {EMPTY_MESSAGE}
              </td>
            </tr>
          ) : null}
          {virtualItems.map((virtualItem, position) => {
            const row = displayedRows[virtualItem.index];
            if (!row) return null;
            // A pinned row can sit apart from the visible window, so there may
            // be a gap (and a spacer) before any row, not just the first.
            const gap = virtualItem.start - (virtualItems[position - 1]?.end ?? 0);
            const rowElement = (
              <tr
                key={row.id}
                ref={rowVirtualizer.measureElement}
                data-index={virtualItem.index}
                role="row"
                aria-rowindex={headerRowCount + virtualItem.index + 1}
                className="gridly-row"
              >
                {row.getAllCells().map((cell, columnIndex) => {
                  const column = columns.find((entry) => entry.id === cell.column.id);
                  const rowData = row.original as TData;
                  const isActive =
                    activeCell !== null &&
                    activeCell.rowId === row.id &&
                    activeCell.columnId === cell.column.id;
                  const isSelected = cell.getIsSelected();
                  const isEditing =
                    editingCell !== null &&
                    editingCell.rowId === row.id &&
                    editingCell.columnId === cell.column.id;
                  if (isEditing) {
                    const initial = cell.getValue();
                    if (column?.renderEditor) {
                      return (
                        <td
                          key={cell.id}
                          role="gridcell"
                          className="gridly-cell gridly-cell-editing"
                          data-gridly-editor=""
                          {...editorFocusHandlers}
                        >
                          <div
                            className="gridly-editor-form"
                            data-gridly-editor=""
                            onKeyDown={(event) => event.stopPropagation()}
                          >
                            {column.renderEditor({
                              value: initial,
                              row: rowData,
                              rowId: row.id,
                              columnId: cell.column.id,
                              column,
                              error: editorError,
                              commit: (value) =>
                                commitCustomEditor(
                                  { rowId: row.id, columnId: cell.column.id },
                                  value,
                                ),
                              cancel: closeEditor,
                            })}
                            {editorError !== null ? (
                              <span role="alert" aria-live="polite" className="gridly-editor-error">
                                {editorError}
                              </span>
                            ) : null}
                          </div>
                        </td>
                      );
                    }
                    const kind = cellKind(column, initial);
                    const columnValidate =
                      column?.validate ?? defaultColumnValidate(kind, column?.schema);
                    return (
                      <td
                        key={cell.id}
                        role="gridcell"
                        className="gridly-cell gridly-cell-editing"
                        {...editorFocusHandlers}
                      >
                        <EditorCell
                          initial={initial}
                          kind={kind}
                          validate={columnValidate}
                          onCommit={(value) =>
                            commitEditor({ rowId: row.id, columnId: cell.column.id }, value)
                          }
                          onCancel={closeEditor}
                        />
                      </td>
                    );
                  }
                  const classes = [
                    "gridly-cell",
                    isActive ? "gridly-cell-active" : undefined,
                    isSelected ? "gridly-cell-selected" : undefined,
                    inBounds(fillDrag.target, virtualItem.index, columnIndex)
                      ? "gridly-cell-fill-target"
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(" ");
                  const content = column?.cell
                    ? column.cell({
                        value: cell.getValue(),
                        row: rowData,
                        rowId: row.id,
                        columnId: cell.column.id,
                        column,
                        isActive,
                        isSelected,
                      })
                    : (cell.getValue() as ReactNode);
                  const address = { rowId: row.id, columnId: cell.column.id };
                  const hasFillHandle =
                    fillSource !== null &&
                    fillSource.maxRowIndex === virtualItem.index &&
                    fillSource.maxColumnIndex === columnIndex;
                  const startSelection = cell.getSelectionStartHandler();
                  return (
                    <td
                      key={cell.id}
                      role="gridcell"
                      className={classes}
                      style={hasFillHandle ? FILL_CORNER_STYLE : CELL_STYLE}
                      tabIndex={sameCell(tabStop, address) ? 0 : -1}
                      aria-current={isActive ? "true" : undefined}
                      aria-selected={isSelected}
                      onFocus={(event) => activateFromFocus(event, address)}
                      onMouseDown={(event) => {
                        revealSelectionEdge.current = false;
                        startSelection(event);
                        startSelectionScroll(event, extendSelectionTo);
                        activateFromPointer(event, address);
                      }}
                      onMouseEnter={cell.getSelectionExtendHandler()}
                      onClick={(event) => activateFromPointer(event, address)}
                      onDoubleClick={() => openEditor(address)}
                    >
                      {content}
                      {hasFillHandle ? (
                        <span
                          className="gridly-fill-handle"
                          style={FILL_HANDLE_STYLE}
                          aria-hidden="true"
                          onPointerDown={(event) =>
                            fillDrag.start(event, fillSource, (target) =>
                              fillRange(fillSource, target),
                            )
                          }
                          // Keeps DOM focus where it is, and the press from selecting this cell.
                          onMouseDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                          }}
                          onClick={stopEvent}
                          onDoubleClick={stopEvent}
                        />
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            );
            return (
              <Fragment key={row.id}>
                {position === 0 || gap > 0 ? (
                  <tr className="gridly-spacer" style={{ height: `${gap}px` }} aria-hidden="true" />
                ) : null}
                {rowElement}
              </Fragment>
            );
          })}
          {virtualItems.length > 0 ? (
            <tr
              key="gridly-spacer-bottom"
              className="gridly-spacer"
              style={{ height: `${bottomOffset}px` }}
              aria-hidden="true"
            />
          ) : null}
        </tbody>
      </table>
      {clipboardError !== null ? (
        <span role="alert" aria-live="polite" className="gridly-clipboard-error">
          {clipboardError}
        </span>
      ) : null}
    </div>
  );
}
