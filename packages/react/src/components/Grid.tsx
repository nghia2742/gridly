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
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ReactNode } from "react";
import { useState, useRef } from "react";
import { resolveRowId, type CellAddress } from "@gridly/core";
import type {
  GridCellSelectionState,
  GridColumnDef,
  GridColumnFiltersState,
  GridColumnMeta,
  GridSortingState,
} from "./types.js";
import { EditorCell } from "./EditorCell.js";
import { defaultColumnValidate } from "./columnValidate.js";
import { copySelection, cutSelection, type ClipboardTable } from "../clipboard/clipboard.js";
import { pasteTsv } from "../clipboard/paste.js";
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
  const tableColumns = columns.map(
    (column) =>
      ({
        accessorKey: column.accessorKey ?? column.id,
        id: column.id,
        header: column.header,
      }) as ColumnDef<typeof features, RowData, unknown>,
  );
  const table = useTable({
    features,
    columns: tableColumns as ColumnDef<typeof features, RowData, unknown>[],
    data,
    state: { sorting, columnFilters, cellSelection },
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
  const { activeCell, activate, move, clear } = useActiveCell(focusOrders, {
    activeCell: activeCellProp,
    defaultActiveCell,
    onActiveCellChange,
  });
  const columnFilterInput = (columnId: string): boolean =>
    (columns.find((entry) => entry.id === columnId)?.filterable ?? false) === true;
  const [editingCell, setEditingCell] = useState<{ rowId: string; columnId: string } | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [clipboardError, setClipboardError] = useState<string | null>(null);
  const reportClipboardError = (message: string) => {
    setClipboardError(message);
    setTimeout(() => setClipboardError(null), 3000);
  };
  const rowVirtualizer = useVirtualizer({
    count: displayedRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan,
    // SSR / pre-measure fallback so the first render (server and hydration)
    // shows the same visible window instead of an empty body.
    initialRect: { width: 0, height: DEFAULT_HEIGHT },
  });
  const virtualItems = rowVirtualizer.getVirtualItems();

  const totalSize = rowVirtualizer.getTotalSize();
  const startOffset = virtualItems.length > 0 ? (virtualItems[0]?.start ?? 0) : 0;
  const lastEnd = virtualItems.length > 0 ? (virtualItems[virtualItems.length - 1]?.end ?? 0) : 0;
  const bottomOffset = Math.max(0, totalSize - lastEnd);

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

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if ((event.nativeEvent as KeyboardEvent).isComposing) return;
    if (isTextInput(event.target)) return;
    if (event.target instanceof Element && event.target.closest("[data-gridly-editor]") !== null) {
      return;
    }
    const modifier = event.ctrlKey || event.metaKey;
    if (modifier && (event.key === "c" || event.key === "x")) {
      event.preventDefault();
      if (table.getSelectedCellCount() === 0) return;
      if (event.key === "c") {
        copySelection(table as unknown as ClipboardTable)
          .then((ok) => {
            if (!ok) reportClipboardError("Clipboard copy failed");
          })
          .catch(() => reportClipboardError("Clipboard copy failed"));
        return;
      }
      cutSelection(table as unknown as ClipboardTable<TData>, data, columns, onDataChange)
        .then((ok) => {
          if (!ok) {
            reportClipboardError("Clipboard cut failed");
            return;
          }
          table.resetCellSelection(true);
        })
        .catch(() => reportClipboardError("Clipboard cut failed"));
      return;
    }
    if (modifier && event.key === "v") {
      event.preventDefault();
      readClipboardText()
        .then((text) => {
          if (text === null || text === undefined) {
            reportClipboardError("Clipboard paste failed");
            return;
          }
          const anchor =
            activeCell !== null
              ? { rowId: activeCell.rowId, columnId: activeCell.columnId }
              : {
                  rowId: focusOrders.rowIds[0] ?? "",
                  columnId: focusOrders.columnIds[0] ?? "",
                };
          const result = pasteTsv({
            tsv: text,
            anchor,
            orders: focusOrders,
            columns,
            data,
            displayedRows: displayedRows.map((row) => ({
              id: row.id,
              original: row.original as TData,
            })),
            onDataChange,
          });
          if (!result.ok) {
            reportClipboardError(result.error ?? "Clipboard paste failed");
            return;
          }
          table.resetCellSelection(true);
        })
        .catch(() => reportClipboardError("Clipboard paste failed"));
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
      table.extendCellSelection(direction);
      return;
    }
    if (direction !== undefined) {
      event.preventDefault();
      if (activeCell === null) {
        const firstRow = focusOrders.rowIds[0];
        const firstColumn = focusOrders.columnIds[0];
        if (firstRow !== undefined && firstColumn !== undefined) {
          activate({ rowId: firstRow, columnId: firstColumn });
        }
        return;
      }
      move(direction);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeCell === null) {
        const firstRow = focusOrders.rowIds[0];
        const firstColumn = focusOrders.columnIds[0];
        if (firstRow !== undefined && firstColumn !== undefined) {
          activate({ rowId: firstRow, columnId: firstColumn });
        }
        return;
      }
      move("down");
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      clear();
      table.resetCellSelection(true);
      return;
    }
  };

  const openEditor = (address: { rowId: string; columnId: string }) => {
    const column = columns.find((entry) => entry.id === address.columnId);
    if (!column?.editable) return;
    setEditorError(null);
    setEditingCell(address);
  };

  const closeEditor = () => {
    setEditorError(null);
    setEditingCell(null);
  };

  const commitEditor = (address: { rowId: string; columnId: string }, value: unknown) => {
    const column = columns.find((entry) => entry.id === address.columnId);
    const field = column?.accessorKey ?? address.columnId;
    const originalRow = displayedRows.find((row) => row.id === address.rowId)?.original as
      TData | undefined;
    closeEditor();
    if (!originalRow) return;
    const nextData = data.map((row) =>
      row === originalRow ? ({ ...(row as object), [field]: value } as TData) : row,
    );
    onDataChange?.(nextData);
  };

  const validateEditorValue = (
    column: GridColumnMeta,
    initialValue: unknown,
    value: unknown,
  ): string | null => {
    const kind = column.editor ?? (typeof initialValue === "number" ? "number" : "text");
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

  const rootClasses = ["gridly-grid", className].filter(Boolean).join(" ");

  return (
    <div
      ref={scrollRef}
      className={rootClasses}
      style={{ height: `${DEFAULT_HEIGHT}px`, overflow: "auto" }}
      onKeyDown={handleKeyDown}
    >
      <table className="gridly-table">
        <thead className="gridly-header">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} className="gridly-header-row">
              {group.headers.map((header) => (
                <th key={header.id} scope="col" className="gridly-header-cell">
                  <div
                    className="gridly-header-sort"
                    role="button"
                    tabIndex={0}
                    aria-sort={
                      header.column.getIsSorted() === "asc"
                        ? "ascending"
                        : header.column.getIsSorted() === "desc"
                          ? "descending"
                          : undefined
                    }
                    onClick={() => header.column.toggleSorting()}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        header.column.toggleSorting();
                      }
                    }}
                  >
                    {header.isPlaceholder ? null : (header.column.columnDef.header as ReactNode)}
                  </div>
                  {columnFilterInput(header.column.id) ? (
                    <input
                      className="gridly-filter-input"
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
        <tbody>
          {virtualItems.length > 0 ? (
            <tr
              key="gridly-spacer-top"
              className="gridly-spacer"
              style={{ height: `${startOffset}px` }}
              aria-hidden="true"
            />
          ) : null}
          {virtualItems.map((virtualItem) => {
            const row = displayedRows[virtualItem.index];
            if (!row) return null;
            return (
              <tr key={row.id} className="gridly-row">
                {row.getAllCells().map((cell) => {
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
                          className="gridly-cell gridly-cell-editing"
                          data-gridly-editor=""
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
                    const kind =
                      column?.editor ?? (typeof initial === "number" ? "number" : "text");
                    const columnValidate =
                      column?.validate ?? defaultColumnValidate(kind, column?.schema);
                    return (
                      <td key={cell.id} className="gridly-cell gridly-cell-editing">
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
                  return (
                    <td
                      key={cell.id}
                      className={classes}
                      tabIndex={isActive ? 0 : undefined}
                      aria-current={isActive ? "true" : undefined}
                      onMouseDown={cell.getSelectionStartHandler()}
                      onMouseEnter={cell.getSelectionExtendHandler()}
                      onClick={() => activate({ rowId: row.id, columnId: cell.column.id })}
                      onDoubleClick={() => openEditor({ rowId: row.id, columnId: cell.column.id })}
                    >
                      {content}
                    </td>
                  );
                })}
              </tr>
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
