"use client";

import {
  cellSelectionFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  filterFns,
  rowPaginationFeature,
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
import { flushSync } from "react-dom";
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  isValidRowId,
  rangeBounds,
  replayData,
  resolveRowId,
  TransactionHistory,
  type BatchCellEdit,
  type CellAddress,
  type CellPosition,
  type HistoryDirection,
  type RangeBounds,
} from "@niano/gridly-core";
import type {
  GridCellSelectionState,
  GridColumnDef,
  GridColumnFiltersState,
  GridColumnOrderState,
  GridColumnPinningState,
  GridColumnSizingState,
  GridColumnVisibilityState,
  GridPaginationContext,
  GridPaginationState,
  GridRowSelectionContext,
  GridRowSelectionState,
  GridSortingState,
} from "./types.js";
import { cellTypeOf, columnSort } from "../cellTypes/index.js";
import { builtInContent } from "./CellContent.js";
import { EmptyStateRow, SkeletonRows } from "./PlaceholderRows.js";
import { CellEditor } from "./CellEditor.js";
import { CellError, EDITOR_STYLE, EditorError, MessageInset } from "./EditorError.js";
import { isCellEditable, isEditableColumn } from "../columns/editable.js";
import { LabelsContext, mergeLabels, type GridLabelOverrides } from "../labels.js";
import { isImeKey, isTextKey } from "../editing/ime.js";
import { prepareCellValue, type EditPolicy } from "../editing/cellValue.js";
import { HISTORY_LIMIT, readFormBinding, type GridFormBinding } from "../form/binding.js";
import { DISCARD_STEP } from "../form/discardStep.js";
import type { GridHistoryOutcome } from "../form/useGridForm.js";
import { exportCsv } from "../csv/csv.js";
import { Icon } from "../columns/icons.js";
import { resolveItems } from "../toolbar/items.js";
import { Toolbar } from "../toolbar/Toolbar.js";
import type {
  GridRowMenuContext,
  GridToolbarAction,
  GridToolbarButton,
  GridToolbarItem,
} from "../toolbar/types.js";
import {
  blockOfCells,
  canClear,
  clearEdits,
  copySelection,
  cutSelection,
  type ClipboardTable,
} from "../clipboard/clipboard.js";
import { pasteTsv } from "../clipboard/paste.js";
import { ColumnMenu } from "../columns/ColumnMenu.js";
import { columnName, HeaderCell } from "../columns/HeaderCell.js";
import {
  COLUMN_VIRTUALIZATION_THRESHOLD,
  DEFAULT_COLUMN_OVERSCAN,
  columnSlots,
  scrollLeftForColumn,
} from "../columns/columnWindow.js";
import { useColumnWindow } from "../columns/useColumnWindow.js";
import {
  clampWidth,
  columnLayout,
  fullColumnOrder,
  moveColumn,
  pinColumn,
  pinStyle,
} from "../columns/layout.js";
import { contentWidth, longestTexts } from "../columns/autoSize.js";
import { headerGroupSpans } from "../columns/headerGroups.js";
import { HeaderGroupRow } from "../columns/HeaderGroupRow.js";
import { SelectAllCell, SelectRowCell, SELECT_COLUMN_WIDTH } from "../rowSelection/SelectCells.js";
import { SelectionBar } from "../rowSelection/SelectionBar.js";
import { useRowSelection } from "../rowSelection/useRowSelection.js";
import { SummaryRow } from "../summary/SummaryRow.js";
import { Pager } from "../pagination/Pager.js";
import { createPageRowModel, pageBounds, type PageMeta } from "../pagination/pageRows.js";
import { useColumnDrag } from "../columns/useColumnDrag.js";
import { useColumnResize } from "../columns/useColumnResize.js";
import {
  hasEffect,
  toCoreColumns,
  writeCells,
  type NewRow,
  type SourceRow,
} from "../data/writeCells.js";
import { changedBetween, recordEdit, rowIndexOf, type RowIndex } from "../data/rowIndex.js";
import { createHeldRowModel, sameValue, useHeldRows, type HeldRowsMeta } from "../rows/heldRows.js";
import type { GridRowsOutcome } from "../rows/newRows.js";
import { keyHint, RowMenu } from "../rows/RowMenu.js";
import {
  hasOwnMenu,
  isMenuKey,
  isMenuPress,
  neighbourRow,
  useRowKeys,
} from "../rows/rowInteraction.js";
import { rejectMessage } from "../rows/rowMessages.js";
import { LoadFailure, UnloadedRow } from "../server/ServerParts.js";
import { buildRowWindow } from "../server/rowWindow.js";
import { readServerBinding, type GridServerBinding, type KeptRows } from "../server/types.js";
import { useSelectionScroll } from "../drag/useSelectionScroll.js";
import { filterChoices } from "../filter/choices.js";
import { withFilter } from "../filter/condition.js";
import { columnFilterFn } from "../filter/filterFn.js";
import { filterKind } from "../filter/filterKind.js";
import { isEmptyCell } from "../filter/isEmptyCell.js";
import type { GridFilterCondition } from "../filter/types.js";
import { isFindShortcut } from "../find/FindBar.js";
import { useFind } from "../find/useFind.js";
import { fillCells } from "../fill/fillCells.js";
import { useFillDrag } from "../fill/useFillDrag.js";
import { useTouchCells } from "../touch/useTouchCells.js";
import {
  focusIsVisible,
  jumpFocus,
  moveFocus,
  stepFocus,
  type FocusDirection,
  type FocusJump,
} from "../focus/activeCell.js";
import {
  focusWithin,
  isFocusTarget,
  hasTabStop,
  isInteractiveTarget,
  isLinkGesture,
  openCellLink,
  scrollCellIntoView,
  scrollColumnIntoView,
} from "../focus/domFocus.js";
import { useActiveCell } from "../focus/useActiveCell.js";
import { historyShortcut } from "../state/historyShortcut.js";
import { useControllableState, type StateUpdater } from "../state/useControllableState.js";

const features = tableFeatures({
  cellSelectionFeature,
  rowSortingFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  sortedRowModel: createHeldRowModel(),
  paginatedRowModel: createPageRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns,
  filterFns,
});

/** Default estimated row height in pixels before measurement. */
const DEFAULT_ROW_HEIGHT = 35;

/** Default overscan rows rendered above and below the visible window. */
const DEFAULT_OVERSCAN = 5;

/** Default scroll container height in pixels; also the first-render window for a CSS-string height. */
const DEFAULT_HEIGHT = 400;

/**
 * Dragging over data cells selects a Gridly range, so the browser's own text
 * selection is turned off. Inline so it also works without the stylesheet;
 * editing cells never get it.
 */
const CELL_STYLE: CSSProperties = {
  userSelect: "none",
  WebkitUserSelect: "none",
  // No callout or magnifier when a finger rests on a cell.
  WebkitTouchCallout: "none",
  // Scrolling and pinch zoom stay; double tap is the gesture that edits.
  touchAction: "manipulation",
};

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

const NO_PINNING: GridColumnPinningState = { left: [], right: [] };

const DEFAULT_PAGE_SIZES: readonly number[] = [20, 50, 100];

const NO_ORDER: GridColumnOrderState = [];

const NO_HIDDEN: GridColumnVisibilityState = {};

const NO_PAGES: GridPaginationState = { pageIndex: 0, pageSize: 50 };

const NO_SIZES: GridColumnSizingState = {};

/** Above the pinned cells and the totals row, at the bottom of the view and not of all rows. */
const STICKY_MESSAGE: CSSProperties = {
  position: "sticky",
  bottom: 0,
  left: 0,
  zIndex: 4,
  background: "var(--gridly-color-bg, #fff)",
};

/** Read out by a screen reader, but not shown. */
const HIDDEN_STATUS: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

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

/** Home, End, Page Up, Page Down and Ctrl/Cmd+arrow, with or without Shift. */
function focusJump(event: React.KeyboardEvent): FocusJump | undefined {
  if (event.altKey) return undefined;
  const command = event.ctrlKey || event.metaKey;
  switch (event.key) {
    case "Home":
      return command ? "grid-start" : "row-start";
    case "End":
      return command ? "grid-end" : "row-end";
    case "PageUp":
      return command ? undefined : "page-up";
    case "PageDown":
      return command ? undefined : "page-down";
    case "ArrowUp":
      return command ? "column-start" : undefined;
    case "ArrowDown":
      return command ? "column-end" : undefined;
    case "ArrowLeft":
      return command ? "row-start" : undefined;
    case "ArrowRight":
      return command ? "row-end" : undefined;
    default:
      return undefined;
  }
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
export function GridCore<TData extends RowData>({
  data,
  columns,
  getRowId,
  className,
  overscan = DEFAULT_OVERSCAN,
  columnVirtualization,
  columnOverscan = DEFAULT_COLUMN_OVERSCAN,
  rowHeight = DEFAULT_ROW_HEIGHT,
  height = DEFAULT_HEIGHT,
  onDataChange: onDataChangeProp,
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
  columnSizing: columnSizingProp,
  defaultColumnSizing,
  onColumnSizingChange,
  columnPinning: columnPinningProp,
  defaultColumnPinning,
  onColumnPinningChange,
  columnOrder: columnOrderProp,
  defaultColumnOrder,
  onColumnOrderChange,
  columnVisibility: columnVisibilityProp,
  defaultColumnVisibility,
  onColumnVisibilityChange,
  pagination: paginationProp,
  defaultPagination,
  onPaginationChange,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  renderPagination,
  find: findEnabled = true,
  rowSelection: rowSelectionProp,
  defaultRowSelection,
  onRowSelectionChange,
  renderSelectionActions,
  selectableRows = rowSelectionProp !== undefined ||
    defaultRowSelection !== undefined ||
    onRowSelectionChange !== undefined ||
    renderSelectionActions !== undefined,
  loading,
  emptyState,
  manualSorting = false,
  manualFiltering = false,
  server: serverBinding,
  form,
  rowMenu,
  toolbar = false,
  labels: labelOverrides,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: {
  data: TData[];
  columns: GridColumnDef<TData>[];
  getRowId?: (row: TData, index: number) => string;
  className?: string;
  /** Overscan rows rendered above and below the visible window. Default 5. */
  overscan?: number;
  /**
   * Mount only the columns in view, plus `columnOverscan` on each side, and always the pinned
   * ones. Default: on from 30 shown columns, so smaller grids render every column.
   */
  columnVirtualization?: boolean;
  /** Columns mounted on each side of the visible ones when columns are virtualized. Default 3. */
  columnOverscan?: number;
  /** Estimated row height in pixels before measurement. Default 35. */
  rowHeight?: number;
  /** Height of the scroll container: a number is pixels, a string any CSS length (`"60vh"`, `"100%"`). Default 400. */
  height?: number | string;
  /** Called with immutable next data on every edit. Only read together with `form`: without a form the grid is read-only. */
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
  /** Controlled widths of resized columns; when provided, the consumer's value is authoritative. */
  columnSizing?: GridColumnSizingState;
  /** Initial widths of resized columns when uncontrolled. Default empty. */
  defaultColumnSizing?: GridColumnSizingState;
  /** Called with the proposed next widths, also while a column is being dragged. */
  onColumnSizingChange?: (next: GridColumnSizingState) => void;
  /** Controlled pinned columns; when provided, the consumer's value is authoritative. */
  columnPinning?: GridColumnPinningState;
  /** Initial pinned columns when uncontrolled. Default none. */
  defaultColumnPinning?: GridColumnPinningState;
  /** Called with the proposed next pinned columns (also reports uncontrolled changes). */
  onColumnPinningChange?: (next: GridColumnPinningState) => void;
  /** Controlled column order; when provided, the consumer's value is authoritative. */
  columnOrder?: GridColumnOrderState;
  /** Initial column order when uncontrolled. Default empty: the order of `columns`. */
  defaultColumnOrder?: GridColumnOrderState;
  /** Called with the proposed next order of all columns (also reports uncontrolled changes). */
  onColumnOrderChange?: (next: GridColumnOrderState) => void;
  /** Controlled column visibility (`false` hides); when provided, the consumer's value is authoritative. */
  columnVisibility?: GridColumnVisibilityState;
  /** Initial column visibility when uncontrolled. Default empty: every column shown. */
  defaultColumnVisibility?: GridColumnVisibilityState;
  /** Called with the proposed next visibility (also reports uncontrolled changes). */
  onColumnVisibilityChange?: (next: GridColumnVisibilityState) => void;
  /**
   * Controlled page; when provided, the consumer's value is authoritative. The grid has pages when
   * this or `defaultPagination` is given, except with rows from `useGridServerData`.
   */
  pagination?: GridPaginationState;
  /** Initial page when uncontrolled, such as `{ pageIndex: 0, pageSize: 50 }`. Turns pages on. */
  defaultPagination?: GridPaginationState;
  /** Called with the proposed next page (also reports uncontrolled changes). */
  onPaginationChange?: (next: GridPaginationState) => void;
  /** Choices for the rows per page. Default 20, 50 and 100. */
  pageSizeOptions?: readonly number[];
  /** Replaces the bar under the grid. Return null to leave it out. */
  renderPagination?: (pagination: GridPaginationContext) => ReactNode;
  /**
   * Ctrl/Cmd+F with focus in the grid opens its find bar, which also searches rows that are not
   * in the page. Default true; `false` leaves the shortcut to the browser.
   */
  find?: boolean;
  /** Controlled selected rows, by ID; when provided, the consumer's value is authoritative. */
  rowSelection?: GridRowSelectionState;
  /** Initially selected rows when uncontrolled. Default none. */
  defaultRowSelection?: GridRowSelectionState;
  /** Called with the IDs of the rows that would be selected next, in the order of `data`. */
  onRowSelectionChange?: (next: GridRowSelectionState) => void;
  /** Buttons for the selected rows, in a bar above the grid. Called while at least one row is selected. */
  renderSelectionActions?: (selection: GridRowSelectionContext) => ReactNode;
  /** Shows a checkbox before every row. Default: on when any of the row selection props is given. */
  selectableRows?: boolean;
  /** Data is being loaded: placeholder rows while there are none, otherwise the rows stay. */
  loading?: boolean;
  /** Shown instead of rows when `data` is empty and not loading. */
  emptyState?: ReactNode;
  /**
   * Shows the rows in the order of `data`: you sort them, by what `onSortingChange` reports.
   * Default false.
   */
  manualSorting?: boolean;
  /**
   * Shows every row of `data`: you filter them, by what `onColumnFiltersChange` reports.
   * A checklist then offers `filterChoices` or `options` of its column. Default false.
   */
  manualFiltering?: boolean;
  /** Set by `useGridServerData` through `gridProps`: `data` holds the rows loaded so far. */
  server?: GridServerBinding;
  /** Set by `useGridForm` through `gridProps`: invalid edits are kept and reported as errors. */
  form?: GridFormBinding;
  /**
   * The menu a right-click, Shift+F10 or the menu key opens on a cell. On by default in an
   * editable grid; a read-only grid has it with `true`, to copy and filter. A function adds
   * your own items to it.
   */
  rowMenu?: boolean | ((context: GridRowMenuContext) => readonly GridToolbarButton[]);
  /**
   * The bar above the grid. `true` is `["default"]`: undo, redo, add row, find, columns,
   * discard and save, without those that do not apply. On by default when `Grid` runs the
   * form itself; `false` leaves it out.
   */
  toolbar?: boolean | readonly GridToolbarItem[];
  /** Texts to use instead of the English ones, by group. */
  labels?: GridLabelOverrides;
  /** Accessible name of the grid. Use it, or `aria-labelledby`, so a screen reader can tell grids apart. */
  "aria-label"?: string;
  /** ID of the element that names the grid. Wins over `aria-label`. */
  "aria-labelledby"?: string;
}): ReactNode {
  const formState = readFormBinding(form);
  const server = readServerBinding(serverBinding);
  const labels = useMemo(() => mergeLabels(labelOverrides), [labelOverrides]);
  // Edits need a form: it keeps invalid values and reports them as errors.
  const onDataChange = formState === undefined ? undefined : onDataChangeProp;
  const errorIdPrefix = useId();
  const policy: EditPolicy = {
    kindValue: (rowId, columnId, current) => formState?.originalValue(rowId, columnId) ?? current,
  };
  const scrollRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLTableSectionElement>(null);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const footerRef = useRef<HTMLTableSectionElement>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);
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
  const [defaultRowId] = useState(() => (row: TData, index: number): string => {
    const cache = rowIdCache.current;
    const known = cache.get(row as object);
    if (known !== undefined) return known;
    const resolved = resolveRowId(row, index);
    cache.set(row as object, resolved);
    return resolved;
  });
  const readRowId = getRowId ?? defaultRowId;
  /** IDs of the rows of `data` by position, and back; the form keeps the same ones. */
  const dataIndex = () => rowIndexOf(data, readRowId);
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
  const [cellSelection, setAnyCellSelection] = useControllableState<GridCellSelectionState>({
    value: cellSelectionProp,
    defaultValue: defaultCellSelection ?? [],
    onChange: onCellSelectionChange,
  });
  const [columnSizing, setColumnSizing] = useControllableState<GridColumnSizingState>({
    value: columnSizingProp,
    defaultValue: defaultColumnSizing ?? NO_SIZES,
    onChange: onColumnSizingChange,
  });
  const [columnPinning, setColumnPinning] = useControllableState<GridColumnPinningState>({
    value: columnPinningProp,
    defaultValue: defaultColumnPinning ?? NO_PINNING,
    onChange: onColumnPinningChange,
  });
  const [columnOrder, setColumnOrder] = useControllableState<GridColumnOrderState>({
    value: columnOrderProp,
    defaultValue: defaultColumnOrder ?? NO_ORDER,
    onChange: onColumnOrderChange,
  });
  const [columnVisibility, setColumnVisibility] = useControllableState<GridColumnVisibilityState>({
    value: columnVisibilityProp,
    defaultValue: defaultColumnVisibility ?? NO_HIDDEN,
    onChange: onColumnVisibilityChange,
  });
  const [pagination, setPaginationState] = useControllableState<GridPaginationState>({
    value: paginationProp,
    defaultValue: defaultPagination ?? NO_PAGES,
    onChange: onPaginationChange,
  });
  /** The wanted page, or null in a grid without pages. Rows from a server load as one list. */
  const page =
    server === undefined && (paginationProp !== undefined || defaultPagination !== undefined)
      ? pagination
      : null;
  const heldRows = useHeldRows(sorting, columnFilters);
  // At least one column stays visible: when the state hides them all, the first one shows anyway.
  const shownVisibility = useMemo((): GridColumnVisibilityState => {
    const first = columns[0];
    if (first === undefined || columns.some((column) => columnVisibility[column.id] !== false)) {
      return columnVisibility;
    }
    return { ...columnVisibility, [first.id]: true };
  }, [columns, columnVisibility]);
  const tablePinning = useMemo(
    () => ({ start: columnPinning.left, end: columnPinning.right }),
    [columnPinning],
  );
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
        enableSorting: column.sortable !== false,
        ...columnFilterFn(columnFilters.find(({ id }) => id === column.id)?.value, column),
        ...columnSort(column),
      }) as ColumnDef<typeof features, RowData, unknown>,
  );
  const serverView = server?.view;
  const hasOriginal = formState?.hasOriginal;
  /** Where the loaded rows stand among all rows; null when `data` is all there is. */
  const rowWindow = useMemo(
    () =>
      serverView === undefined
        ? null
        : buildRowWindow(
            serverView,
            data.map((row, index) => resolveRowId(row, index, getRowId)),
            hasOriginal,
          ),
    [serverView, data, getRowId, hasOriginal],
  );
  /** Tells about a selection that stopped at rows that are not loaded; set further down. */
  const reportSelectionStop = useRef<() => void>(() => {});
  /**
   * With rows that are not loaded a range ends where they begin. Whatever then acts on the
   * selected cells acts on all of them, and none is left out without a word.
   */
  const setCellSelection = (updater: StateUpdater<GridCellSelectionState>) => {
    if (rowWindow === null) {
      setAnyCellSelection(updater);
      return;
    }
    const { rowIds, isWhole, runOf } = rowWindow;
    let stopped = false;
    setAnyCellSelection((previous) =>
      (typeof updater === "function" ? updater(previous) : updater).map((range) => {
        const anchor = rowIds.indexOf(range.anchorRowId);
        const focus = rowIds.indexOf(range.focusRowId);
        if (anchor === -1 || focus === -1 || isWhole(anchor, focus)) return range;
        stopped = true;
        const { first, last } = runOf(anchor);
        return { ...range, focusRowId: rowIds[focus > anchor ? last : first] ?? range.anchorRowId };
      }),
    );
    if (stopped) reportSelectionStop.current();
  };
  /** Next data made by a fill: its new selection must survive the reset on data changes. */
  const [filledData] = useState(() => new WeakSet<object>());
  const table = useTable({
    features,
    columns: tableColumns as ColumnDef<typeof features, RowData, unknown>[],
    data,
    state: {
      sorting,
      columnFilters,
      cellSelection,
      columnPinning: tablePinning,
      columnOrder,
      columnVisibility: shownVisibility,
    },
    meta: {
      heldRowIds: heldRows.ids,
      manualSorting,
      rowOrder: rowWindow?.rowIds,
      page,
    } satisfies HeldRowsMeta & PageMeta,
    // An edit must not go back to the first page; a new sort or filter does, further down.
    autoResetPageIndex: false,
    manualFiltering,
    // Rows from a server only arrive; what is selected stays where it is.
    autoResetCellSelection: rowWindow === null && !filledData.has(data),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onCellSelectionChange: setCellSelection,
    onColumnVisibilityChange: setColumnVisibility,
    getRowId: (row: RowData, index: number) => {
      const id = dataIndex().idAt(index);
      // Throws for an unusable ID.
      return isValidRowId(id) ? id : resolveRowId(row as TData, index, getRowId);
    },
  });

  /** The rows shown: those of the page, in a grid with pages. */
  const displayedRows = table.getRowModel().rows;
  /** The rows the filters leave, on all pages. */
  const allRows = table.getPrePaginatedRowModel().rows;
  const bounds = page === null ? null : pageBounds(page, allRows.length);
  const pageStart = bounds?.start ?? 0;
  /** Place of every row among `allRows`; made when first asked for, not on every edit. */
  const rowPlaces = useMemo(() => {
    let places: Map<string, number> | undefined;
    return () => (places ??= new Map(allRows.map((row, index) => [row.id, index])));
  }, [allRows]);
  const columnIds = table
    .getHeaderGroups()
    .flatMap((group) => group.headers.map((header) => header.column.id));
  const columnKey = JSON.stringify(columnIds);
  const columnsVirtualized =
    columnVirtualization ?? columnIds.length >= COLUMN_VIRTUALIZATION_THRESHOLD;
  /** The checkbox column, which is not one of `columnIds`. */
  const leadingColumns = selectableRows ? 1 : 0;
  const layout = columnLayout(
    columnIds,
    columns,
    columnSizing,
    columnPinning,
    leadingColumns * SELECT_COLUMN_WIDTH,
  );
  const allColumnSlots = columnSlots(layout.columns, null);
  const focusOrders = {
    rowIds: useMemo(() => displayedRows.map((row) => row.id), [displayedRows]),
    columnIds,
  };
  const coreRows = table.getCoreRowModel().rows;
  const rowSelection = useRowSelection({
    value: rowSelectionProp,
    defaultValue: defaultRowSelection,
    onChange: onRowSelectionChange,
    rowIds: useMemo(
      () => (selectableRows ? coreRows.map(({ id }) => id) : []),
      [selectableRows, coreRows],
    ),
    shownIds: useMemo(
      () => (selectableRows ? displayedRows.map(({ id }) => id) : []),
      [selectableRows, displayedRows],
    ),
    loaded:
      rowWindow === null
        ? undefined
        : {
            complete: rowWindow.complete,
            isDeleted: (id) => hasOriginal?.(id) === true,
            isWhole: rowWindow.isWhole,
            onLimited: (count) =>
              reportError(
                count === null ? labels.server.selectionStops : labels.server.selectedLoaded(count),
              ),
          },
  });
  const { activeCell, activate, clear } = useActiveCell(focusOrders, {
    activeCell: activeCellProp,
    defaultActiveCell,
    onActiveCellChange,
  });
  // A column that hides takes its cells out of the selection: a corner on it moves to the
  // nearest shown column inside the range, and a range left with none is dropped.
  const columnOrderKey = JSON.stringify(fullColumnOrder(columnOrder, columns));
  useLayoutEffect(() => {
    const shown = new Set(columnIds);
    const all = fullColumnOrder(columnOrder, columns);
    const hasHiddenCorner = cellSelection.some(
      (range) =>
        (all.includes(range.anchorColumnId) && !shown.has(range.anchorColumnId)) ||
        (all.includes(range.focusColumnId) && !shown.has(range.focusColumnId)),
    );
    if (!hasHiddenCorner) return;
    const next = cellSelection.flatMap((range): GridCellSelectionState => {
      const a = all.indexOf(range.anchorColumnId);
      const f = all.indexOf(range.focusColumnId);
      if (a === -1 || f === -1) return [range];
      const inside = all.slice(Math.min(a, f), Math.max(a, f) + 1).filter((id) => shown.has(id));
      const first = inside[0];
      const last = inside.at(-1);
      if (first === undefined || last === undefined) return [];
      const forward = a <= f;
      return [
        {
          ...range,
          anchorColumnId: shown.has(range.anchorColumnId)
            ? range.anchorColumnId
            : forward
              ? first
              : last,
          focusColumnId: shown.has(range.focusColumnId)
            ? range.focusColumnId
            : forward
              ? last
              : first,
        },
      ];
    });
    setCellSelection(next);
    // Runs when the shown columns change; everything else is read as of that render.
  }, [columnKey, columnOrderKey]);
  /** Height of the cell before its editor opened; undefined where there is no layout. */
  const [editingHeight, setEditingHeight] = useState<number | undefined>(undefined);
  const [menuColumnId, setMenuColumnId] = useState<string | null>(null);
  /** The list of all columns that the toolbar opens. */
  const [columnsOpen, setColumnsOpen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const [editingCell, setEditingCell] = useState<{ rowId: string; columnId: string } | null>(null);
  /** The editor was opened by typing, so what is typed replaces the old value. */
  const [editorReplaces, setEditorReplaces] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [clipboardError, setClipboardError] = useState<string | null>(null);
  const reportError = (message: string) => {
    setClipboardError(message);
    setTimeout(() => setClipboardError(null), 3000);
  };
  reportSelectionStop.current = () => reportError(labels.server.selectionStops);
  /** Cell dismissed with Escape: no longer active, but it keeps DOM focus and stays mounted. */
  const [dismissedCell, setDismissedCell] = useState<CellAddress | null>(null);

  const [ownHistory] = useState(() => new TransactionHistory<TData>({ limit: HISTORY_LIMIT }));
  // A form keeps the history, so `form.undo` and its buttons can see it.
  const history = (formState?.history() as TransactionHistory<TData> | undefined) ?? ownHistory;

  /**
   * The row index of the source rows. A form has them also before they are rendered: an undo
   * can follow a row action in the same event.
   */
  const sourceIndex = (): RowIndex<TData> =>
    (formState?.rows.current() as RowIndex<TData> | undefined) ?? dataIndex();

  /** Says where the rows with these IDs are, so that finding them does not take all IDs. */
  const noteRows = (index: RowIndex<TData>, edits: readonly { rowId: string }[]) => {
    const { rowsById } = table.getCoreRowModel();
    for (const { rowId } of edits) {
      const row = rowsById[rowId];
      if (row !== undefined) index.note(row.index);
    }
  };

  /** Hands next data to the consumer. Replaced row objects keep their default row IDs. */
  const proposeData = (rows: RowIndex<TData>, nextData: TData[]) => {
    if (getRowId === undefined) {
      const keep = (index: number) => {
        const next = nextData[index];
        if (next !== rows.data[index]) rowIdCache.current.set(next as object, rows.idAt(index));
      };
      const touched = changedBetween(rows.data, nextData);
      if (touched !== null) touched.forEach(keep);
      else for (let index = 0; index < rows.data.length; index += 1) keep(index);
    }
    onDataChange?.(nextData);
  };

  /** Every edit made in the grid goes through here and becomes one undo step. */
  const writeEdits = (
    edits: BatchCellEdit[],
    keepSelection = false,
    newRows: NewRow<TData>[] = [],
  ): boolean => {
    const rows = sourceIndex();
    noteRows(rows, edits);
    const result = writeCells(rows, columns, edits, { insert: { rows: newRows } });
    if (result === null) return false;
    if (onDataChange === undefined) return true;
    if (hasEffect(result.transaction)) {
      history.commit(result.transaction);
      formState?.historyChanged();
    }
    if (newRows.length > 0) {
      formState?.rows.added(newRows);
      heldRows.hold(newRows.map((row) => row.id));
    }
    if (keepSelection) filledData.add(result.nextData);
    // In a sorted or filtered grid the edit can move the focused row to another page.
    editPending.current = true;
    if (page !== null && scrollRef.current !== null && focusWithin(scrollRef.current)) {
      keepFocus.current = true;
    }
    proposeData(rows, result.nextData);
    return true;
  };

  /** The sorts and filters an edit can move or hide a row by: those the grid applies itself. */
  const movingState = [
    ...(manualSorting ? [] : sorting),
    ...(manualFiltering ? [] : columnFilters),
  ];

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
    .filter((index) => index !== -1)
    .map((index) => rowWindow?.positionOf(index) ?? index);
  const pinnedKey = [...new Set(pinnedRows)].sort((a, b) => a - b).join(",");
  const rangeExtractor = useCallback(
    (range: Range) => {
      const pinned = pinnedKey === "" ? [] : pinnedKey.split(",").map(Number);
      return [...new Set([...defaultRangeExtractor(range), ...pinned])].sort((a, b) => a - b);
    },
    [pinnedKey],
  );
  const rowKeys = useRowKeys();
  /** Keys of the rows that were last loaded at a position, whose heights still count there. */
  const [keysAt] = useState(() => new Map<number, string>());
  // Measured heights belong to rows, not positions, so they survive a sort.
  const getItemKey = useCallback(
    (position: number) => {
      const index = rowWindow === null ? position : rowWindow.indexAt(position);
      const id = index === undefined ? undefined : displayedRows[index]?.id;
      if (id === undefined) return keysAt.get(position) ?? position;
      const key = rowKeys.keyOf(id);
      if (rowWindow !== null) keysAt.set(position, key);
      return key;
    },
    [displayedRows, rowKeys, rowWindow, keysAt],
  );
  const rowVirtualizer = useVirtualizer<HTMLDivElement, HTMLTableRowElement>({
    count: rowWindow?.count ?? displayedRows.length,
    // `data-index` counts the loaded rows, as everything but the scrolling does.
    ...(rowWindow === null ? {} : { indexAttribute: "data-position" }),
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
    // A CSS-string height cannot be resolved before layout; the real container
    // is measured on mount, so the fallback only covers the first render.
    initialRect: { width: 0, height: typeof height === "number" ? height : DEFAULT_HEIGHT },
  });
  const virtualItems = rowVirtualizer.getVirtualItems();

  const totalSize = rowVirtualizer.getTotalSize();
  const lastEnd = virtualItems.length > 0 ? (virtualItems[virtualItems.length - 1]?.end ?? 0) : 0;
  const bottomOffset = Math.max(0, totalSize - lastEnd);

  const shownRange = rowVirtualizer.range;
  const firstShown = shownRange?.startIndex;
  const lastShown = shownRange?.endIndex;
  useEffect(() => {
    if (rowWindow?.known !== true || firstShown === undefined || lastShown === undefined) return;
    server?.setRange(
      rowWindow.serverPosition(Math.max(0, firstShown - overscan)),
      rowWindow.serverPosition(lastShown + overscan) + 1,
    );
  }, [rowWindow, firstShown, lastShown, overscan, server?.setRange]);

  const cellElement = (address: CellAddress): HTMLTableCellElement | null => {
    const rowIndex = focusOrders.rowIds.indexOf(address.rowId);
    const columnIndex = focusOrders.columnIds.indexOf(address.columnId);
    if (rowIndex === -1 || columnIndex === -1) return null;
    const rows = Array.from(bodyRef.current?.rows ?? []);
    const row = rows.find((entry) => entry.dataset.index === String(rowIndex));
    if (columnsVirtualized || leadingColumns > 0) {
      // Checkboxes and columns that are not mounted make the position in the row another one.
      return (
        row?.querySelector<HTMLTableCellElement>(`td[data-column-index="${columnIndex}"]`) ?? null
      );
    }
    return row?.cells[columnIndex] ?? null;
  };

  const focusCell = (cell: HTMLTableCellElement) => {
    if (focusWithin(cell)) return;
    focusingCell.current = true;
    cell.focus({ preventScroll: true });
    focusingCell.current = false;
  };

  /** Focuses the cell Tab reaches, or the container when there is none. */
  const focusTabStop = () => {
    const cell = tabStop === null ? null : cellElement(tabStop);
    if (cell === null) scrollRef.current?.focus({ preventScroll: true });
    else focusCell(cell);
  };

  const revealCell = (cell: HTMLTableCellElement) => {
    if (scrollRef.current) {
      scrollCellIntoView(
        scrollRef.current,
        headerRef.current,
        cell,
        layout.pinnedWidth,
        find.measure(),
        footerRef.current,
      );
    }
  };

  /** Opens the page a row is on, when it is another one. */
  const openPageOf = (rowId: string) => {
    const place = rowPlaces().get(rowId);
    if (bounds === null || place === undefined) return;
    if (place >= bounds.start && place < bounds.end) return;
    const { pageSize } = bounds;
    setPaginationState({ pageIndex: Math.floor(place / pageSize), pageSize });
  };
  /** An edit is not rendered yet, and can still move rows to other pages. */
  const editPending = useRef(false);

  // Another sort or filter is another list, which starts at its first page, unless the consumer
  // chose a page together with it, or it was cleared to go to a cell.
  const listed = useRef({ sorting, columnFilters, pageIndex: page?.pageIndex });
  useLayoutEffect(() => {
    const before = listed.current;
    listed.current = { sorting, columnFilters, pageIndex: page?.pageIndex };
    if (sameValue(before.sorting, sorting) && sameValue(before.columnFilters, columnFilters)) {
      return;
    }
    if (page === null || page.pageIndex === 0 || before.pageIndex !== page.pageIndex) return;
    if (pendingGoTo.current === null) setPaginationState((now) => ({ ...now, pageIndex: 0 }));
  }, [sorting, columnFilters, page?.pageIndex]);

  // A page starts at its top. Selected cells and an open editor do not stay behind on another
  // page, where nobody would see what a key does to them.
  const shownPage = bounds === null ? null : `${bounds.pageIndex}:${bounds.pageSize}`;
  const lastPage = useRef(shownPage);
  useLayoutEffect(() => {
    if (lastPage.current === shownPage) return;
    lastPage.current = shownPage;
    if (scrollRef.current !== null) scrollRef.current.scrollTop = 0;
    const shown = new Set(focusOrders.rowIds);
    if (editingCell !== null && !shown.has(editingCell.rowId)) closeEditor();
    setDismissedCell(null);
    const kept = cellSelection.filter(
      (range) => shown.has(range.anchorRowId) && shown.has(range.focusRowId),
    );
    if (kept.length < cellSelection.length) setCellSelection(kept);
  }, [shownPage]);
  useLayoutEffect(() => {
    editPending.current = false;
  });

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

  /** Focus was in the grid, or in its menu, when rows went away. */
  const keepFocus = useRef(false);
  // The focused element can go away with its row or with the menu. The focus then goes to the
  // active cell or the first one, and to the container while no row is shown, so that keys such
  // as Ctrl+Z still work.
  useLayoutEffect(() => {
    const container = scrollRef.current;
    const wanted = keepFocus.current;
    keepFocus.current = false;
    if (container === null) return;
    const focused = container.ownerDocument.activeElement;
    const lost = focused === null || focused === container.ownerDocument.body;
    if (focused === container ? tabStop !== null : wanted && lost) focusTabStop();
  });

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
    if (index !== -1) {
      rowVirtualizer.scrollToIndex(rowWindow?.positionOf(index) ?? index, { align: "center" });
    }
    scrollToColumn(range.focusColumnId);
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

  /** Rows one press of Page Up or Page Down moves by: those in view, less one to keep context. */
  const pageRows = (): number => {
    const view =
      (scrollRef.current?.clientHeight ?? 0) -
      (headerRef.current?.offsetHeight ?? 0) -
      find.measure() -
      (footerRef.current?.offsetHeight ?? 0);
    return Math.max(1, Math.floor(view / rowHeight) - 1);
  };

  const target = (from: CellAddress, move: FocusDirection | FocusJump): CellAddress | null =>
    move === "up" || move === "down" || move === "left" || move === "right"
      ? moveFocus(from, move, focusOrders)
      : jumpFocus(from, move, focusOrders, pageRows());

  /** Moves the free corner of the selection, starting at the active cell when nothing is selected. */
  const extendByKey = (jump: FocusJump) => {
    const range = cellSelection.at(-1);
    const anchor =
      range === undefined
        ? visibleActiveCell
        : { rowId: range.anchorRowId, columnId: range.anchorColumnId };
    const from =
      range === undefined
        ? visibleActiveCell
        : { rowId: range.focusRowId, columnId: range.focusColumnId };
    const next = from === null ? null : target(from, jump);
    if (anchor === null || next === null) return;
    revealSelectionEdge.current = true;
    setCellSelection([
      ...cellSelection.slice(0, -1),
      {
        ...range,
        anchorRowId: anchor.rowId,
        anchorColumnId: anchor.columnId,
        focusRowId: next.rowId,
        focusColumnId: next.columnId,
      },
    ]);
  };

  /** Where a key moved to while the row there still loads. The cell becomes active on arrival. */
  const awaitedCell = useRef<{
    position: number;
    columnId: string;
    /** Set when it is this row that is wanted, wherever it stands by then. */
    rowId?: string;
    /** What had the focus then: it does not move when the user has gone on since. */
    focused?: Element | null;
  } | null>(null);

  /**
   * Moves over rows that are not loaded, by position; true when it did. The active cell stays
   * until the row is there, so nothing is typed into a cell the user cannot see yet.
   */
  const navigateUnloaded = (move: FocusDirection | FocusJump): boolean => {
    if (rowWindow === null || rowWindow.count === 0 || firstCell === null) return false;
    const from = visibleActiveCell ?? firstCell;
    const at = awaitedCell.current ?? {
      position: rowWindow.positionOf(focusOrders.rowIds.indexOf(from.rowId)),
      columnId: from.columnId,
    };
    if (move === "left" || move === "right" || move === "row-start" || move === "row-end") {
      if (awaitedCell.current === null) return false;
      const moved = target({ rowId: from.rowId, columnId: at.columnId }, move);
      if (moved !== null) awaitedCell.current = { ...at, columnId: moved.columnId };
      return true;
    }
    const last = rowWindow.count - 1;
    const position = {
      up: at.position - 1,
      down: at.position + 1,
      "page-up": at.position - pageRows(),
      "page-down": at.position + pageRows(),
      "column-start": 0,
      "grid-start": 0,
      "column-end": last,
      "grid-end": last,
    }[move];
    const wanted = Math.max(0, Math.min(last, position));
    const columnId =
      move === "grid-start"
        ? firstCell.columnId
        : move === "grid-end"
          ? columnIds.at(-1)
          : at.columnId;
    if (columnId === undefined) return false;
    const rowId = focusOrders.rowIds[rowWindow.indexAt(wanted) ?? -1];
    if (rowId !== undefined) {
      awaitedCell.current = null;
      goToVisibleCell({ rowId, columnId });
      return true;
    }
    awaitedCell.current = { position: wanted, columnId };
    rowVirtualizer.scrollToIndex(wanted);
    return true;
  };

  /** Keyboard movement: the active cell, the selection and DOM focus move together. */
  const navigate = (move: FocusDirection | FocusJump) => {
    if (visibleActiveCell !== null && navigateUnloaded(move)) return;
    const next = visibleActiveCell === null ? firstCell : target(visibleActiveCell, move);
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

  /**
   * The cell a Tab goes to, or null when there is none: past either end of the table, or
   * a row on the other side of a gap in the loaded ones.
   */
  const tabTarget = (from: CellAddress, back: boolean): CellAddress | null => {
    const next = stepFocus(from, back, focusOrders);
    if (next === null || rowWindow === null || next.rowId === from.rowId) return next;
    const at = (rowId: string) => rowWindow.positionOf(focusOrders.rowIds.indexOf(rowId));
    return at(next.rowId) - at(from.rowId) === (back ? -1 : 1) ? next : null;
  };

  /** Tab on a cell. False at the first and last cell, where the browser leaves the table. */
  const navigateByTab = (from: CellAddress, back: boolean): boolean => {
    const next = tabTarget(from, back);
    if (next !== null && next.rowId === from.rowId) navigate(back ? "left" : "right");
    else if (next !== null) goToVisibleCell(next);
    else if (rowWindow !== null) {
      // The row is there on the server but not loaded yet: go to it as an arrow does.
      const position =
        rowWindow.positionOf(focusOrders.rowIds.indexOf(from.rowId)) + (back ? -1 : 1);
      const columnId = back ? columnIds.at(-1) : columnIds[0];
      if (position < 0 || position >= rowWindow.count || columnId === undefined) return false;
      awaitedCell.current = { position, columnId };
      rowVirtualizer.scrollToIndex(position);
    } else return false;
    return true;
  };

  /** Pointer activation, on press (so a drag activates its first cell) or on a bare click. */
  const activateFromPointer = (
    event: MouseEvent<HTMLTableCellElement>,
    address: CellAddress,
  ): void => {
    const cell = event.currentTarget;
    // React also delivers events from portals rendered inside the cell.
    if (!(event.target instanceof Element) || !cell.contains(event.target)) return;
    awaitedCell.current = null;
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
    awaitedCell.current = null;
    pendingFocus.current = null;
    skipScrollFor.current = null;
  };

  const isTextInput = (target: EventTarget | null): boolean => {
    if (!target || !(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    return target.isContentEditable === true;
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

  /**
   * What copy, cut and Delete act on, by key or from the menu: the selected cells, or the active
   * one while nothing is selected, as after an edit, a paste or an undo.
   */
  const actionCells = (): ClipboardTable<TData> => {
    const selection = table as unknown as ClipboardTable<TData>;
    if (table.getSelectedCellCount() > 0 || visibleActiveCell === null) return selection;
    const { rowId, columnId } = visibleActiveCell;
    const row = displayedRows.find(({ id }) => id === rowId);
    if (row === undefined) return selection;
    return blockOfCells(
      selection,
      [row as { id: string; original: TData; getValue: (id: string) => unknown }],
      [columnId],
      columnIds.indexOf(columnId),
    );
  };
  /** Where the cells above start. */
  const actionOrigin = (): CellAddress | null => selectionOrigin() ?? visibleActiveCell;

  /** Whether a selected range reaches over rows that are not loaded; then nothing is done to it. */
  const refuseGaps = (): boolean => {
    if (rowWindow === null) return false;
    const reaches = cellSelection.some((range) => {
      const anchor = focusOrders.rowIds.indexOf(range.anchorRowId);
      const focus = focusOrders.rowIds.indexOf(range.focusRowId);
      return anchor !== -1 && focus !== -1 && !rowWindow.isWhole(anchor, focus);
    });
    if (reaches || awaitedCell.current !== null) reportError(labels.server.notLoaded);
    return reaches || awaitedCell.current !== null;
  };

  /** Size of the one selected range when it starts at this cell. */
  const selectedArea = (origin: CellAddress): { rows: number; columns: number } | undefined => {
    const range = cellSelection[0];
    if (range === undefined || cellSelection.length > 1 || range.operation === "exclude") {
      return undefined;
    }
    const bounds = rangeBounds(
      { rowId: range.anchorRowId, columnId: range.anchorColumnId },
      { rowId: range.focusRowId, columnId: range.focusColumnId },
      focusOrders.rowIds,
      focusOrders.columnIds,
    );
    if (
      bounds === undefined ||
      focusOrders.rowIds[bounds.minRowIndex] !== origin.rowId ||
      focusOrders.columnIds[bounds.minColumnIndex] !== origin.columnId
    ) {
      return undefined;
    }
    return {
      rows: bounds.maxRowIndex - bounds.minRowIndex + 1,
      columns: bounds.maxColumnIndex - bounds.minColumnIndex + 1,
    };
  };

  /** A cut or paste resets the selection; the next paste must start at the same cell. */
  const finishClipboardEdit = (origin: CellAddress | null) => {
    table.resetCellSelection(true);
    if (origin === null || sameCell(origin, visibleActiveCell)) return;
    // The focused cell can unmount as soon as it is no longer the tab stop, so
    // whether focus should follow has to be decided now.
    if (bodyRef.current !== null && focusWithin(bodyRef.current)) pendingFocus.current = origin;
    activate(origin);
  };

  /**
   * Selects a cell, makes it active and focuses it, opening its page and scrolling it into view.
   * The filters must leave its row.
   * `moveFocus: false` leaves DOM focus where it is, such as in the find bar.
   */
  const goToVisibleCell = (address: CellAddress, { moveFocus = true } = {}) => {
    setDismissedCell(null);
    skipScrollFor.current = null;
    if (page !== null && editPending.current) {
      const { rowId, columnId } = address;
      pendingRestore.current = { rowIds: new Set([rowId]), column: columnId, focus: moveFocus };
      return;
    }
    openPageOf(address.rowId);
    selectOnly(address);
    if (sameCell(address, visibleActiveCell)) {
      const cell = cellElement(address);
      if (cell === null) return;
      revealCell(cell);
      if (moveFocus) focusCell(cell);
      return;
    }
    pendingFocus.current = moveFocus ? address : null;
    activate(address);
  };

  /** Cell `form.goToCell` asked for while clearing the filters that hid its row. */
  const pendingGoTo = useRef<CellAddress | null>(null);
  const isVisible = (address: CellAddress) =>
    rowPlaces().has(address.rowId) && focusOrders.columnIds.includes(address.columnId);
  const goToCell = (address: CellAddress): boolean => {
    if (isVisible(address)) {
      goToVisibleCell(address);
      return true;
    }
    if (rowWindow !== null && !focusOrders.rowIds.includes(address.rowId)) {
      const column = columns.some((entry) => entry.id === address.columnId);
      const place = server?.placeOf?.(address.rowId);
      const position = place === undefined ? null : rowWindow.positionAt(place);
      if (column && position !== null && rowWindow.indexAt(position) === undefined) {
        // It was loaded before, so scrolling there loads it again.
        const { rowId, columnId } = address;
        const focused = scrollRef.current?.ownerDocument.activeElement ?? null;
        awaitedCell.current = { position, columnId, rowId, focused };
        if (!focusOrders.columnIds.includes(columnId)) {
          setColumnVisibility((hidden) => ({ ...hidden, [columnId]: true }));
        }
        rowVirtualizer.scrollToIndex(position, { align: "center" });
        return true;
      }
      // Only the server knows where the row is, and other filters would load other rows.
      if (data.some((row, index) => resolveRowId(row, index, getRowId) === address.rowId)) {
        reportError(labels.server.notShown);
      }
      return false;
    }
    const known =
      coreRows.some((row) => row.id === address.rowId) &&
      columns.some((column) => column.id === address.columnId);
    if (!known) return false;
    const columnHidden = !focusOrders.columnIds.includes(address.columnId);
    const rowHidden = !rowPlaces().has(address.rowId);
    const clearFilters = rowHidden && columnFilters.length > 0;
    // A row hidden without filters cannot be shown from here.
    if (rowHidden && !clearFilters) return false;
    pendingGoTo.current = address;
    // Hidden columns are shown again, hidden rows get their filters cleared.
    if (columnHidden) setColumnVisibility((hidden) => ({ ...hidden, [address.columnId]: true }));
    if (clearFilters) setColumnFilters([]);
    // A controlled owner can keep its state, and then nothing renders again.
    setTimeout(() => {
      if (pendingGoTo.current === address) pendingGoTo.current = null;
    }, 0);
    return true;
  };
  useLayoutEffect(() => {
    const address = pendingGoTo.current;
    if (address === null) return;
    pendingGoTo.current = null;
    if (isVisible(address)) goToVisibleCell(address);
  });
  // The row a key moved to is there.
  useLayoutEffect(() => {
    const awaited = awaitedCell.current;
    if (awaited === null || rowWindow === null) return;
    const there = focusOrders.rowIds[rowWindow.indexAt(awaited.position) ?? -1];
    const wanted = awaited.rowId;
    const rowId = wanted !== undefined && focusOrders.rowIds.includes(wanted) ? wanted : there;
    if (rowId === undefined) return;
    if (wanted !== undefined && rowId !== wanted) {
      // Other rows are there now. It can still come with a block next to this one.
      if (server?.view.loading === true) return;
      awaitedCell.current = null;
      reportError(labels.server.notShown);
      return;
    }
    awaitedCell.current = null;
    if (focusOrders.columnIds.includes(awaited.columnId)) {
      const container = scrollRef.current;
      const focused = container?.ownerDocument.activeElement ?? null;
      const moveFocus =
        awaited.focused === undefined ||
        focused === awaited.focused ||
        container?.contains(focused) === true;
      goToVisibleCell({ rowId, columnId: awaited.columnId }, { moveFocus });
    }
  }, [rowWindow, server?.view.loading]);
  // Another sort or filter is another list, which starts at the top.
  const listVersion = useRef(serverView?.version);
  useLayoutEffect(() => {
    if (listVersion.current === serverView?.version) return;
    listVersion.current = serverView?.version;
    keysAt.clear();
    awaitedCell.current = null;
    setEditingCell(null);
    if (cellSelection.length > 0) setCellSelection([]);
    if (scrollRef.current !== null) scrollRef.current.scrollTop = 0;
  }, [serverView?.version]);
  const isEditing = editingCell !== null;
  useEffect(() => {
    server?.setHeld(isEditing);
    return () => server?.setHeld(false);
  }, [isEditing, server?.setHeld]);
  /** What the server's rows must not be dropped under; read when some are about to be. */
  const keptRows = useRef<() => KeptRows>(() => ({ has: () => false, ranges: [] }));
  keptRows.current = () => {
    const rowIds = new Set<string>(rowMenuAt?.rowIds);
    for (const cell of [visibleActiveCell, dismissedCell, editingCell, rowMenuAt?.cell]) {
      if (cell != null) rowIds.add(cell.rowId);
    }
    // The next undo and redo need their rows, also without an edit left in them.
    for (const step of [history.peek("undo"), history.peek("redo")]) {
      for (const { address } of step?.changes ?? []) rowIds.add(address.rowId);
    }
    const source = sourceIndex();
    return {
      // A deleted row whose place is not known any more would move all rows after it.
      has: (id) =>
        rowIds.has(id) ||
        (selectableRows && rowSelection.isSelected(id)) ||
        (hasOriginal?.(id) === true && source.indexOf(id) === -1),
      ranges: cellSelection.map((range) => [range.anchorRowId, range.focusRowId]),
    };
  };
  useEffect(() => {
    server?.setKeeper(() => keptRows.current());
    return () => server?.setKeeper(null);
  }, [server?.setKeeper]);
  useLayoutEffect(() => {
    if (formState === undefined) return;
    formState.register({
      goToCell,
      stepHistory,
      rowsEdited: ({ data: nextData, added, removed }) => followRows(nextData, added, removed),
      rowsRenamed,
    });
    return () => formState.register(null);
  });

  /**
   * After rows came or went: goes to the first new row, or, when the active cell's row was
   * deleted, to the row that takes its place. New rows are held at the end of a sort; rows an
   * undo brings back (`restored`) take the place the sort and the filters give them. The render
   * with `nextData` follows, in one batch with this, so the cell exists by the time it gets the
   * focus.
   */
  const followRows = (
    nextData: readonly unknown[],
    shown: string[],
    removed: string[],
    {
      focus = true,
      column = columnIds[0],
      restored = false,
    }: { focus?: boolean; column?: string | undefined; restored?: boolean } = {},
  ) => {
    keepFocus.current = scrollRef.current !== null && focusWithin(scrollRef.current);
    pendingRestore.current = null;
    const gone = new Set(removed);
    if (editingCell !== null && gone.has(editingCell.rowId)) closeEditor();
    awaitedCell.current = null;
    // With pages, the page a new row is on is only known once it is rendered, too.
    if ((restored || page !== null) && shown.length > 0) {
      if (!restored) heldRows.hold(shown);
      filledData.add(nextData);
      pendingRestore.current = { rowIds: new Set(shown), column, focus };
      return;
    }
    if (shown.length > 0) heldRows.hold(shown);
    let target: CellAddress | null = null;
    if (shown[0] !== undefined && column !== undefined) {
      target = { rowId: shown[0], columnId: column };
    } else if (visibleActiveCell !== null && gone.has(visibleActiveCell.rowId)) {
      const rowId = neighbourRow(focusOrders.rowIds, visibleActiveCell.rowId, gone);
      if (rowId !== null) target = { rowId, columnId: visibleActiveCell.columnId };
    } else if (pendingFocus.current !== null && gone.has(pendingFocus.current.rowId)) {
      // Rows that were added and taken back in one event were never shown.
      pendingFocus.current = null;
      if (visibleActiveCell === null) clear();
      else activate(visibleActiveCell);
    }
    if (target === null) return;
    filledData.add(nextData);
    goToVisibleCell(target, { moveFocus: focus });
  };

  /** Rows an undo brought back or, with pages, that it changed or that are new. Where they stand is known once they are rendered. */
  const pendingRestore = useRef<{
    rowIds: ReadonlySet<string>;
    column: string | undefined;
    focus: boolean;
  } | null>(null);
  useLayoutEffect(() => {
    const pending = pendingRestore.current;
    if (pending === null) return;
    pendingRestore.current = null;
    const rowId =
      focusOrders.rowIds.find((id) => pending.rowIds.has(id)) ??
      (page === null ? undefined : allRows.find(({ id }) => pending.rowIds.has(id))?.id);
    if (rowId === undefined) {
      // A filter hides them, or the server did not send them.
      reportError(labels.server.changedElsewhere);
    } else if (pending.column !== undefined) {
      goToVisibleCell({ rowId, columnId: pending.column }, { moveFocus: pending.focus });
    }
  });

  /** Rows got their real IDs. Everything held by row ID follows, without moving anything. */
  const rowsRenamed = (ids: ReadonlyMap<string, string>, nextData: readonly unknown[]) => {
    const idOf = (id: string) => ids.get(id) ?? id;
    const renamed = <T extends { rowId: string }>(cell: T | null): T | null =>
      cell === null || !ids.has(cell.rowId) ? cell : { ...cell, rowId: idOf(cell.rowId) };
    rowKeys.rename(ids);
    heldRows.rename(ids);
    rowSelection.rename(ids);
    filledData.add(nextData);
    if (cellSelection.some((range) => ids.has(range.anchorRowId) || ids.has(range.focusRowId))) {
      setCellSelection((ranges) =>
        ranges.map((range) => ({
          ...range,
          anchorRowId: idOf(range.anchorRowId),
          focusRowId: idOf(range.focusRowId),
        })),
      );
    }
    const active = renamed(activeCell);
    if (active !== null && active !== activeCell) {
      skipScrollFor.current = active;
      activate(active);
    }
    setEditingCell(renamed);
    setDismissedCell(renamed);
    setRowMenuAt(
      (menu) =>
        menu && {
          ...menu,
          cell: { ...menu.cell, rowId: idOf(menu.cell.rowId) },
          rowIds: menu.rowIds.map(idOf),
        },
    );
  };

  const [rowMenuAt, setRowMenuAt] = useState<{
    cell: CellAddress;
    rowIds: string[];
    /** The rows are the ticked ones, which can stand anywhere, and not a block. */
    ticked: boolean;
    /** The cell shows an address that can be opened. */
    link: boolean;
    x: number;
    y: number;
  } | null>(null);
  // On in every editable grid; a read-only one has it when asked for.
  const hasRowMenu =
    rowMenu !== false &&
    (onDataChange !== undefined || (rowMenu !== undefined && rowMenu !== null));

  /**
   * Opens the row menu. On a ticked row it is for all ticked rows that are shown, and on another
   * one for the rows of the selected cells, or for just this row when its cell is not selected.
   */
  const openRowMenu = (address: CellAddress, at: { x: number; y: number }) => {
    const link = cellElement(address)?.querySelector("[data-gridly-address]") != null;
    if (selectableRows && rowSelection.isSelected(address.rowId)) {
      goToVisibleCell(address, { moveFocus: false });
      // Ticked rows a filter hides are left alone: nobody sees that they would change, too. Those
      // on other pages count: the menu says how many rows it is for.
      setRowMenuAt({
        cell: address,
        rowIds: allRows.map(({ id }) => id).filter(rowSelection.isSelected),
        ticked: true,
        link,
        ...at,
      });
      return;
    }
    const row = displayedRows.find((entry) => entry.id === address.rowId);
    const selected =
      row
        ?.getAllCells()
        .some((cell) => cell.column.id === address.columnId && cell.getIsSelected()) === true &&
      !refuseGaps();
    const selectedIds = new Set(selected === true ? table.getCellSelectionRowIds() : []);
    // The menu takes the focus, and gives it to the cell when it closes.
    if (selected !== true) goToVisibleCell(address, { moveFocus: false });
    setRowMenuAt({
      cell: address,
      rowIds:
        selected === true
          ? focusOrders.rowIds.filter((id) => selectedIds.has(id))
          : [address.rowId],
      ticked: false,
      link,
      ...at,
    });
  };

  const closeRowMenu = (returnFocus: boolean) => {
    const cell = rowMenuAt === null ? null : cellElement(rowMenuAt.cell);
    if (returnFocus && cell !== null) focusCell(cell);
    setRowMenuAt(null);
  };

  const runRowAction = (outcome: GridRowsOutcome | undefined) => {
    closeRowMenu(outcome?.status !== "applied");
    keepFocus.current = true;
    if (outcome?.status === "rejected") reportError(rejectMessage(outcome.reason, labels));
  };

  /** "Filter by" the clicked value, or "Clear filter"; nothing for a column without a filter. */
  const menuFilter = ({ rowId, columnId }: CellAddress) => {
    const column = columns.find((entry) => entry.id === columnId);
    const row = displayedRows.find((entry) => entry.id === rowId);
    if (column?.filterable !== true || row === undefined) return undefined;
    const set = (value: GridFilterCondition | undefined) =>
      setColumnFilters((filters) => withFilter(filters, columnId, value));
    if (columnFilters.some(({ id }) => id === columnId)) {
      return { value: null, onSelect: () => set(undefined) };
    }
    const value = row.getValue(columnId);
    if (isEmptyCell(value)) {
      return { value: labels.filter.emptyChoice, onSelect: () => set({ operator: "empty" }) };
    }
    const kind = filterKind(column, value);
    const text = cellTypeOf(column, value).toText(value, column);
    if (kind === "choice") {
      const values = (Array.isArray(value) ? value : [value]) as (string | number | boolean)[];
      const choices = filterChoices(column, data, labels, manualFiltering);
      const shown = values
        .map((item) => choices.find((choice) => choice.value === item)?.label ?? String(item))
        .join(", ");
      return { value: shown, onSelect: () => set({ operator: "anyOf", values }) };
    }
    // A number stays one, and a date matches its day.
    const wanted =
      kind === "number" && typeof value === "number"
        ? value
        : kind === "date"
          ? String(value).slice(0, 10)
          : String(value);
    return { value: text, onSelect: () => set({ operator: "equals", value: wanted }) };
  };

  const rowMenuFor = (menu: NonNullable<typeof rowMenuAt>): ReactNode => {
    const editable = onDataChange !== undefined;
    const rows = editable ? formState?.rows : undefined;
    /** Closes the menu first, so that the focus is back in the cell. */
    const then = (action: () => void) => () => {
      closeRowMenu(true);
      action();
    };
    const filter = menuFilter(menu.cell);
    return (
      <RowMenu
        at={menu}
        onOpenLink={
          menu.link
            ? then(() => {
                const cell = cellElement(menu.cell);
                if (cell !== null) openCellLink(cell);
              })
            : undefined
        }
        cells={{
          onCopy: then(() => copyCells()),
          onCopyHeaders: then(() => copyCells(true)),
          ...(editable && {
            edit: {
              disabled: !canClear(actionCells(), columns),
              onCut: then(cutCells),
              onPaste: then(() => void pasteFromClipboard()),
              onClear: then(clearCells),
            },
          }),
        }}
        filter={filter && { value: filter.value, onSelect: then(filter.onSelect) }}
        insert={
          rows?.create && {
            count: menu.rowIds.length,
            insertCount: menu.ticked ? 1 : menu.rowIds.length,
            addsAtEnd: rowWindow !== null,
            onInsert: (side) => {
              // Next to the clicked row: ticked rows say which rows, and not where.
              const rowIds = menu.ticked ? [menu.cell.rowId] : menu.rowIds;
              const first = rowIds[0];
              const last = rowIds.at(-1);
              if (first === undefined || last === undefined) return;
              const at =
                rowWindow !== null
                  ? undefined
                  : side === "above"
                    ? { before: first }
                    : { after: last };
              runRowAction(rows.insert(at, rowIds.length));
            },
            onDuplicate: () => runRowAction(rows.duplicate(menu.rowIds)),
          }
        }
        remove={
          rows && {
            count: menu.rowIds.length,
            onSelect: () => runRowAction(rows.remove(menu.rowIds)),
          }
        }
        extra={
          typeof rowMenu === "function"
            ? rowMenu({ rowIds: menu.rowIds, columnId: menu.cell.columnId }).map((item) => ({
                ...item,
                onSelect: then(item.onSelect),
              }))
            : []
        }
        onClose={closeRowMenu}
      />
    );
  };

  /** Undo or redo one step, then go to the top-left visible cell it changed. */
  const stepHistory = (direction: HistoryDirection): GridHistoryOutcome => {
    const rows = sourceIndex();
    noteRows(rows, history.peek(direction)?.changes.map(({ address }) => address) ?? []);
    const step = replayData(history, direction, rows, toCoreColumns(columns));
    // Skipped and dropped entries change what can be undone, too.
    formState?.historyChanged();
    if (step.status === "empty") return { status: "empty" };
    if (step.status === "conflict") {
      reportError(direction === "undo" ? labels.grid.undoConflict : labels.grid.redoConflict);
      return { status: "conflict" };
    }
    const nextData = step.data;
    if (step.touched !== null) recordEdit(rows, nextData, step.touched);
    proposeData(rows, nextData);
    const { insertedRows = [], deletedRows = [] } = step.transaction;
    if (insertedRows.length > 0 || deletedRows.length > 0) {
      const [shown, removed] =
        direction === "undo" ? [deletedRows, insertedRows] : [insertedRows, deletedRows];
      followRows(
        nextData,
        shown.map((row) => row.rowId),
        removed.map((row) => row.rowId),
        {
          // A button outside the grid keeps the focus, as for an undone cell edit.
          focus:
            scrollRef.current !== null &&
            (scrollRef.current === scrollRef.current.ownerDocument.activeElement ||
              (bodyRef.current !== null && focusWithin(bodyRef.current))),
          // What a discard dropped or brings back is not new: it takes its sorted place.
          restored: direction === "undo" || step.transaction.id === DISCARD_STEP,
          column: visibleActiveCell?.columnId ?? columnIds[0],
        },
      );
      return { status: "applied" };
    }
    const changedRows = new Set(step.transaction.changes.map(({ address }) => address.rowId));
    const changedColumns = new Set(step.transaction.changes.map(({ address }) => address.columnId));
    if (page !== null) {
      // The undone values can sort the rows onto other pages, so go there once they are rendered.
      filledData.add(nextData);
      pendingRestore.current = {
        rowIds: changedRows,
        column: focusOrders.columnIds.find((id) => changedColumns.has(id)),
        focus: bodyRef.current !== null && focusWithin(bodyRef.current),
      };
      return { status: "applied" };
    }
    const rowId = focusOrders.rowIds.find((id) => changedRows.has(id));
    const columnId = focusOrders.columnIds.find((id) => changedColumns.has(id));
    const origin = rowId !== undefined && columnId !== undefined ? { rowId, columnId } : null;
    if (rowWindow !== null && rowId === undefined) reportError(labels.server.changedElsewhere);
    setDismissedCell(null);
    finishClipboardEdit(origin);
    if (sameCell(origin, visibleActiveCell)) {
      const cell = origin === null ? null : cellElement(origin);
      if (cell !== null) revealCell(cell);
    }
    return { status: "applied" };
  };

  /** Set only when the form asked for rows to be added by a paste. */
  const pasteNewRows = () => {
    const rows = formState?.rows;
    if (rows?.create === undefined || !rows.pasteAdds) return undefined;
    const { create, identify } = rows;
    return {
      create: () => create() as TData,
      identify: (created: { row: TData; created: TData }[]) => {
        const result = identify(created);
        return result.ok
          ? { ok: true as const, rows: result.rows as NewRow<TData>[] }
          : { ok: false as const, error: rejectMessage(result.reason, labels) };
      },
    };
  };

  /**
   * Paste arrives as a `paste` event, so it needs no clipboard permission or
   * secure context. The Ctrl/Cmd+V keydown is left alone for the browser to fire it.
   */
  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    // Defensive: browsers do not fire `paste` mid-composition, and the inputs that
    // host composition are excluded below.
    if ((event.nativeEvent as unknown as { isComposing?: boolean }).isComposing) return;
    if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
    if (isTextInput(event.target)) return;
    if (event.target instanceof Element && event.target.closest("[data-gridly-editor]") !== null) {
      return;
    }
    const text = event.clipboardData?.getData("text/plain");
    event.preventDefault();
    if (text === undefined || text === "") {
      reportError(labels.grid.pasteFailed);
      return;
    }
    pasteText(text);
  };

  /** Pastes TSV text at the selection, however it was read from the clipboard. */
  const pasteText = (text: string) => {
    if (refuseGaps()) return;
    const anchor = selectionOrigin() ?? activeCell ?? firstCell;
    if (anchor === null) return;
    const anchorIndex = focusOrders.rowIds.indexOf(anchor.rowId);
    const lastLoaded =
      rowWindow === null || anchorIndex === -1 ? undefined : rowWindow.runOf(anchorIndex).last;
    /** Rows the paste reached on the pages after this one. */
    let elsewhere = 0;
    const result = pasteTsv({
      tsv: text,
      anchor,
      area: selectedArea(anchor),
      labels,
      // A block longer than the page goes on over the next pages.
      orders: {
        rowIds: page === null ? focusOrders.rowIds : allRows.map((row) => row.id),
        columnIds,
      },
      columns,
      displayedRows: allRows as unknown as SourceRow<TData>[],
      write: (edits, newRows = []) => {
        if (bounds !== null) {
          const shown = new Set(focusOrders.rowIds);
          const pageEnd = bounds.start + bounds.pageSize;
          elsewhere =
            new Set(edits.map((edit) => edit.rowId).filter((id) => !shown.has(id))).size +
            newRows.filter((_, index) => allRows.length + index >= pageEnd).length;
        }
        return writeEdits(edits, false, newRows);
      },
      policy,
      newRows: pasteNewRows(),
      // Past the very last row a paste clips or adds rows, as in any grid.
      lastRow:
        lastLoaded !== undefined && rowWindow?.positionOf(lastLoaded) !== rowWindow!.count - 1
          ? lastLoaded
          : undefined,
    });
    if (!result.ok) {
      reportError(result.error ?? labels.grid.pasteFailed);
      return;
    }
    finishClipboardEdit(anchor);
    if (elsewhere > 0) reportError(labels.pagination.pastedElsewhere(elsewhere));
  };

  /** For a paste that reads the clipboard itself, and so ends renders later. */
  const latestPaste = useRef(pasteText);
  latestPaste.current = pasteText;
  const pasteFromClipboard = async () => {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      reportError(labels.rows.pasteBlocked(keyHint("V")));
      return;
    }
    if (text === "") reportError(labels.grid.pasteFailed);
    else latestPaste.current(text);
  };

  /** Copy, cut and clear of `actionCells`: for the shortcuts and the right-click menu. */
  const copyCells = (headers = false) => {
    const cells = actionCells();
    if (cells.getSelectedCellCount() === 0 || refuseGaps()) return;
    copySelection(cells, columns, headers)
      .then((ok) => {
        if (!ok) reportError(labels.grid.copyFailed);
      })
      .catch(() => reportError(labels.grid.copyFailed));
  };

  const cutCells = () => {
    const cells = actionCells();
    if (cells.getSelectedCellCount() === 0 || refuseGaps()) return;
    const origin = actionOrigin();
    cutSelection(cells, columns, writeEdits, labels)
      .then((result) => {
        if (!result.ok) {
          reportError(result.error ?? labels.grid.cutFailed);
          return;
        }
        finishClipboardEdit(origin);
      })
      .catch(() => reportError(labels.grid.cutFailed));
  };

  const clearCells = () => {
    const cells = actionCells();
    if (cells.getSelectedCellCount() === 0 || refuseGaps()) return;
    const edits = clearEdits(cells, columns);
    if (edits.length === 0) {
      reportError(labels.grid.clearReadOnly);
      return;
    }
    // The same cells stay selected, unless clearing them can move their rows.
    const cleared = new Set(edits.map((edit) => edit.columnId));
    const rowsMayMove = movingState.some(({ id }) => cleared.has(id));
    const origin = actionOrigin();
    writeEdits(edits, !rowsMayMove);
    if (rowsMayMove) finishClipboardEdit(origin);
  };

  const activeRow = (): unknown =>
    displayedRows.find((row) => row.id === visibleActiveCell?.rowId)?.original;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const native = event.nativeEvent as KeyboardEvent;
    if (native.isComposing) return;
    // Handled by a control in a cell, or sent from a portal such as its menu.
    if (event.defaultPrevented) return;
    if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
    if (isTextInput(event.target)) return;
    if (event.target instanceof Element && event.target.closest("[data-gridly-editor]") !== null) {
      return;
    }
    if (
      event.key === " " &&
      event.shiftKey &&
      !(event.ctrlKey || event.metaKey || event.altKey) &&
      selectableRows &&
      visibleActiveCell !== null &&
      !isImeKey(native) &&
      bodyRef.current?.contains(event.target) === true &&
      !(event.target instanceof Element && isInteractiveTarget(event.target))
    ) {
      event.preventDefault();
      rowSelection.toggle(visibleActiveCell.rowId);
      return;
    }
    if (
      awaitedCell.current !== null &&
      (isImeKey(native) || isTextKey(event) || event.key === "F2" || event.key === " ")
    ) {
      // The cell the user means is not there yet; the active one is somewhere else.
      event.preventDefault();
      reportError(labels.server.notLoaded);
      return;
    }
    // Typing on a cell opens its editor. The key is not cancelled: the browser
    // delivers it, or the IME composition it starts, to the editor that now has
    // focus, which is why the editor must be mounted before this handler returns.
    if (isImeKey(native) || isTextKey(event)) {
      const column =
        visibleActiveCell === null
          ? undefined
          : columns.find((entry) => entry.id === visibleActiveCell.columnId);
      // A checkbox toggles with Space and a native select has no text to type into:
      // both fall through to the shortcuts below.
      const typesText =
        isEditableColumn(column) &&
        isCellEditable(column, activeRow()) &&
        cellTypeOf(column).opensByTyping(column);
      const onControl = event.target instanceof Element && isInteractiveTarget(event.target);
      if (
        typesText &&
        !onControl &&
        visibleActiveCell !== null &&
        editingCell === null &&
        bodyRef.current?.contains(event.target) === true
      ) {
        flushSync(() => openEditor(visibleActiveCell, { replace: true }));
        return;
      }
      if (isImeKey(native)) return;
    }
    if (hasRowMenu && isMenuKey(event) && visibleActiveCell !== null) {
      if (bodyRef.current?.contains(event.target) !== true) return;
      const cell = cellElement(visibleActiveCell);
      if (cell === null) return;
      event.preventDefault();
      revealCell(cell);
      const { left, bottom } = cell.getBoundingClientRect();
      openRowMenu(visibleActiveCell, { x: left, y: bottom });
      return;
    }
    // Caps Lock reports "C"; Ctrl+Shift+C/V stay with the browser.
    const shortcut =
      (event.ctrlKey || event.metaKey) && !event.shiftKey ? event.key.toLowerCase() : undefined;
    if (findEnabled && isFindShortcut(event)) {
      event.preventDefault();
      find.open();
      return;
    }
    const historyStep = historyShortcut(event);
    if (historyStep !== undefined && onDataChange !== undefined) {
      event.preventDefault();
      stepHistory(historyStep);
      return;
    }
    if (shortcut === "c" || shortcut === "x") {
      event.preventDefault();
      if (shortcut === "c") copyCells();
      else cutCells();
      return;
    }
    const lastRowId = focusOrders.rowIds.at(-1);
    const lastColumnId = focusOrders.columnIds.at(-1);
    if (shortcut === "a" && !event.altKey) {
      if (firstCell === null || lastRowId === undefined || lastColumnId === undefined) return;
      event.preventDefault();
      if (rowWindow !== null && !rowWindow.complete) {
        const { rowIds } = focusOrders;
        const { first, last } = rowWindow.runOf(
          Math.max(0, rowIds.indexOf(visibleActiveCell?.rowId ?? "")),
        );
        setCellSelection([
          {
            anchorRowId: rowIds[first] ?? firstCell.rowId,
            anchorColumnId: firstCell.columnId,
            focusRowId: rowIds[last] ?? lastRowId,
            focusColumnId: lastColumnId,
          },
        ]);
        reportError(labels.server.selectedLoaded(last - first + 1));
        return;
      }
      setCellSelection([
        {
          anchorRowId: firstCell.rowId,
          anchorColumnId: firstCell.columnId,
          focusRowId: lastRowId,
          focusColumnId: lastColumnId,
        },
      ]);
      return;
    }
    if ((event.key === "Delete" || event.key === "Backspace") && onDataChange !== undefined) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (bodyRef.current?.contains(event.target) !== true) return;
      if (event.target instanceof Element && isInteractiveTarget(event.target)) return;
      if (actionCells().getSelectedCellCount() === 0) return;
      event.preventDefault();
      clearCells();
      return;
    }
    // As in a spreadsheet, Tab goes from cell to cell. After Escape no cell is active,
    // so the next Tab is the browser's and leaves the table.
    if (
      event.key === "Tab" &&
      !(event.ctrlKey || event.metaKey || event.altKey) &&
      visibleActiveCell !== null &&
      event.target instanceof Element &&
      event.target === cellElement(visibleActiveCell)
    ) {
      // A control that a cell renderer put in the cell keeps its own Tab stop.
      if (!event.shiftKey && hasTabStop(event.target)) return;
      if (navigateByTab(visibleActiveCell, event.shiftKey)) event.preventDefault();
      return;
    }
    const jump = focusJump(event);
    if (jump !== undefined) {
      event.preventDefault();
      if (event.shiftKey) extendByKey(jump);
      else navigate(jump);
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
      if (event.key === "Enter") {
        if (event.target instanceof Element && isInteractiveTarget(event.target)) return;
        event.preventDefault();
        navigate("up");
        return;
      }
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
      if (isLinkGesture(event) && openCellLink(event.target)) return;
      navigate("down");
      return;
    }
    if (event.key === "F2") {
      if (visibleActiveCell === null) return;
      event.preventDefault();
      openEditor(visibleActiveCell);
      return;
    }
    if (event.key === " ") {
      if (visibleActiveCell === null) return;
      if (event.target instanceof Element && isInteractiveTarget(event.target)) return;
      if (bodyRef.current?.contains(event.target) !== true) return;
      // On a cell, Space never scrolls the page, whether or not it toggles.
      event.preventDefault();
      // Space on a checkbox cell toggles it without opening the editor.
      toggleCheckbox(visibleActiveCell);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      awaitedCell.current = null;
      setDismissedCell(visibleActiveCell);
      clear();
      table.resetCellSelection(true);
      return;
    }
  };

  /** Flips a built-in checkbox cell through the same write as the editor; false when it is not one. */
  const toggleCheckbox = (address: { rowId: string; columnId: string }): boolean => {
    const column = columns.find((entry) => entry.id === address.columnId);
    if (column === undefined || column.renderEditor) return false;
    if (!cellTypeOf(column).togglesWithSpace) return false;
    const row = displayedRows.find((entry) => entry.id === address.rowId);
    if (!row || !isCellEditable(column, row.original)) return false;
    const current = (row.original as Record<string, unknown>)[column.accessorKey ?? column.id];
    const prepared = prepareCellValue(
      column,
      policy.kindValue(address.rowId, address.columnId, current),
      current !== true,
      undefined,
      row.original,
      labels.cells,
    );
    // Like paste, an invalid value is written and the form reports it.
    writeEdits([{ ...address, value: prepared.value }]);
    return true;
  };

  /** Where the Enter or Tab that ends an edit goes next. */
  const pendingMove = useRef<{ to: FocusDirection; blurred: boolean } | null>(null);

  /**
   * Enter goes down and Tab right, and up and left with Shift. Tab goes on to the next row
   * after the last column. The editors save as they
   * always did; this only remembers the way, before the editor sees the key.
   */
  const moveFromEditor = (event: React.KeyboardEvent) => {
    const native = event.nativeEvent as KeyboardEvent;
    if (isImeKey(native)) return;
    pendingMove.current = null;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Enter") {
      // Shift+Enter is a new line in a long text.
      if (event.shiftKey && (event.target as Element).tagName === "TEXTAREA") return;
      pendingMove.current = { to: event.shiftKey ? "up" : "down", blurred: false };
    } else if (event.key === "Tab") {
      // Leaving the field is what saves it, also an invalid value, and keeps the focus
      // from going where Tab would take it, which at the last column is out of the table.
      pendingMove.current = { to: event.shiftKey ? "left" : "right", blurred: true };
      // The browser's date field has a Tab stop for each of its parts. It goes through
      // them itself, and the Tab that leaves the last one is what saves.
      const field = event.target as HTMLInputElement;
      if (field.type === "date" || field.type === "datetime-local") return;
      event.preventDefault();
      field.blur();
    }
  };

  const openEditor = (
    address: { rowId: string; columnId: string },
    { replace = false }: { replace?: boolean } = {},
  ) => {
    const column = columns.find((entry) => entry.id === address.columnId);
    const row = displayedRows.find((entry) => entry.id === address.rowId);
    if (!isCellEditable(column, row?.original)) return;
    editorHasFocus.current = false;
    pendingMove.current = null;
    setEditorReplaces(replace);
    setEditorError(null);
    setEditingHeight(cellElement(address)?.getBoundingClientRect().height || undefined);
    setEditingCell(address);
  };

  /** True when a key took the active cell on from the edited one. */
  const closeEditor = (): boolean => {
    const move = pendingMove.current;
    pendingMove.current = null;
    let moved = false;
    // A select editor can commit and then cancel as its menu closes; the second
    // call must not undo the focus return of the first. A click elsewhere is not a move,
    // whatever key came before it.
    if (editingCell !== null && (editorHasFocus.current || move?.blurred === true)) {
      returnFocusTo.current = editingCell;
      if (move !== null) {
        // Found before the save, which can sort or filter the edited row away.
        const next =
          (move.to === "left" || move.to === "right"
            ? tabTarget(editingCell, move.to === "left")
            : target(editingCell, move.to)) ?? editingCell;
        returnFocusTo.current = next;
        setDismissedCell(null);
        skipScrollFor.current = null;
        selectOnly(next);
        activate(next);
        moved = true;
      }
    }
    editorHasFocus.current = false;
    setEditorError(null);
    setEditingCell(null);
    return moved;
  };

  const commitEditor = (address: { rowId: string; columnId: string }, value: unknown) => {
    const moved = closeEditor();
    writeEdits([{ ...address, value }], moved);
  };

  const commitCustomEditor = (address: { rowId: string; columnId: string }, value: unknown) => {
    const column = columns.find((entry) => entry.id === address.columnId);
    if (!column) return;
    const row = displayedRows.find((entry) => entry.id === address.rowId);
    if (!row) return;
    const field = column.accessorKey ?? column.id;
    const initialValue = (row.original as Record<string, unknown>)[field];
    const prepared = prepareCellValue(
      column,
      policy.kindValue(address.rowId, address.columnId, initialValue),
      value,
      undefined,
      row.original,
      labels.cells,
    );
    if (!prepared.ok) {
      setEditorError(prepared.message);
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
      ? {
          container: scrollRef.current,
          header: headerRef.current,
          body: bodyRef.current,
          footer: footerRef.current,
          barHeight: find.measure(),
        }
      : null;
  /**
   * While a selection is dragged over rows that are not loaded, it reaches up to them: scrolling
   * can pass the last loaded rows in one step, and they would be left out by chance.
   */
  const lastRowTowards = useRef<(position: number) => number | undefined>(() => undefined);
  lastRowTowards.current = (position) => {
    const anchor = focusOrders.rowIds.indexOf(latestSelection.current.at(-1)?.anchorRowId ?? "");
    if (rowWindow === null || anchor === -1) return undefined;
    const { first, last } = rowWindow.runOf(anchor);
    return position > rowWindow.positionOf(anchor) ? last : first;
  };
  const selectionElements = () => {
    const elements = dragElements();
    const rowIndexAt = (position: number) => lastRowTowards.current(position);
    return elements && { ...elements, rowIndexAt };
  };
  const dragCancelledBy = [data, sorting, columnFilters, columnPinning, columnKey, shownPage];
  const fillDrag = useFillDrag(dragElements, dragCancelledBy);
  // Rows that load on the way do not end a selection, and do not matter to a column.
  const dragOverLoading = [rowWindow === null ? data : null, ...dragCancelledBy.slice(1)];
  const startSelectionScroll = useSelectionScroll(selectionElements, dragOverLoading);
  const columnDrag = useColumnDrag(dragElements, dragOverLoading);
  const startResize = useColumnResize();
  const touch = useTouchCells<CellAddress>(selectionElements, dragCancelledBy, {
    onSelect: (address) => {
      revealSelectionEdge.current = false;
      setDismissedCell(null);
      skipScrollFor.current = address;
      selectOnly(address);
      activate(address);
    },
    onExtend: (cell) => extendSelectionTo(cell),
    sameCell,
    activeCell,
  });
  const [resizingColumnId, setResizingColumnId] = useState<string | null>(null);

  const shownColumns = columnIds.map((id) => columns.find((column) => column.id === id));
  const hasGroups = shownColumns.some((column) => column?.group);
  const hasSummary = shownColumns.some((column) => column?.summary !== undefined);

  /** From the top of the column headers to the last row or the bottom of the grid. */
  const [viewHeight, setViewHeight] = useState(0);
  const [viewWidth, setViewWidth] = useState(0);
  // Every render, since rows, filters and the scrollbar all change it. The
  // virtualizer renders again when the grid itself gets another size.
  useLayoutEffect(() => {
    setViewHeight(
      Math.min(
        scrollRef.current?.clientHeight ?? 0,
        headerRef.current?.closest("table")?.offsetHeight ?? 0,
        // The lines start at the column headers, below the row with the groups.
      ) - (hasGroups ? (headerRef.current?.rows[0]?.offsetHeight ?? 0) : 0),
    );
    setViewWidth(scrollRef.current?.clientWidth ?? 0);
  });
  const hasScrollingColumn = layout.columns.some((column) => column.pinned === null);

  // Columns outside the view are not mounted; keyboard, selection, clipboard and fill work on
  // data, so only what the user holds on to has to stay: the tab stop, an open editor or menu,
  // the selection corner and a column being resized or dragged.
  const columnWindow = useColumnWindow({
    enabled: columnsVirtualized,
    scrollRef,
    layout,
    overscan: columnOverscan,
    keepColumnIds: [
      tabStop?.columnId,
      editingCell?.columnId,
      dismissedCell?.columnId,
      cellSelection.at(-1)?.focusColumnId,
      menuColumnId,
      resizingColumnId,
      columnDrag.drag?.columnId,
    ],
  });
  const mountedColumns = columnWindow.enabled ? columnWindow.slots : null;

  /** Scrolls sideways to a column that may not be mounted. */
  const scrollToColumn = (columnId: string) => {
    const container = scrollRef.current;
    if (container === null) return;
    container.scrollLeft = scrollLeftForColumn(layout, columnId, container);
  };

  /** Moves the free corner of the range being dragged; its anchor may be unmounted by now. */
  const extendSelectionTo = ({ rowIndex, columnIndex }: CellPosition) => {
    const focusRowId = focusOrders.rowIds[rowIndex];
    const focusColumnId = focusOrders.columnIds[columnIndex];
    const range = latestSelection.current.at(-1);
    if (focusRowId === undefined || focusColumnId === undefined || range === undefined) return;
    if (range.focusRowId === focusRowId && range.focusColumnId === focusColumnId) return;
    setCellSelection((ranges) => [...ranges.slice(0, -1), { ...range, focusRowId, focusColumnId }]);
  };

  /** A drag outlives the render it started in, and rows can load meanwhile. */
  const extendDrag = useRef(extendSelectionTo);
  extendDrag.current = extendSelectionTo;

  const find = useFind({
    rows: allRows,
    columnIds,
    columns,
    activeCell: visibleActiveCell,
    goTo: (address) => goToVisibleCell(address, { moveFocus: false }),
    focusCells: () => {
      const cell = tabStop === null ? null : cellElement(tabStop);
      if (cell !== null) revealCell(cell);
      focusTabStop();
    },
    write:
      onDataChange === undefined
        ? undefined
        : (edits) => {
            const edited = new Set(edits.map((edit) => edit.columnId));
            const rowsMayMove = movingState.some(({ id }) => edited.has(id));
            const range = cellSelection[0];
            const oneCell =
              cellSelection.length === 1 &&
              range?.anchorRowId === range?.focusRowId &&
              range?.anchorColumnId === range?.focusColumnId;
            // A larger range would cover other cells once its rows have moved.
            return writeEdits(edits, oneCell || !rowsMayMove);
          },
    stepHistory: onDataChange === undefined ? undefined : stepHistory,
    policy,
    labels,
    partial: rowWindow?.complete === false,
  });

  /** The range the fill handle belongs to; null when there is nothing to fill from. */
  const fillSource = ((): RangeBounds | null => {
    // Without a selection the handle is on the active cell, as after an edit.
    const range =
      table.getSelectedCellCount() === 0 && visibleActiveCell !== null
        ? {
            anchorRowId: visibleActiveCell.rowId,
            anchorColumnId: visibleActiveCell.columnId,
            focusRowId: visibleActiveCell.rowId,
            focusColumnId: visibleActiveCell.columnId,
          }
        : cellSelection[0];
    if (onDataChange === undefined || editingCell !== null) return null;
    if (
      range === undefined ||
      cellSelection.length > 1 ||
      cellSelection[0]?.operation === "exclude"
    ) {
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
      .some((id) => isEditableColumn(columns.find((column) => column.id === id)));
    return editable ? bounds : null;
  })();

  const fillRange = (source: RangeBounds, target: RangeBounds, switched: boolean) => {
    const from = Math.min(source.minRowIndex, target.minRowIndex);
    const to = Math.max(source.maxRowIndex, target.maxRowIndex);
    if (rowWindow?.isWhole(from, to) === false) {
      reportError(labels.server.notLoaded);
      return;
    }
    const filledColumns = columnIds.slice(target.minColumnIndex, target.maxColumnIndex + 1);
    // New values in a sorted or filtered column can move rows, and the range
    // between the old corners would then cover other cells.
    const rowsMayMove = movingState.some(({ id }) => filledColumns.includes(id));
    const result = fillCells({
      source,
      target,
      columnIds,
      columns,
      displayedRows: displayedRows as unknown as SourceRow<TData>[],
      write: (edits) => writeEdits(edits, !rowsMayMove),
      policy,
      switched,
      labels,
    });
    if (!result.ok) {
      reportError(result.error ?? labels.grid.fillFailed);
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

  const resetWidth = (columnId: string) =>
    setColumnSizing((sizes) =>
      Object.fromEntries(Object.entries(sizes).filter(([id]) => id !== columnId)),
    );
  const setWidth = (columnId: string, width: number) => {
    const column = columns.find((entry) => entry.id === columnId);
    setColumnSizing((sizes) => ({ ...sizes, [columnId]: clampWidth(width, column) }));
  };

  const headerCell = (columnId: string): HTMLElement | null =>
    Array.from(headerRef.current?.querySelectorAll<HTMLElement>("th[data-column-id]") ?? []).find(
      (cell) => cell.dataset.columnId === columnId,
    ) ?? null;

  /** Makes a column as wide as its header and content, within its own limits. */
  const fitColumn = (columnId: string) => {
    const container = scrollRef.current;
    const column = columns.find((entry) => entry.id === columnId);
    const index = columnIds.indexOf(columnId);
    if (container === null || column === undefined || index === -1) return;
    const field = column.accessorKey ?? column.id;
    const mounted = Array.from(bodyRef.current?.rows ?? []).flatMap((row) => {
      const id = displayedRows[Number(row.dataset.index ?? -1)]?.id;
      const cell = id === undefined ? null : cellElement({ rowId: id, columnId });
      // An editor fills its cell, whatever that cell held.
      return cell === null || cell.classList.contains("gridly-cell-editing") ? [] : [cell];
    });
    const total = footerRef.current?.querySelector<HTMLElement>(`[data-column-index="${index}"]`);
    const texts = longestTexts(allRows.length, (rowIndex) => {
      const row = allRows[rowIndex];
      if (row === undefined) return null;
      const value = (row.original as Record<string, unknown>)[field];
      if (column.cell === undefined) return builtInContent(column, value, labels);
      return column.cell({
        value,
        row: row.original as TData,
        rowId: row.id,
        columnId,
        column,
        isActive: false,
        isSelected: false,
      });
    });
    const cells = [headerCell(columnId), ...mounted, total].filter((cell) => cell != null);
    const width = contentWidth(container, cells, texts);
    if (width !== null) setWidth(columnId, width);
  };

  /** Columns on the same side as this one. A move never pins or unpins a column. */
  const columnGroup = (columnId: string): string[] => {
    const pinned = layout.columns.find((entry) => entry.id === columnId)?.pinned ?? null;
    return layout.columns.filter((entry) => entry.pinned === pinned).map((entry) => entry.id);
  };

  /** Gives a column the place of another one in its group. */
  const placeColumn = (columnId: string, targetId: string) => {
    const side = layout.columns.find((entry) => entry.id === columnId)?.pinned ?? null;
    if (side === null) {
      setColumnOrder((order) => moveColumn(fullColumnOrder(order, columns), columnId, targetId));
      return;
    }
    setColumnPinning((pinning) => ({
      ...pinning,
      [side]: moveColumn(pinning[side], columnId, targetId),
    }));
  };

  /** Column moved from its menu, which has to stay in view. */
  const revealColumn = useRef<string | null>(null);
  useLayoutEffect(() => {
    const columnId = revealColumn.current;
    revealColumn.current = null;
    if (columnId === null || scrollRef.current === null) return;
    const cell = headerCell(columnId);
    if (cell === null) scrollToColumn(columnId);
    else scrollColumnIntoView(scrollRef.current, cell, layout.pinnedWidth);
  }, [columnKey]);

  const menuButton = (columnId: string): HTMLElement | null =>
    Array.from(headerRef.current?.querySelectorAll<HTMLElement>("[data-column-menu]") ?? []).find(
      (button) => button.dataset.columnMenu === columnId,
    ) ?? null;

  /** Column whose menu closed and gives focus back to its button. */
  const focusMenuButton = useRef<string | null>(null);
  useLayoutEffect(() => {
    const columnId = focusMenuButton.current;
    focusMenuButton.current = null;
    // Runs after the render, because pinning moves the button somewhere else.
    if (columnId !== null) menuButton(columnId)?.focus();
  }, [menuColumnId]);

  /** The shown column next to this one, which takes the menu focus when this one hides. */
  const neighbor = (columnId: string): string | null => {
    const index = columnIds.indexOf(columnId);
    return columnIds[index + 1] ?? columnIds[index - 1] ?? null;
  };

  /** Values for the checklist of the open menu; stable while the data and the menu are. */
  const menuChoices = useCallback(() => {
    const column = columns.find((entry) => entry.id === menuColumnId);
    return column === undefined ? [] : filterChoices(column, data, labels, manualFiltering);
  }, [data, columns, labels, menuColumnId, manualFiltering]);
  /** The last value seen per field: a server's filter can leave no row to tell the kind by. */
  const samples = useRef(new Map<unknown, unknown>());

  /** Every column with its checkbox; `menuColumn` is the one whose menu shows the list. */
  const columnList = (menuColumn?: string) => ({
    items: columns.map((entry) => ({
      id: entry.id,
      name: columnName(entry.header, entry.id),
      visible: columnIds.includes(entry.id),
      // Only hiding is refused: a column that is already hidden can always come back.
      disabled:
        columnIds.includes(entry.id) && (entry.hideable === false || columnIds.length === 1),
    })),
    onToggle: (id: string, visible: boolean) => {
      if (!visible && id === menuColumn) {
        focusMenuButton.current = neighbor(id);
        setMenuColumnId(null);
      }
      setColumnVisibility((hidden) => ({ ...hidden, [id]: visible }));
    },
    onShowAll: () =>
      setColumnVisibility((hidden) => ({
        ...hidden,
        ...Object.fromEntries(
          columns.filter(({ id }) => hidden[id] === false).map(({ id }) => [id, true]),
        ),
      })),
  });

  const columnMenu = (columnId: string): ReactNode => {
    const column = columns.find((entry) => entry.id === columnId);
    const tableColumn = table.getColumn(columnId);
    const menuLayout = layout.columns.find((entry) => entry.id === columnId);
    if (!column || !tableColumn || !menuLayout) return null;
    const group = columnGroup(columnId);
    const groupIndex = group.indexOf(columnId);
    const field = String(column.accessorKey ?? column.id) as keyof TData;
    // The first filled row speaks for the column.
    const found = data.find((row) => row[field] != null)?.[field];
    if (manualFiltering && found != null) samples.current.set(field, found);
    const sampleValue = found ?? samples.current.get(field);
    const kind = filterKind(column, sampleValue);
    // Without a list of values there is nothing to check; the loaded rows would only show some.
    const noChoices =
      manualFiltering && kind === "choice" && menuChoices().every(({ value }) => value === null);
    const sample = typeof sampleValue;
    const sortIndex = sorting.findIndex(({ id }) => id === columnId);
    const sortValue = tableColumn.getIsSorted() || null;
    const otherSorts = sorting.filter(({ id }) => id !== columnId);
    return (
      <ColumnMenu
        key={columnId}
        name={columnName(column.header, columnId)}
        getAnchor={() => menuButton(columnId)}
        onClose={(returnFocus) => {
          if (returnFocus) focusMenuButton.current = columnId;
          setMenuColumnId(null);
        }}
        position={{
          place: columnIds.indexOf(columnId) + 1,
          count: columnIds.length,
        }}
        {...(column.sortable !== false && {
          sort: {
            // With several sorted columns, `multi` shows this one's part instead.
            value: otherSorts.length === 0 ? sortValue : null,
            kind: sample === "string" ? "text" : sample === "number" ? "number" : "other",
            onChange: (value) =>
              setSorting(value === null ? [] : [{ id: columnId, desc: value === "desc" }]),
            ...(otherSorts.length > 0 && {
              multi: {
                value: sortValue,
                place: sortIndex === -1 ? null : sortIndex + 1,
                count: sorting.length,
                onChange: (value) =>
                  setSorting((sorts) => {
                    if (value === null) return sorts.filter(({ id }) => id !== columnId);
                    const next = { id: columnId, desc: value === "desc" };
                    return sorts.some(({ id }) => id === columnId)
                      ? sorts.map((sort) => (sort.id === columnId ? next : sort))
                      : [...sorts, next];
                  }),
              },
            }),
          },
        })}
        {...(column.filterable === true && {
          filter: {
            kind: noChoices ? "text" : kind,
            column,
            value: columnFilters.find(({ id }) => id === columnId)?.value,
            onChange: (value) =>
              setColumnFilters((filters) => withFilter(filters, columnId, value)),
            getChoices: menuChoices,
          },
        })}
        {...(column.pinnable !== false && {
          pin: {
            value: menuLayout.pinned,
            onChange: (side) => setColumnPinning((pinning) => pinColumn(pinning, columnId, side)),
          },
        })}
        {...(column.reorderable !== false && {
          move: {
            index: groupIndex,
            count: group.length,
            onMove: (step) => {
              const targetId = group[groupIndex + step];
              if (targetId === undefined) return;
              // A pinned column is always in view.
              if (menuLayout.pinned === null) revealColumn.current = columnId;
              placeColumn(columnId, targetId);
            },
          },
        })}
        {...(column.hideable !== false && {
          hide: {
            disabled: columnIds.length === 1,
            onHide: () => {
              // The menu's column goes away; its focus moves to the next column's button.
              focusMenuButton.current = neighbor(columnId);
              setMenuColumnId(null);
              setColumnVisibility((hidden) => ({ ...hidden, [columnId]: false }));
            },
          },
        })}
        columns={columnList(columnId)}
        {...(column.resizable !== false && {
          width: {
            value: menuLayout.width,
            onChange: (width) => setWidth(columnId, width),
            onReset: columnSizing[columnId] === undefined ? undefined : () => resetWidth(columnId),
            onFit: () => fitColumn(columnId),
          },
        })}
      />
    );
  };

  const headerRowCount = table.getHeaderGroups().length + (hasGroups ? 1 : 0);
  const noRows = rowWindow === null ? data.length === 0 : rowWindow.known && rowWindow.count === 0;
  // With filters the consumer applies, no rows can also mean that none passes them.
  const noMatches = noRows && manualFiltering && loading !== true && columnFilters.length > 0;
  const showSkeleton = rowWindow === null ? loading === true && noRows : !rowWindow.known;
  const showEmptyState =
    emptyState !== undefined && noRows && !noMatches && (rowWindow !== null || loading !== true);
  const showEmptyRow =
    (rowWindow === null ? data.length > 0 && displayedRows.length === 0 : noRows) || noMatches
      ? !showEmptyState
      : false;
  const slots = mountedColumns ?? allColumnSlots;
  /** Whether cells say which column they are in, because their position in the row does not. */
  const indexed = mountedColumns !== null || leadingColumns > 0;
  const bodyRowCount = showEmptyRow || showEmptyState ? 1 : (rowWindow?.count ?? allRows.length);
  /** Placeholder rows that fill the grid without making it scroll. */
  const skeletonCount = Math.max(
    1,
    Math.floor(
      (rowVirtualizer.scrollRect?.height || DEFAULT_HEIGHT) / rowHeight -
        headerRowCount -
        (hasSummary ? 1 : 0) -
        0.5,
    ),
  );
  const selectAll = selectableRows ? (
    <SelectAllCell
      shown={rowSelection.shown}
      rowSpan={headerRowCount}
      disabled={displayedRows.length === 0}
      inputRef={selectAllRef}
      label={page === null ? labels.rowSelection.selectAll : labels.pagination.selectPage}
      onToggle={rowSelection.toggleShown}
    />
  ) : null;

  const framed = toolbar !== false;
  const changePage = (next: Partial<GridPaginationState>) => {
    if (bounds === null) return;
    const pageSize = next.pageSize ?? bounds.pageSize;
    const wanted = pageBounds(
      { pageIndex: next.pageIndex ?? Math.floor(bounds.start / pageSize), pageSize },
      allRows.length,
    );
    if (wanted.pageIndex === bounds.pageIndex && wanted.pageSize === bounds.pageSize) return;
    setPaginationState({ pageIndex: wanted.pageIndex, pageSize: wanted.pageSize });
  };
  /** Cells with an error on other pages, in the order of the rows. */
  const errorsElsewhere =
    bounds === null
      ? []
      : (formState?.errorCells ?? [])
          .flatMap((cell) => {
            const place = rowPlaces().get(cell.rowId);
            return place === undefined || (place >= bounds.start && place < bounds.end)
              ? []
              : [{ rowId: cell.rowId, columnId: cell.columnId, place }];
          })
          .sort((a, b) => a.place - b.place);
  const pageContext: GridPaginationContext | null = bounds && {
    pageIndex: bounds.pageIndex,
    pageSize: bounds.pageSize,
    pageCount: bounds.pageCount,
    rowCount: allRows.length,
    errorCount: errorsElsewhere.length,
    setPagination: changePage,
  };
  const pager =
    pageContext === null || bounds === null ? null : renderPagination !== undefined ? (
      renderPagination(pageContext)
    ) : (
      <Pager
        pagination={pageContext}
        pageSizeOptions={pageSizeOptions}
        start={bounds.start}
        end={bounds.end}
        onNextError={() => {
          const next =
            errorsElsewhere.find(({ place }) => place >= bounds.end) ?? errorsElsewhere[0];
          if (next !== undefined) goToCell({ rowId: next.rowId, columnId: next.columnId });
        }}
        ticked={
          // Unless a bar above the grid counts them already.
          selectableRows && !framed && renderSelectionActions === undefined
            ? {
                count: rowSelection.selectedIds.length,
                onClear: () => {
                  rowSelection.clear();
                  // The button goes away.
                  selectAllRef.current?.focus({ preventScroll: true });
                },
              }
            : undefined
        }
        selectAll={
          selectableRows &&
          rowSelection.shown === "all" &&
          allRows.some(({ id }) => !rowSelection.isSelected(id))
            ? () => {
                rowSelection.add(allRows.map(({ id }) => id));
                // The button goes away.
                selectAllRef.current?.focus({ preventScroll: true });
              }
            : undefined
        }
      />
    );

  const shownIndex = dataIndex();
  const rootClasses = ["gridly-grid", framed ? undefined : className].filter(Boolean).join(" ");
  /** With a toolbar, a height such as "100%" is that of the toolbar and the grid together. */
  const fills = framed && typeof height === "string";

  const toolbarRows = onDataChange === undefined ? undefined : formState?.rows;
  const formBar = onDataChange === undefined ? undefined : formState?.bar;
  const builtInTool = (name: GridToolbarAction) => {
    const text = labels.toolbar;
    switch (name) {
      case "undo":
      case "redo":
        return (
          formBar && {
            label: text[name],
            icon: <Icon name={name} />,
            disabled: name === "undo" ? !formBar.canUndo : !formBar.canRedo,
            run: () => {
              stepHistory(name);
            },
          }
        );
      case "addRow":
        return (
          toolbarRows?.create && {
            label: text.addRow,
            icon: <Icon name="plus" />,
            run: () => {
              const outcome = toolbarRows.insert(undefined, 1);
              if (outcome.status === "rejected") {
                reportError(rejectMessage(outcome.reason, labels));
              }
            },
          }
        );
      case "find":
        return findEnabled
          ? { label: text.find, icon: <Icon name="search" />, run: () => find.open() }
          : undefined;
      case "columns":
        return columns.some((column) => column.hideable !== false)
          ? {
              label: text.columns,
              icon: <Icon name="columns" />,
              run: () => setColumnsOpen((open) => !open),
            }
          : undefined;
      case "exportCsv":
        return {
          label: text.exportCsv,
          icon: <Icon name="download" />,
          run: () => downloadCsv(exportCsv(data, columns, { columnVisibility: shownVisibility })),
        };
      case "discard":
      case "save":
        return formBar && { label: labels.form[name], run: () => {} };
    }
  };
  const ticked = selectableRows ? rowSelection.selectedIds : [];
  // As in the menu, rows a filter hides are left alone: nobody sees what happens to them.
  const tickedRows =
    ticked.length === 0 ? [] : allRows.filter(({ id }) => rowSelection.isSelected(id));
  const focusAfterTicked = () => {
    // Without rows there is nothing to select, and the checkbox is disabled.
    if (displayedRows.length === 0) focusTabStop();
    else selectAllRef.current?.focus({ preventScroll: true });
  };
  /** Runs a row action on the ticked rows that pass the filters, and unticks them. */
  const onTicked = (action: (rowIds: readonly string[]) => GridRowsOutcome) => () => {
    const rowIds = tickedRows.map(({ id }) => id);
    const outcome = action(rowIds);
    if (outcome.status === "rejected") reportError(rejectMessage(outcome.reason, labels));
    else rowSelection.remove(rowIds);
  };
  const copyTicked = () => {
    const rows = tickedRows as { id: string; original: TData; getValue: (id: string) => unknown }[];
    copySelection(blockOfCells(table as unknown as ClipboardTable, rows, columnIds), columns)
      .then((ok) => {
        if (!ok) reportError(labels.grid.copyFailed);
      })
      .catch(() => reportError(labels.grid.copyFailed));
  };
  /** The button the list of all columns belongs to. */
  const columnsButton = (): HTMLElement | null =>
    frameRef.current?.querySelector<HTMLElement>(
      '[data-gridly-tool="columns"], [data-gridly-tool="more"]',
    ) ?? null;

  const content = (
    <>
      {server !== undefined && server.view.failure !== null ? (
        <LoadFailure
          onRetry={() => {
            // The button goes away with the failure.
            const cell = tabStop === null ? null : cellElement(tabStop);
            if (cell !== null) focusCell(cell);
            server.retry();
          }}
        />
      ) : null}
      {/* Outside the scroll container, which would not clip it. */}
      {loading !== undefined ? (
        <span role="status" style={HIDDEN_STATUS}>
          {loading ? labels.view.loading : ""}
        </span>
      ) : null}
      <div
        ref={scrollRef}
        className={rootClasses}
        data-loading={loading === true ? "" : undefined}
        // Without a cell to focus, the grid itself is what Tab reaches: an undo can bring rows back.
        {...(tabStop === null && onDataChange !== undefined
          ? {
              tabIndex: 0,
              role: "group",
              "aria-label": ariaLabel,
              "aria-labelledby": ariaLabelledBy,
            }
          : {})}
        style={{
          ...(fills
            ? { flex: "1 1 0", minHeight: 0 }
            : { height: typeof height === "number" ? `${height}px` : height }),
          overflow: "auto",
          // The container has the pointer during a column drag, and so sets the cursor.
          ...(columnDrag.drag ? { cursor: "grabbing" } : {}),
        }}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        // Who scrolls away does not wait for that row any more.
        onWheel={
          rowWindow === null
            ? undefined
            : () => {
                awaitedCell.current = null;
              }
        }
        onBlur={handleBlur}
      >
        {find.bar}
        <table
          className="gridly-table"
          role="grid"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-multiselectable="true"
          aria-busy={loading === true ? true : undefined}
          style={{ tableLayout: "fixed", width: "100%", minWidth: layout.totalWidth }}
          // -1: not known yet.
          aria-rowcount={showSkeleton ? -1 : headerRowCount + bodyRowCount + (hasSummary ? 1 : 0)}
          aria-colcount={indexed ? columnIds.length + leadingColumns : undefined}
        >
          <colgroup>
            {leadingColumns > 0 ? <col style={{ width: SELECT_COLUMN_WIDTH }} /> : null}
            {(mountedColumns ?? allColumnSlots).map((slot) => {
              if (slot.kind === "gap") return <col key={slot.key} style={{ width: slot.width }} />;
              const column = layout.columns[slot.index];
              if (!column) return null;
              return (
                <col key={column.id} style={column.stretch ? undefined : { width: column.width }} />
              );
            })}
          </colgroup>
          <thead
            ref={headerRef}
            className="gridly-header"
            // Under the find bar, which stays in view too.
            style={find.height > 0 ? { top: find.height } : undefined}
          >
            {hasGroups ? (
              <HeaderGroupRow
                spans={headerGroupSpans(
                  slots,
                  layout.columns,
                  (id) => columns.find((column) => column.id === id)?.group,
                )}
                leadingCell={selectAll}
                leadingColumns={leadingColumns}
                pinnedLeft={layout.pinnedWidth.left}
                pinShadow={hasScrollingColumn}
              />
            ) : null}
            {table.getHeaderGroups().map((group, groupIndex) => (
              <tr
                key={group.id}
                role="row"
                aria-rowindex={groupIndex + (hasGroups ? 2 : 1)}
                className="gridly-header-row"
              >
                {hasGroups ? null : selectAll}
                {(mountedColumns ?? allColumnSlots).map((slot) => {
                  if (slot.kind === "gap") {
                    return (
                      <th
                        key={slot.key}
                        className="gridly-spacer"
                        aria-hidden="true"
                        style={{ padding: 0 }}
                      />
                    );
                  }
                  const header = group.headers[slot.index];
                  if (!header) return null;
                  const columnId = header.column.id;
                  const column = columns.find((entry) => entry.id === columnId);
                  const sortable = column?.sortable !== false;
                  const resizable = column?.resizable !== false;
                  const reorderable = column?.reorderable !== false;
                  const hasMenu =
                    sortable ||
                    resizable ||
                    reorderable ||
                    column?.pinnable !== false ||
                    column?.hideable !== false ||
                    column?.filterable;
                  const headerLayout = layout.columns.find((entry) => entry.id === columnId);
                  return (
                    <HeaderCell
                      key={header.id}
                      id={columnId}
                      header={column?.header}
                      icon={column?.icon}
                      layout={headerLayout}
                      columnIndex={indexed ? slot.index : undefined}
                      leadingColumns={leadingColumns}
                      sorted={header.column.getIsSorted()}
                      filtered={columnFilters.some(({ id }) => id === columnId)}
                      sortPlace={
                        sorting.length > 1 && header.column.getIsSorted() !== false
                          ? {
                              place: sorting.findIndex(({ id }) => id === columnId) + 1,
                              count: sorting.length,
                            }
                          : undefined
                      }
                      onSort={
                        sortable ? (add) => header.column.toggleSorting(undefined, add) : undefined
                      }
                      onToggleMenu={
                        hasMenu
                          ? () => setMenuColumnId(menuColumnId === columnId ? null : columnId)
                          : undefined
                      }
                      menuOpen={menuColumnId === columnId}
                      onUnpin={
                        column?.pinnable !== false
                          ? () => {
                              // The pin goes away; the menu button stays, and can pin again.
                              menuButton(columnId)?.focus({ preventScroll: true });
                              setColumnPinning((pinning) => pinColumn(pinning, columnId, null));
                            }
                          : undefined
                      }
                      viewHeight={viewHeight}
                      pinShadow={hasScrollingColumn && headerLayout?.pinEdge === true}
                      resizing={resizingColumnId === columnId}
                      dragging={columnDrag.drag?.columnId === columnId}
                      dropSide={
                        columnDrag.drag?.targetId === columnId ? columnDrag.drag.side : undefined
                      }
                      onDragStart={
                        reorderable
                          ? (event) =>
                              columnDrag.start(event, {
                                columnId,
                                group: columnGroup(columnId),
                                getCell: headerCell,
                                pinnedWidth: headerLayout?.pinned ? null : layout.pinnedWidth,
                                onDrop: (targetId) => placeColumn(columnId, targetId),
                              })
                          : undefined
                      }
                      onResizeStart={
                        resizable
                          ? (event, cell) => {
                              const before = columnSizing[columnId];
                              const started = startResize(event, {
                                width: cell.getBoundingClientRect().width,
                                direction: headerLayout?.pinned === "right" ? -1 : 1,
                                onResize: (width) => setWidth(columnId, width),
                                onCancel: () =>
                                  before === undefined
                                    ? resetWidth(columnId)
                                    : setWidth(columnId, before),
                                onEnd: () => setResizingColumnId(null),
                              });
                              if (started) setResizingColumnId(columnId);
                            }
                          : undefined
                      }
                      // Back to the column's own width, and from there to its content.
                      onResetWidth={() =>
                        columnSizing[columnId] === undefined
                          ? fitColumn(columnId)
                          : resetWidth(columnId)
                      }
                    />
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody ref={bodyRef}>
            {showSkeleton ? (
              <SkeletonRows
                count={skeletonCount}
                rowHeight={rowHeight}
                leadingColumns={leadingColumns}
                columns={slots.length}
              />
            ) : null}
            {showEmptyState ? (
              <EmptyStateRow
                rowIndex={headerRowCount + 1}
                colSpan={slots.length + leadingColumns}
                viewWidth={viewWidth}
              >
                {emptyState}
              </EmptyStateRow>
            ) : null}
            {showEmptyRow ? (
              <tr role="row" aria-rowindex={headerRowCount + 1} className="gridly-empty-row">
                <td
                  role="gridcell"
                  className="gridly-empty-cell"
                  colSpan={slots.length + leadingColumns}
                >
                  {labels.grid.noMatchingRows}
                </td>
              </tr>
            ) : null}
            {virtualItems.map((virtualItem, position) => {
              /** Among the loaded rows, while `virtualItem.index` counts the others too. */
              const rowIndex =
                rowWindow === null ? virtualItem.index : rowWindow.indexAt(virtualItem.index);
              const row = rowIndex === undefined ? undefined : displayedRows[rowIndex];
              // What acts on a row in view asks for it by ID.
              if (row !== undefined) shownIndex.note(row.index);
              // A pinned row can sit apart from the visible window, so there may
              // be a gap (and a spacer) before any row, not just the first.
              const gap = virtualItem.start - (virtualItems[position - 1]?.end ?? 0);
              const spacer =
                position === 0 || gap > 0 ? (
                  <tr className="gridly-spacer" style={{ height: `${gap}px` }} aria-hidden="true" />
                ) : null;
              if (row === undefined || rowIndex === undefined) {
                if (rowWindow === null) return null;
                return (
                  <Fragment key={virtualItem.index}>
                    {spacer}
                    <UnloadedRow
                      position={virtualItem.index}
                      rowHeight={virtualItem.size}
                      leadingColumns={leadingColumns}
                      columns={slots.length}
                    />
                  </Fragment>
                );
              }
              const rowElement = (
                <tr
                  key={rowKeys.keyOf(row.id)}
                  ref={rowVirtualizer.measureElement}
                  data-index={rowIndex}
                  data-position={rowWindow === null ? undefined : virtualItem.index}
                  role="row"
                  aria-rowindex={headerRowCount + pageStart + virtualItem.index + 1}
                  className={
                    selectableRows && rowSelection.isSelected(row.id)
                      ? "gridly-row gridly-row-selected"
                      : "gridly-row"
                  }
                  aria-selected={selectableRows ? rowSelection.isSelected(row.id) : undefined}
                  // Cells without text have no line of their own to hold the row open.
                  style={{ height: rowHeight }}
                >
                  {selectableRows ? (
                    <SelectRowCell
                      place={pageStart + virtualItem.index + 1}
                      selected={rowSelection.isSelected(row.id)}
                      onToggle={(extend) => rowSelection.toggle(row.id, extend)}
                    />
                  ) : null}
                  {(mountedColumns ?? allColumnSlots).map((slot) => {
                    if (slot.kind === "gap") {
                      return (
                        <td
                          key={slot.key}
                          className="gridly-spacer"
                          aria-hidden="true"
                          style={{ padding: 0 }}
                        />
                      );
                    }
                    const columnIndex = slot.index;
                    const columnId = columnIds[columnIndex];
                    const cell =
                      columnId === undefined ? undefined : row.getAllCellsByColumnId()[columnId];
                    if (!cell) return null;
                    const cellLayout = layout.columns[columnIndex];
                    const pinned = cellLayout?.pinned ?? undefined;
                    // What a message of this cell must stay clear of when it scrolls sideways.
                    const messageInset = pinned ? null : layout.pinnedWidth;
                    const pinProps = {
                      "data-pinned": pinned,
                      "data-pin-edge": cellLayout?.pinEdge ? pinned : undefined,
                      // Columns left out of the DOM make the position in the row useless as an index.
                      ...(indexed
                        ? {
                            "data-column-index": columnIndex,
                            "aria-colindex": columnIndex + leadingColumns + 1,
                          }
                        : {}),
                    };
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
                      const editingProps = {
                        ...pinProps,
                        ...editorFocusHandlers,
                        role: "gridcell",
                        className: [
                          "gridly-cell",
                          pinned && "gridly-cell-pinned",
                          "gridly-cell-editing",
                        ]
                          .filter(Boolean)
                          .join(" "),
                        style: {
                          position: "relative",
                          ...pinStyle(cellLayout),
                          // Above the pinned cells of the next rows, so its message is readable.
                          ...(pinned ? { zIndex: 3 } : {}),
                          height: editingHeight,
                          boxSizing: "border-box",
                          overflow: "visible",
                        } satisfies CSSProperties,
                      };
                      const initial = cell.getValue();
                      if (column?.renderEditor) {
                        return (
                          <td
                            key={`cell-${cell.column.id}`}
                            {...editingProps}
                            data-gridly-editor=""
                          >
                            <MessageInset.Provider value={messageInset}>
                              <div
                                className="gridly-editor-form"
                                data-gridly-editor=""
                                style={EDITOR_STYLE}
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
                                  <EditorError message={editorError} />
                                ) : null}
                              </div>
                            </MessageInset.Provider>
                          </td>
                        );
                      }
                      const kindValue = policy.kindValue(row.id, cell.column.id, initial);
                      return (
                        <td
                          key={`cell-${cell.column.id}`}
                          {...editingProps}
                          onKeyDownCapture={moveFromEditor}
                          // A Tab that stayed in the field, between parts of a date.
                          onKeyUpCapture={(event) => {
                            if (event.key === "Tab") pendingMove.current = null;
                          }}
                          // A choice picked with the pointer stays where it is.
                          onPointerDownCapture={() => {
                            pendingMove.current = null;
                          }}
                        >
                          <MessageInset.Provider value={messageInset}>
                            <CellEditor
                              column={column}
                              row={rowData}
                              initial={initial}
                              kindValue={kindValue}
                              commitOnBlur={formState !== undefined}
                              replace={editorReplaces}
                              onCommit={(value) =>
                                commitEditor({ rowId: row.id, columnId: cell.column.id }, value)
                              }
                              onCancel={closeEditor}
                            />
                          </MessageInset.Provider>
                        </td>
                      );
                    }
                    const changed = formState?.isChanged(row.id, cell.column.id) === true;
                    const cellError = formState?.errorOf(row.id, cell.column.id);
                    const pending = formState?.isPending(row.id, cell.column.id) === true;
                    const errorId =
                      cellError !== undefined && isActive
                        ? `${errorIdPrefix}-error-${rowIndex}-${columnIndex}`
                        : undefined;
                    const classes = [
                      "gridly-cell",
                      pinned ? "gridly-cell-pinned" : undefined,
                      changed ? "gridly-cell-changed" : undefined,
                      cellError !== undefined ? "gridly-cell-invalid" : undefined,
                      pending ? "gridly-cell-pending" : undefined,
                      find.isMatch(pageStart + rowIndex, columnIndex)
                        ? "gridly-cell-match"
                        : undefined,
                      isActive ? "gridly-cell-active" : undefined,
                      isSelected ? "gridly-cell-selected" : undefined,
                      inBounds(fillDrag.target, rowIndex, columnIndex)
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
                      : builtInContent(column, cell.getValue(), labels);
                    const address = { rowId: row.id, columnId: cell.column.id };
                    const hasFillHandle =
                      fillSource !== null &&
                      fillSource.maxRowIndex === rowIndex &&
                      fillSource.maxColumnIndex === columnIndex;
                    const startSelection = cell.getSelectionStartHandler();
                    return (
                      <td
                        key={`cell-${cell.column.id}`}
                        role="gridcell"
                        className={classes}
                        {...pinProps}
                        style={{
                          ...CELL_STYLE,
                          // The fill handle and the error message are positioned against their cell.
                          ...(hasFillHandle || errorId !== undefined
                            ? { position: "relative" }
                            : {}),
                          ...pinStyle(cellLayout),
                          // Above the pinned cells of the next rows, so its message is readable.
                          ...(errorId !== undefined
                            ? { overflow: "visible", ...(pinned ? { zIndex: 3 } : {}) }
                            : {}),
                        }}
                        tabIndex={sameCell(tabStop, address) ? 0 : -1}
                        aria-current={isActive ? "true" : undefined}
                        aria-selected={isSelected}
                        aria-invalid={cellError !== undefined ? true : undefined}
                        aria-describedby={errorId}
                        aria-busy={pending ? true : undefined}
                        onFocus={(event) => activateFromFocus(event, address)}
                        onMouseDown={(event) => {
                          revealSelectionEdge.current = false;
                          // The menu that follows selects the cell itself, or keeps the selection.
                          if (hasRowMenu && isMenuPress(event) && !hasOwnMenu(event.target)) {
                            event.preventDefault();
                            return;
                          }
                          startSelection(event);
                          startSelectionScroll(event, (reached) => extendDrag.current(reached));
                          activateFromPointer(event, address);
                        }}
                        onMouseEnter={cell.getSelectionExtendHandler()}
                        onPointerDown={(event) => touch.start(event, address)}
                        onClick={(event) => {
                          activateFromPointer(event, address);
                          if (touch.takeEditRequest(event.timeStamp) && !toggleCheckbox(address)) {
                            openEditor(address);
                          }
                        }}
                        onDoubleClick={() => openEditor(address)}
                        onContextMenu={(event) => {
                          // A long press that starts a selection must not open a menu.
                          if (touch.isSelecting()) event.preventDefault();
                          if (!hasRowMenu || event.defaultPrevented || touch.lastWasTouch()) return;
                          if (hasOwnMenu(event.target)) return;
                          if (!event.currentTarget.contains(event.target as Node)) return;
                          event.preventDefault();
                          openRowMenu(address, { x: event.clientX, y: event.clientY });
                        }}
                      >
                        {content}
                        {errorId !== undefined ? (
                          <MessageInset.Provider value={messageInset}>
                            <CellError id={errorId} message={cellError ?? ""} />
                          </MessageInset.Provider>
                        ) : null}
                        {hasFillHandle ? (
                          <span
                            className="gridly-fill-handle"
                            style={FILL_HANDLE_STYLE}
                            aria-hidden="true"
                            onPointerDown={(event) =>
                              fillDrag.start(event, fillSource, (target, switched) =>
                                fillRange(fillSource, target, switched),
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
                <Fragment key={rowKeys.keyOf(row.id)}>
                  {spacer}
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
          {hasSummary ? (
            <SummaryRow
              rows={allRows}
              columns={columns}
              slots={slots}
              layout={layout}
              leadingColumns={leadingColumns}
              rowIndex={headerRowCount + bodyRowCount + 1}
              blank={showSkeleton}
              partial={rowWindow?.complete === false}
              given={serverView?.totals}
              footerRef={footerRef}
            />
          ) : null}
        </table>
        {menuColumnId !== null ? columnMenu(menuColumnId) : null}
        {rowMenuAt !== null && hasRowMenu ? rowMenuFor(rowMenuAt) : null}
        {clipboardError !== null ? (
          <span
            role="alert"
            aria-live="polite"
            className="gridly-clipboard-error"
            style={rowWindow === null ? undefined : STICKY_MESSAGE}
          >
            {clipboardError}
          </span>
        ) : null}
      </div>
      {pager}
    </>
  );

  return (
    <LabelsContext.Provider value={labels}>
      {framed ? (
        <div
          ref={frameRef}
          className={["gridly-frame", className].filter(Boolean).join(" ")}
          style={{
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            ...(fills ? { height } : {}),
          }}
        >
          <Toolbar
            onHistoryKey={onDataChange === undefined ? undefined : stepHistory}
            {...resolveItems(toolbar === true ? ["default"] : toolbar, builtInTool)}
            form={formBar}
            ticked={
              selectableRows
                ? {
                    rowIds: ticked,
                    actionCount: tickedRows.length,
                    copy: copyTicked,
                    clear: rowSelection.clear,
                    onFocusLost: focusAfterTicked,
                    custom:
                      renderSelectionActions !== undefined && ticked.length > 0
                        ? renderSelectionActions({ rowIds: ticked, clear: rowSelection.clear })
                        : null,
                    duplicate:
                      renderSelectionActions === undefined && toolbarRows?.create
                        ? onTicked(toolbarRows.duplicate)
                        : undefined,
                    remove:
                      renderSelectionActions === undefined && toolbarRows
                        ? onTicked(toolbarRows.remove)
                        : undefined,
                  }
                : undefined
            }
          />
          {content}
          {columnsOpen ? (
            <ColumnMenu
              only="columns"
              name={labels.menu.allColumns}
              getAnchor={columnsButton}
              onClose={(returnFocus) => {
                if (returnFocus) columnsButton()?.focus();
                setColumnsOpen(false);
              }}
              position={{ place: 0, count: 0 }}
              columns={columnList()}
            />
          ) : null}
        </div>
      ) : (
        <>
          {selectableRows && renderSelectionActions !== undefined ? (
            <SelectionBar
              selection={{ rowIds: rowSelection.selectedIds, clear: rowSelection.clear }}
              render={renderSelectionActions}
              onFocusLost={focusAfterTicked}
            />
          ) : null}
          {content}
        </>
      )}
    </LabelsContext.Provider>
  );
}

function downloadCsv(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "export.csv";
  link.click();
  URL.revokeObjectURL(url);
}
