"use client";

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
import { cellTypeOf } from "../cellTypes/index.js";
import { builtInContent } from "./CellContent.js";
import {
  CELL_CHANGED,
  CELL_FILL_TARGET,
  CELL_MATCH,
  CELL_PENDING,
  CELL_SELECTED,
} from "./GridCell.js";
import { GridRow } from "./GridRow.js";
import type { CellShape, EditingCell, RowApi, RowShape } from "./rowTypes.js";
import { EmptyStateRow, SkeletonRows } from "./PlaceholderRows.js";
import { CellEditor } from "./CellEditor.js";
import { EDITOR_STYLE, EditorError, MessageInset } from "./EditorError.js";
import { isCellEditable, isEditableColumn } from "../columns/editable.js";
import { LabelsContext, mergeLabels, type GridLabelOverrides } from "../labels.js";
import { isImeKey, isTextKey } from "../editing/ime.js";
import { prepareCellValue, rejectsEmpty, type EditPolicy } from "../editing/cellValue.js";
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
  canClear,
  clearEdits,
  copySelection,
  cutSelection,
  type CellBlock,
} from "../clipboard/clipboard.js";
import { PasteBar, type PasteReport } from "./PasteBar.js";
import { pasteSteps, type PasteResult } from "../clipboard/paste.js";
import { BUSY_PASTE_FROM, BusyStatus, guard, useDelayed } from "./Busy.js";
import { ColumnMenu } from "../columns/ColumnMenu.js";
import { columnName, HeaderCell } from "../columns/HeaderCell.js";
import {
  COLUMN_VIRTUALIZATION_THRESHOLD,
  DEFAULT_COLUMN_OVERSCAN,
  columnSlots,
  scrollLeftForColumn,
} from "../columns/columnWindow.js";
import { useRowWindow } from "../virtual/useRowWindow.js";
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
import { SelectAllCell, SELECT_COLUMN_WIDTH } from "../rowSelection/SelectCells.js";
import { SelectionBar } from "../rowSelection/SelectionBar.js";
import { useRowSelection } from "../rowSelection/useRowSelection.js";
import { SummaryRow } from "../summary/SummaryRow.js";
import { Pager } from "../pagination/Pager.js";
import { pageBounds } from "../pagination/pageRows.js";
import { shownColumnIds } from "../columns/displayOrder.js";
import { createRowModel, readIds, SLICE_FROM } from "../rowModel/model.js";
import { useSlices } from "../rowModel/useSlices.js";
import {
  boundsBetween,
  cellCount,
  isSelectedAt,
  moveFocusCorner,
  pressCell,
  rangeAt,
  selectionBounds,
} from "../rowModel/selection.js";
import { sortsDescendingFirst, toggleSorting } from "../rowModel/sort.js";
import { sameValue, valueCache, valueReader } from "../rowModel/values.js";
import { firstShown, shownOf, viewIds, type RowView } from "../rowModel/view.js";
import { useColumnDrag } from "../columns/useColumnDrag.js";
import { useColumnResize } from "../columns/useColumnResize.js";
import { hasEffect, toCoreColumns, writeCells, type NewRow } from "../data/writeCells.js";
import { changedBetween, recordEdit, rowIndexOf, type RowIndex } from "../data/rowIndex.js";
import { useHeldRows } from "../rows/heldRows.js";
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
  stickyHeight,
} from "../focus/domFocus.js";
import { useActiveCell } from "../focus/useActiveCell.js";
import { historyShortcut } from "../state/historyShortcut.js";
import { useControllableState, type StateUpdater } from "../state/useControllableState.js";

/** What row selection reads of a grid without it. */
const NO_ROW_IDS: GridRowSelectionState = [];
const NO_INDEX = { identity: {}, indexOf: () => -1 };
const NO_VIEW = {
  count: 0,
  order: null,
  from: 0,
  idAt: () => undefined,
  positionOf: () => -1,
} as unknown as RowView;

/** Default estimated row height in pixels before measurement. */
const DEFAULT_ROW_HEIGHT = 35;

/** Default overscan rows rendered above and below the visible window. */
const DEFAULT_OVERSCAN = 5;

/** Default scroll container height in pixels; also the first-render window for a CSS-string height. */
const DEFAULT_HEIGHT = 400;

const NO_PINNING: GridColumnPinningState = { left: [], right: [] };

const DEFAULT_PAGE_SIZES: readonly number[] = [20, 50, 100];

const NO_ORDER: GridColumnOrderState = [];

const NO_HIDDEN: GridColumnVisibilityState = {};

const NO_PAGES: GridPaginationState = { pageIndex: 0, pageSize: 50 };

const NO_SIZES: GridColumnSizingState = {};

/** Above the pinned cells and the totals row, at the bottom of the view and not of all rows. */
const STICKY_MESSAGE: CSSProperties = {
  display: "block",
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
 * overscan (`virtual/`); the scroll container is the root div.
 * The virtual range is connected to the view of the rows shown (`rowModel/`), so sorting or filtering that reorders rows
 * re-maps the same stable row IDs to new visual positions without identity
 * changes. Row keys are stable row IDs.
 */
export function GridCore<TData>(props: {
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
  /**
   * What a paste does with cells that were merged in the spreadsheet: `"fill"` (default) gives
   * every cell they cover the value, `"first"` only the first one.
   */
  pasteMerged?: "fill" | "first";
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
  /**
   * The props of a `Grid` that runs the form itself. Without it, this component's own props say
   * when the parent rendered, which is when custom `cell` renderers run again.
   */
  parentProps?: object;
}): ReactNode {
  const {
    data,
    columns,
    getRowId,
    className,
    overscan = DEFAULT_OVERSCAN,
    columnVirtualization,
    columnOverscan = DEFAULT_COLUMN_OVERSCAN,
    pasteMerged = "fill",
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
  } = props;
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
  // A drag spans many renders, so its handlers need the selection of the last one.
  const latestSelection = useRef(cellSelection);
  latestSelection.current = cellSelection;
  /** Set by Shift+Arrow: the extended edge of the selection has to become visible. */
  const revealSelectionEdge = useRef(false);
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
  /** The columns whose header says that they must be filled in. */
  const requiredIds = useMemo(() => {
    const rows = data.slice(0, 10);
    const required = columns.filter(
      (column) =>
        onDataChange !== undefined && isEditableColumn(column) && rejectsEmpty(column, rows),
    );
    return new Set(required.map((column) => column.id));
  }, [columns, data, onDataChange === undefined]);
  const index = dataIndex();
  readIds(index, getRowId);
  const [rowModel] = useState(() => createRowModel<TData>());
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const {
    all,
    shown,
    bounds,
    sample: sampleRows,
    pending: pendingSort,
  } = rowModel({
    index,
    columns,
    sorting,
    columnFilters,
    manualSorting,
    manualFiltering,
    rowOrder: rowWindow?.rowIds,
    heldIds: heldRows.ids,
    page,
    // Not on the first render, which a server and the browser have to agree on.
    slice: mounted.current,
  });
  useSlices(pendingSort);
  /** The sorting the rows stand in, which Cancel goes back to. */
  const settledSorting = useRef(sorting);
  if (pendingSort === null) settledSorting.current = sorting;
  const slowSort = useDelayed(pendingSort !== null);
  const pageStart = bounds?.start ?? 0;
  const readValue = useMemo(valueCache, [data]);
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
        const anchor = all.positionOf(range.anchorRowId);
        const focus = all.positionOf(range.focusRowId);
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
  const resetSelection = () => setCellSelection((ranges) => (ranges.length > 0 ? [] : ranges));
  const latestReset = useRef(resetSelection);
  latestReset.current = resetSelection;
  // Another `data` array ends the selection, unless the edit that made it keeps it. Rows from a
  // server only arrive; what is selected stays where it is.
  const seenData = useRef(data);
  if (seenData.current !== data) {
    seenData.current = data;
    if (rowWindow === null && !filledData.has(data)) queueMicrotask(() => latestReset.current());
  }
  const columnIds = shownColumnIds(columns, columnOrder, shownVisibility, columnPinning);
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
    rows: {
      count: shown.count,
      positionOf: shown.positionOf,
      // A cell asked for by position is likely to be looked for by its row ID next.
      idAt: (position: number) => {
        shown.note(position);
        return shown.idAt(position);
      },
    },
    columnIds,
  };
  /** The selected cells; rows are counted over all pages. */
  const selectedBounds = selectionBounds(cellSelection, all, columnIds);
  const shownRow = (rowId: string): { original: TData } | undefined => {
    const position = shown.positionOf(rowId);
    return position === -1 ? undefined : { original: shown.rowAt(position)! };
  };
  const rowSelection = useRowSelection({
    value: rowSelectionProp,
    defaultValue: defaultRowSelection,
    onChange: onRowSelectionChange,
    index: selectableRows ? index : NO_INDEX,
    rows: selectableRows ? shown : NO_VIEW,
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
  /** The message is no error, as after a paste that went well. */
  const [messageIsNote, setMessageIsNote] = useState(false);
  const [pasteReport, setPasteReport] = useState<PasteReport | null>(null);
  /** The message waits for the next key or press, not for the time to run out. */
  const [messageStays, setMessageStays] = useState(false);
  const messageTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reportError = (message: string, note = false, stays = false) => {
    setMessageIsNote(note);
    setMessageStays(stays);
    setClipboardError(message);
    clearTimeout(messageTimer.current);
    if (!stays) messageTimer.current = setTimeout(() => setClipboardError(null), 3000);
  };
  useEffect(() => {
    if (!messageStays || clipboardError === null) return;
    const clear = () => setClipboardError(null);
    document.addEventListener("keydown", clear, true);
    document.addEventListener("pointerdown", clear, true);
    return () => {
      document.removeEventListener("keydown", clear, true);
      document.removeEventListener("pointerdown", clear, true);
    };
  }, [messageStays, clipboardError]);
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
  const pasteCount = useRef(0);
  /** The rows the last write that changed something proposed. */
  const writtenData = useRef<readonly unknown[] | null>(null);
  const writeEdits = (
    edits: BatchCellEdit[],
    keepSelection = false,
    newRows: NewRow<TData>[] = [],
  ): boolean => {
    const rows = sourceIndex();
    const result = writeCells(rows, columns, edits, { insert: { rows: newRows } });
    if (result === null) return false;
    if (onDataChange === undefined) return true;
    if (hasEffect(result.transaction)) {
      history.commit(result.transaction);
      formState?.historyChanged();
      writtenData.current = result.nextData;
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

  const firstRowId = focusOrders.rows.idAt(0);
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
    .map((rowId) => (rowId == null ? -1 : shown.positionOf(rowId)))
    .filter((index) => index !== -1)
    .map((index) => rowWindow?.positionOf(index) ?? index);
  const rowKeys = useRowKeys();
  const {
    rows: rowScroller,
    items: virtualItems,
    total: totalSize,
    range: shownRange,
  } = useRowWindow(
    scrollRef,
    // A CSS-string height cannot be resolved before layout; the real container
    // is measured on mount, so this only covers the first render.
    typeof height === "number" ? height : DEFAULT_HEIGHT,
    {
      count: rowWindow?.count ?? shown.count,
      rowHeight,
      overscan,
      pinned: pinnedRows,
      // An edit that moves no row leaves all of these as they are.
      layout: [index.identity, shown.order, shown.from, rowKeys, rowWindow],
      // `data-index` counts the loaded rows, `data-position` all of them.
      rowOf: (element) => {
        const id = shown.idAt(Number(element.dataset.index));
        const position = Number(element.dataset.position ?? element.dataset.index);
        return id === undefined ? undefined : { id, key: rowKeys.keyOf(id), position };
      },
      positionOf: (id) => {
        const position = shown.positionOf(id);
        return position === -1 ? -1 : (rowWindow?.positionOf(position) ?? position);
      },
      isUnloaded: (position) => rowWindow !== null && rowWindow.indexAt(position) === undefined,
    },
  );

  const lastItem = virtualItems.at(-1);
  const bottomOffset = Math.max(0, totalSize - (lastItem ? lastItem.start + lastItem.size : 0));

  const startShown = shownRange?.startIndex;
  const endShown = shownRange?.endIndex;
  useEffect(() => {
    if (rowWindow?.known !== true || startShown === undefined || endShown === undefined) return;
    server?.setRange(
      rowWindow.serverPosition(Math.max(0, startShown - overscan)),
      rowWindow.serverPosition(endShown + overscan) + 1,
    );
  }, [rowWindow, startShown, endShown, overscan, server?.setRange]);

  const cellElement = (address: CellAddress): HTMLTableCellElement | null => {
    const rowIndex = shown.positionOf(address.rowId);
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

  /** Above the height cap, brings a row that is mounted far from the view into it. */
  const revealFarRow = (cell: HTMLTableCellElement): boolean => {
    if (!rowScroller.capped()) return false;
    const row = cell.parentElement as HTMLElement;
    return rowScroller.reveal(
      Number(row.dataset.position ?? row.dataset.index),
      stickyHeight(headerRef.current) + find.measure() + stickyHeight(footerRef.current),
    );
  };

  const revealCell = (cell: HTMLTableCellElement) => {
    scrollToCell(cell);
    // Rows that mount on the way can be higher than estimated and push the cell out again.
    rowScroller.follow(() => {
      if (cell.isConnected) scrollToCell(cell);
    });
  };

  const scrollToCell = (cell: HTMLTableCellElement) => {
    const container = scrollRef.current;
    if (container === null) return;
    if (revealFarRow(cell)) {
      if (cell.dataset.pinned === undefined) {
        scrollColumnIntoView(container, cell, layout.pinnedWidth);
      }
      return;
    }
    scrollCellIntoView(
      container,
      headerRef.current,
      cell,
      layout.pinnedWidth,
      find.measure(),
      footerRef.current,
    );
  };

  /** Opens the page a row is on, when it is another one. */
  const openPageOf = (rowId: string) => {
    const place = all.positionOf(rowId);
    if (bounds === null || place === -1) return;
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
    const onPage = (rowId: string) => shown.positionOf(rowId) !== -1;
    if (editingCell !== null && !onPage(editingCell.rowId)) closeEditor();
    setDismissedCell(null);
    const kept = cellSelection.filter(
      (range) => onPage(range.anchorRowId) && onPage(range.focusRowId),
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
    const index = shown.positionOf(range.focusRowId);
    if (index !== -1) {
      rowScroller.scrollToIndex(rowWindow?.positionOf(index) ?? index, "center");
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
      position: rowWindow.positionOf(shown.positionOf(from.rowId)),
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
    const rowId = focusOrders.rows.idAt(rowWindow.indexAt(wanted) ?? -1);
    if (rowId !== undefined) {
      awaitedCell.current = null;
      goToVisibleCell({ rowId, columnId });
      return true;
    }
    awaitedCell.current = { position: wanted, columnId };
    rowScroller.scrollToIndex(wanted);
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
    const at = (rowId: string) => rowWindow.positionOf(shown.positionOf(rowId));
    return at(next.rowId) - at(from.rowId) === (back ? -1 : 1) ? next : null;
  };

  /** Tab on a cell. False at the first and last cell, where the browser leaves the table. */
  const navigateByTab = (from: CellAddress, back: boolean): boolean => {
    const next = tabTarget(from, back);
    if (next !== null && next.rowId === from.rowId) navigate(back ? "left" : "right");
    else if (next !== null) goToVisibleCell(next);
    else if (rowWindow !== null) {
      // The row is there on the server but not loaded yet: go to it as an arrow does.
      const position = rowWindow.positionOf(shown.positionOf(from.rowId)) + (back ? -1 : 1);
      const columnId = back ? columnIds.at(-1) : columnIds[0];
      if (position < 0 || position >= rowWindow.count || columnId === undefined) return false;
      awaitedCell.current = { position, columnId };
      rowScroller.scrollToIndex(position);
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
    // The browser scrolled to where the cell stands, which far from the view is not its place.
    revealFarRow(event.currentTarget);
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
    for (const range of [...cellSelection].reverse()) {
      if (range.operation === "exclude") continue;
      const row = Math.min(shown.positionOf(range.anchorRowId), shown.positionOf(range.focusRowId));
      const column = Math.min(
        columnIds.indexOf(range.anchorColumnId),
        columnIds.indexOf(range.focusColumnId),
      );
      // -1 from either corner means the range is not fully visible; a later
      // Ctrl+click can also have deselected it.
      const rowId = focusOrders.rows.idAt(row);
      const columnId = columnIds[column];
      if (
        rowId !== undefined &&
        columnId !== undefined &&
        isSelectedAt(selectedBounds, pageStart + row, column)
      ) {
        return { rowId, columnId };
      }
    }
    return null;
  };

  /**
   * What copy, cut and Delete act on, by key or from the menu: the selected cells, or the active
   * one while nothing is selected, as after an edit, a paste or an undo.
   */
  const actionCells = (): CellBlock<TData> => {
    let cells = selectedBounds;
    if (cellCount(cells) === 0 && visibleActiveCell !== null) {
      const row = pageStart + shown.positionOf(visibleActiveCell.rowId);
      const column = columnIds.indexOf(visibleActiveCell.columnId);
      cells = [
        { minRowIndex: row, maxRowIndex: row, minColumnIndex: column, maxColumnIndex: column },
      ];
    }
    return { rows: all, columnIds, bounds: cells, from: pageStart, to: pageStart + shown.count };
  };
  /** Where the cells above start. */
  const actionOrigin = (): CellAddress | null => selectionOrigin() ?? visibleActiveCell;

  /** Whether a selected range reaches over rows that are not loaded; then nothing is done to it. */
  const refuseGaps = (): boolean => {
    if (rowWindow === null) return false;
    const reaches = cellSelection.some((range) => {
      const anchor = shown.positionOf(range.anchorRowId);
      const focus = shown.positionOf(range.focusRowId);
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
    const bounds = boundsBetween(
      { rowId: range.anchorRowId, columnId: range.anchorColumnId },
      { rowId: range.focusRowId, columnId: range.focusColumnId },
      shown,
      columnIds,
    );
    if (
      bounds === undefined ||
      shown.idAt(bounds.minRowIndex) !== origin.rowId ||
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
    resetSelection();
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
    all.positionOf(address.rowId) !== -1 && columnIds.includes(address.columnId);
  const goToCell = (address: CellAddress): boolean => {
    if (isVisible(address)) {
      goToVisibleCell(address);
      return true;
    }
    if (rowWindow !== null && shown.positionOf(address.rowId) === -1) {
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
        rowScroller.scrollToIndex(position, "center");
        return true;
      }
      // Only the server knows where the row is, and other filters would load other rows.
      if (data.some((row, index) => resolveRowId(row, index, getRowId) === address.rowId)) {
        reportError(labels.server.notShown);
      }
      return false;
    }
    const known =
      index.indexOf(address.rowId) !== -1 &&
      columns.some((column) => column.id === address.columnId);
    if (!known) return false;
    const columnHidden = !focusOrders.columnIds.includes(address.columnId);
    const rowHidden = all.positionOf(address.rowId) === -1;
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
    const there = focusOrders.rows.idAt(rowWindow.indexAt(awaited.position) ?? -1);
    const wanted = awaited.rowId;
    const rowId = wanted !== undefined && shown.positionOf(wanted) !== -1 ? wanted : there;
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
    rowScroller.restart();
    awaitedCell.current = null;
    setEditingCell(null);
    if (cellSelection.length > 0) setCellSelection([]);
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
      const rowId = neighbourRow(focusOrders.rows, visibleActiveCell.rowId, gone);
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
    // While a sort runs, the rows do not stand where they will.
    if (pending === null || pendingSort !== null) return;
    pendingRestore.current = null;
    const rowId =
      firstShown(shown, pending.rowIds) ??
      (page === null ? undefined : firstShown(all, pending.rowIds));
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
    rowScroller.rename(ids);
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
        rowIds: shownOf(all, rowSelection.selectedIds),
        ticked: true,
        link,
        ...at,
      });
      return;
    }
    const rowAt = shown.positionOf(address.rowId);
    const columnAt = columnIds.indexOf(address.columnId);
    const selected =
      rowAt !== -1 && isSelectedAt(selectedBounds, pageStart + rowAt, columnAt) && !refuseGaps();
    /** The rows of the selected cells that are on this page, in order. */
    const selectedRows = () => {
      const positions = new Set<number>();
      for (const cells of selectedBounds) {
        const end = Math.min(cells.maxRowIndex, pageStart + shown.count - 1);
        for (let row = Math.max(cells.minRowIndex, pageStart); row <= end; row += 1) {
          positions.add(row - pageStart);
        }
      }
      return [...positions].sort((a, b) => a - b).map((row) => focusOrders.rows.idAt(row)!);
    };
    // The menu takes the focus, and gives it to the cell when it closes.
    if (!selected) goToVisibleCell(address, { moveFocus: false });
    setRowMenuAt({
      cell: address,
      rowIds: selected ? selectedRows() : [address.rowId],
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
    const row = shownRow(rowId);
    if (column?.filterable !== true || row === undefined) return undefined;
    const set = (value: GridFilterCondition | undefined) =>
      setColumnFilters((filters) => withFilter(filters, columnId, value));
    if (columnFilters.some(({ id }) => id === columnId)) {
      return { value: null, onSelect: () => set(undefined) };
    }
    const value = valueReader(column)(row.original);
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
    setPasteReport(null);
    const rows = sourceIndex();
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
        column: columnIds.find((id) => changedColumns.has(id)),
        focus: bodyRef.current !== null && focusWithin(bodyRef.current),
      };
      return { status: "applied" };
    }
    const rowId = firstShown(shown, changedRows);
    const columnId = focusOrders.columnIds.find((id) => changedColumns.has(id));
    const origin = rowId !== undefined && columnId !== undefined ? { rowId, columnId } : null;
    if (rowWindow !== null && rowId === undefined) reportError(labels.server.changedElsewhere);
    setDismissedCell(null);
    finishClipboardEdit(origin);
    // The row may move with its old value: scroll once it stands where it now belongs.
    if (sameCell(origin, visibleActiveCell)) revealRendered.current = origin;
    return { status: "applied" };
  };

  /** A cell to scroll to after the next render. */
  const revealRendered = useRef<CellAddress | null>(null);
  useLayoutEffect(() => {
    const address = revealRendered.current;
    if (address === null) return;
    revealRendered.current = null;
    const cell = cellElement(address);
    if (cell !== null) revealCell(cell);
  });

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
    pasteText(text, pasteMerged === "fill" ? event.clipboardData.getData("text/html") : undefined);
  };

  /** A large paste under way. Nothing is written before it is done. */
  const [pasting, setPasting] = useState<{
    cells: number;
    step: (ms: number) => boolean;
  } | null>(null);
  const [pastedShare, setPastedShare] = useState(0);
  useSlices(pasting);
  const cancelPaste = () => setPasting(null);
  // New rows from outside: what was read no longer fits them.
  useEffect(() => setPasting(null), [data]);

  const slowPaste = useDelayed(pasting !== null);
  /** While a paste runs, the cells are read only. */
  const held =
    pasting === null ? undefined : (event: React.SyntheticEvent) => guard(event, cancelPaste);

  /** Pastes TSV text at the selection, however it was read from the clipboard. */
  const pasteText = (text: string, html?: string) => {
    if (refuseGaps()) return;
    const anchor = selectionOrigin() ?? activeCell ?? firstCell;
    if (anchor === null) return;
    const anchorIndex = shown.positionOf(anchor.rowId);
    const lastLoaded =
      rowWindow === null || anchorIndex === -1 ? undefined : rowWindow.runOf(anchorIndex).last;
    /** Rows the paste reached on the pages after this one. */
    let elsewhere = 0;
    let pasted: CellAddress[] = [];
    // What an earlier paste said is over, also when this one is refused.
    setPasteReport(null);
    writtenData.current = null;
    const area = selectedArea(anchor);
    const work = pasteSteps({
      tsv: text,
      html: html || undefined,
      anchor,
      area,
      labels,
      // A block longer than the page goes on over the next pages.
      orders: { rows: all, columnIds },
      columns,
      write: (edits, newRows = [], addedColumns = []) => {
        pasted = [
          ...edits.map(({ rowId, columnId }) => ({ rowId, columnId })),
          ...newRows.flatMap(({ id }, at) =>
            (addedColumns[at] ?? []).map((columnId) => ({ rowId: id, columnId })),
          ),
        ];
        if (bounds !== null) {
          const pageEnd = bounds.start + bounds.pageSize;
          elsewhere =
            new Set(edits.map((edit) => edit.rowId).filter((id) => shown.positionOf(id) === -1))
              .size + newRows.filter((_, added) => all.count + added >= pageEnd).length;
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
    const done = (result: PasteResult) => {
      if (!result.ok) {
        reportError(result.error ?? labels.grid.pasteFailed);
        return;
      }
      finishClipboardEdit(anchor);
      const notes = [
        result.skippedHeader ? labels.grid.pastedHeader : "",
        result.filled ? labels.grid.pastedMerged(result.filled) : "",
        elsewhere > 0 ? labels.pagination.pastedElsewhere(elsewhere) : "",
      ].filter(Boolean);
      pasteCount.current += 1;
      setPasteReport({
        id: pasteCount.current,
        cells: pasted,
        data: writtenData.current,
        droppedRows: result.droppedRows ?? 0,
        droppedColumns: result.droppedColumns ?? 0,
        readOnlyCells: result.readOnlyCells ?? 0,
        notes,
      });
      // The bar says these when it shows; without a problem they are only a note.
      if (notes.length > 0) reportError(notes.join(". "), true);
    };
    /** Runs the paste until `until`; true once it is through. */
    const run = (until: number) => {
      for (;;) {
        const step = work.next();
        if (step.done === true) {
          done(step.value);
          return true;
        }
        if (performance.now() >= until) {
          setPastedShare(Math.floor(step.value * 100));
          return false;
        }
      }
    };
    // Counted without parsing: one cell for each tab and line end.
    const cells = Math.max(
      (text.replace(/\r?\n$/, "").match(/[\t\n]/g)?.length ?? 0) + 1,
      area === undefined ? 0 : area.rows * area.columns,
    );
    if (cells < BUSY_PASTE_FROM) {
      run(Infinity);
      return;
    }
    setPastedShare(0);
    setPasting({
      cells,
      step: (ms) => {
        const through = run(performance.now() + ms);
        if (through) setPasting(null);
        return through;
      },
    });
  };

  const pasteErrors = useMemo(() => {
    const errors = formState?.errorCells ?? [];
    if (pasteReport === null || errors.length === 0) return [];
    const pasted = new Set(pasteReport.cells.map(({ rowId, columnId }) => `${rowId}\n${columnId}`));
    return errors.filter(({ rowId, columnId }) => pasted.has(`${rowId}\n${columnId}`));
  }, [pasteReport, formState?.errorCells]);
  // Saved or discarded since: what the bar said is over.
  const pasteGone =
    pasteReport !== null &&
    pasteReport.data !== null &&
    pasteReport.data !== data &&
    !pasteReport.cells.some(({ rowId, columnId }) => formState?.isChanged(rowId, columnId));
  const pasteBar =
    pasteReport !== null &&
    !pasteGone &&
    (pasteErrors.length > 0 ||
      pasteReport.droppedRows + pasteReport.droppedColumns + pasteReport.readOnlyCells > 0)
      ? pasteReport
      : null;
  /** The errors as they stand on screen, the hidden ones last. */
  const shownErrors =
    pasteBar === null
      ? []
      : pasteErrors
          .map((cell) => {
            const row = all.positionOf(cell.rowId);
            return {
              rowId: cell.rowId,
              columnId: cell.columnId,
              row: row === -1 ? Number.MAX_SAFE_INTEGER : row,
              column: columnIds.indexOf(cell.columnId),
            };
          })
          .sort((a, b) => a.row - b.row || a.column - b.column);
  /** The button pressed in the bar goes away with it. */
  const focusActiveCell = () => {
    const cell = tabStop === null ? null : cellElement(tabStop);
    if (cell !== null) focusCell(cell);
  };

  /** For a paste that reads the clipboard itself, and so ends renders later. */
  const latestPaste = useRef(pasteText);
  latestPaste.current = pasteText;
  const pasteFromClipboard = async () => {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      reportError(labels.rows.pasteBlocked(keyHint("V")), false, true);
      return;
    }
    if (text === "") reportError(labels.grid.pasteFailed);
    else latestPaste.current(text);
  };

  /** Copy, cut and clear of `actionCells`: for the shortcuts and the right-click menu. */
  const copyCells = (headers = false) => {
    const cells = actionCells();
    if (cellCount(cells.bounds) === 0 || refuseGaps()) return;
    copySelection(cells, columns, headers)
      .then((ok) => {
        if (!ok) reportError(labels.grid.copyFailed);
      })
      .catch(() => reportError(labels.grid.copyFailed));
  };

  const cutCells = () => {
    const cells = actionCells();
    if (cellCount(cells.bounds) === 0 || refuseGaps()) return;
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
    if (cellCount(cells.bounds) === 0 || refuseGaps()) return;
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
    visibleActiveCell === null ? undefined : shownRow(visibleActiveCell.rowId)?.original;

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
    const lastRowId = focusOrders.rows.idAt(shown.count - 1);
    const lastColumnId = focusOrders.columnIds.at(-1);
    if (shortcut === "a" && !event.altKey) {
      if (firstCell === null || lastRowId === undefined || lastColumnId === undefined) return;
      event.preventDefault();
      if (rowWindow !== null && !rowWindow.complete) {
        const { first, last } = rowWindow.runOf(
          Math.max(0, shown.positionOf(visibleActiveCell?.rowId ?? "")),
        );
        setCellSelection([
          {
            anchorRowId: focusOrders.rows.idAt(first) ?? firstCell.rowId,
            anchorColumnId: firstCell.columnId,
            focusRowId: focusOrders.rows.idAt(last) ?? lastRowId,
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
      if (cellCount(actionCells().bounds) === 0) return;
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
      const range = cellSelection.at(-1);
      if (range === undefined) {
        if (firstCell !== null) setCellSelection([rangeAt(firstCell)]);
        return;
      }
      const from = { rowId: range.focusRowId, columnId: range.focusColumnId };
      const next = moveFocus(from, direction, focusOrders);
      if (next !== null && !sameCell(next, from)) {
        setCellSelection((ranges) => moveFocusCorner(ranges, next));
      }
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
      resetSelection();
      return;
    }
  };

  /** Flips a built-in checkbox cell through the same write as the editor; false when it is not one. */
  const toggleCheckbox = (address: { rowId: string; columnId: string }): boolean => {
    const column = columns.find((entry) => entry.id === address.columnId);
    if (column === undefined || column.renderEditor) return false;
    if (!cellTypeOf(column).togglesWithSpace) return false;
    const row = shownRow(address.rowId);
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
      // An editor with several controls moves between them itself, up to its first and last.
      const controls = (event.target as Element).closest("[data-gridly-tabs]");
      if (controls !== null) {
        const stops = [...controls.querySelectorAll("a[href], button:not(:disabled), input")];
        const next = stops.indexOf(event.target as Element) + (event.shiftKey ? -1 : 1);
        if (next >= 0 && next < stops.length) return;
      }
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

  /**
   * Brings a scrolled-away editor back before its key has an effect. Left to the browser, the
   * input ends up under the header, or, above the height cap, the grid goes to other rows.
   */
  const revealEditor = (event: React.KeyboardEvent<HTMLTableCellElement>) => {
    if (/^(Shift|Control|Alt|Meta)$/.test(event.key)) return;
    revealCell(event.currentTarget);
  };

  const openEditor = (
    address: { rowId: string; columnId: string },
    { replace = false }: { replace?: boolean } = {},
  ) => {
    const column = columns.find((entry) => entry.id === address.columnId);
    const row = shownRow(address.rowId);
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
    const row = shownRow(address.rowId);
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
    const anchor = shown.positionOf(latestSelection.current.at(-1)?.anchorRowId ?? "");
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

  /** Set from a mouse press on a cell until the button is let go. */
  const selecting = useRef(false);
  const startSelecting = (event: MouseEvent, cell: CellAddress, selected: boolean) => {
    const owner = event.currentTarget.ownerDocument;
    const stop = () => {
      owner.removeEventListener("mouseup", stop);
      selecting.current = false;
    };
    selecting.current = true;
    owner.addEventListener("mouseup", stop);
    const keys = { shift: event.shiftKey, multi: event.ctrlKey || event.metaKey, selected };
    setCellSelection((ranges) => pressCell(ranges, cell, keys));
  };
  const dragOnto = (cell: CellAddress) => {
    const range = latestSelection.current.at(-1);
    if (!selecting.current || range === undefined) return;
    if (range.focusRowId === cell.rowId && range.focusColumnId === cell.columnId) return;
    setCellSelection((ranges) => moveFocusCorner(ranges, cell));
  };

  /** Moves the free corner of the range being dragged; its anchor may be unmounted by now. */
  const extendSelectionTo = ({ rowIndex, columnIndex }: CellPosition) => {
    const focusRowId = focusOrders.rows.idAt(rowIndex);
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
    rows: all,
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
      cellCount(selectedBounds) === 0 && visibleActiveCell !== null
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
    const bounds = boundsBetween(
      { rowId: range.anchorRowId, columnId: range.anchorColumnId },
      { rowId: range.focusRowId, columnId: range.focusColumnId },
      shown,
      columnIds,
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
      rows: shown,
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
      resetSelection();
      return;
    }
    const firstRow = focusOrders.rows.idAt(from);
    const lastRow = focusOrders.rows.idAt(to);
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
      const id = shown.idAt(Number(row.dataset.index ?? -1));
      const cell = id === undefined ? null : cellElement({ rowId: id, columnId });
      // An editor fills its cell, whatever that cell held.
      return cell === null || cell.classList.contains("gridly-cell-editing") ? [] : [cell];
    });
    const total = footerRef.current?.querySelector<HTMLElement>(`[data-column-index="${index}"]`);
    const texts = longestTexts(all.count, (position) => {
      const row = all.rowAt(position);
      if (row === undefined) return null;
      const value = (row as Record<string, unknown>)[field];
      if (column.cell === undefined) return builtInContent(column, value, labels);
      return column.cell({
        value,
        row,
        rowId: all.idAt(position)!,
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

  const sortedBy = (columnId: string): "asc" | "desc" | false => {
    const sort = sorting.find(({ id }) => id === columnId);
    return sort === undefined ? false : sort.desc ? "desc" : "asc";
  };

  const columnMenu = (columnId: string): ReactNode => {
    const column = columns.find((entry) => entry.id === columnId);
    const menuLayout = layout.columns.find((entry) => entry.id === columnId);
    if (!column || !menuLayout) return null;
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
    const sortValue = sortedBy(columnId) || null;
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

  const headerRowCount = 1 + (hasGroups ? 1 : 0);
  const noRows = rowWindow === null ? data.length === 0 : rowWindow.known && rowWindow.count === 0;
  // With filters the consumer applies, no rows can also mean that none passes them.
  const noMatches = noRows && manualFiltering && loading !== true && columnFilters.length > 0;
  const showSkeleton = rowWindow === null ? loading === true && noRows : !rowWindow.known;
  const showEmptyState =
    emptyState !== undefined && noRows && !noMatches && (rowWindow !== null || loading !== true);
  const showEmptyRow =
    (rowWindow === null ? data.length > 0 && shown.count === 0 : noRows) || noMatches
      ? !showEmptyState
      : false;
  const slots = mountedColumns ?? allColumnSlots;
  /** Whether cells say which column they are in, because their position in the row does not. */
  const indexed = mountedColumns !== null || leadingColumns > 0;
  const bodyRowCount = showEmptyRow || showEmptyState ? 1 : (rowWindow?.count ?? all.count);
  /** Placeholder rows that fill the grid without making it scroll. */
  const skeletonCount = Math.max(
    1,
    Math.floor(
      (rowScroller.height() || DEFAULT_HEIGHT) / rowHeight -
        headerRowCount -
        (hasSummary ? 1 : 0) -
        0.5,
    ),
  );
  const selectAll = selectableRows ? (
    <SelectAllCell
      shown={rowSelection.shown}
      rowSpan={headerRowCount}
      disabled={shown.count === 0}
      inputRef={selectAllRef}
      label={page === null ? labels.rowSelection.selectAll : labels.pagination.selectPage}
      onToggle={rowSelection.toggleShown}
    />
  ) : null;

  const framed = toolbar !== false;
  // The toolbar coming or going replaces the scroll container, and any focus in it.
  const wasFramed = useRef(framed);
  if (wasFramed.current !== framed) {
    wasFramed.current = framed;
    if (scrollRef.current !== null && focusWithin(scrollRef.current)) keepFocus.current = true;
  }
  const changePage = (next: Partial<GridPaginationState>) => {
    if (bounds === null) return;
    const pageSize = next.pageSize ?? bounds.pageSize;
    const wanted = pageBounds(
      { pageIndex: next.pageIndex ?? Math.floor(bounds.start / pageSize), pageSize },
      all.count,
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
            const place = all.positionOf(cell.rowId);
            return place === -1 || (place >= bounds.start && place < bounds.end)
              ? []
              : [{ rowId: cell.rowId, columnId: cell.columnId, place }];
          })
          .sort((a, b) => a.place - b.place);
  const ticked = selectableRows ? rowSelection.selectedIds : NO_ROW_IDS;
  // As in the menu, rows a filter hides are left alone: nobody sees what happens to them.
  const tickedRows = useMemo(
    () => shownOf(all, ticked),
    [ticked, all.order, all.count, index.identity],
  );
  const pageContext: GridPaginationContext | null = bounds && {
    pageIndex: bounds.pageIndex,
    pageSize: bounds.pageSize,
    pageCount: bounds.pageCount,
    rowCount: all.count,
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
          selectableRows && rowSelection.shown === "all" && tickedRows.length < all.count
            ? () => {
                rowSelection.add(viewIds(all));
                // The button goes away.
                selectAllRef.current?.focus({ preventScroll: true });
              }
            : undefined
        }
      />
    );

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
  const focusAfterTicked = () => {
    // Without rows there is nothing to select, and the checkbox is disabled.
    if (shown.count === 0) focusTabStop();
    else selectAllRef.current?.focus({ preventScroll: true });
  };
  /** Runs a row action on the ticked rows that pass the filters, and unticks them. */
  const onTicked = (action: (rowIds: readonly string[]) => GridRowsOutcome) => () => {
    const outcome = action(tickedRows);
    if (outcome.status === "rejected") reportError(rejectMessage(outcome.reason, labels));
    else rowSelection.remove(tickedRows);
  };
  const copyTicked = () => {
    const block: CellBlock<TData> = {
      rows: {
        idAt: (position) => tickedRows[position],
        rowAt: (position) => all.rowAt(all.positionOf(tickedRows[position]!)),
      },
      columnIds,
      bounds: [
        {
          minRowIndex: 0,
          maxRowIndex: tickedRows.length - 1,
          minColumnIndex: 0,
          maxColumnIndex: columnIds.length - 1,
        },
      ],
      from: 0,
      to: tickedRows.length,
    };
    copySelection(block, columns)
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

  /** Counts the `data` arrays that are not an edit of the one before. */
  const [version] = useState(() => ({ data: data as readonly TData[], count: 0 }));
  if (version.data !== data) {
    if (changedBetween(version.data, data) === null) version.count += 1;
    version.data = data;
  }
  const signature = JSON.stringify([
    columnIds,
    layout.columns.map((entry) => [entry.pinned, entry.pinEdge, pinStyle(entry)]),
    layout.pinnedWidth,
    indexed,
    leadingColumns,
  ]);
  const cellShape = useMemo(
    (): CellShape<TData> => ({
      columns,
      signature,
      dataVersion: version.count,
      columnIds,
      byId: new Map(columns.map((column) => [column.id, column])),
      hasRenderer: columns.some((column) => column.cell !== undefined),
      layout: layout.columns,
      pinnedWidth: layout.pinnedWidth,
      indexed,
      leadingColumns,
      rowHeight,
      labels,
      errorIdPrefix,
    }),
    // The signature stands for the columns and their layout.
    [columns, signature, version.count, rowHeight, labels, errorIdPrefix],
  );
  const slotKey = slots
    .map((slot) => (slot.kind === "gap" ? `${slot.key}:${slot.width}` : slot.index))
    .join();
  const rowShape = useMemo(
    (): RowShape<TData> => ({ cells: cellShape, slots }),
    [cellShape, slotKey],
  );
  /** New only when the consumer rendered, not for this component's own state. */
  const consumer = props.parentProps ?? props;
  const rowApi = useRef<RowApi<TData>>(null as unknown as RowApi<TData>);
  rowApi.current = {
    readValue,
    focus: activateFromFocus,
    mouseDown: (event, address, selected) => {
      revealSelectionEdge.current = false;
      // The menu that follows selects the cell itself, or keeps the selection.
      if (hasRowMenu && isMenuPress(event) && !hasOwnMenu(event.target)) {
        event.preventDefault();
        return;
      }
      startSelecting(event, address, selected);
      startSelectionScroll(event, (reached) => extendDrag.current(reached));
      activateFromPointer(event, address);
    },
    mouseEnter: dragOnto,
    pointerDown: (event, address) => touch.start(event, address),
    click: (event, address) => {
      activateFromPointer(event, address);
      if (touch.takeEditRequest(event.timeStamp) && !toggleCheckbox(address)) openEditor(address);
    },
    doubleClick: (address) => openEditor(address),
    contextMenu: (event, address) => {
      // A long press that starts a selection must not open a menu.
      if (touch.isSelecting()) event.preventDefault();
      if (!hasRowMenu || event.defaultPrevented || touch.lastWasTouch()) return;
      if (hasOwnMenu(event.target)) return;
      if (!event.currentTarget.contains(event.target as Node)) return;
      event.preventDefault();
      openRowMenu(address, { x: event.clientX, y: event.clientY });
    },
    startFill: (event) => {
      if (fillSource === null) return;
      fillDrag.start(event, fillSource, (target, switched) =>
        fillRange(fillSource, target, switched),
      );
    },
    toggleRow: (rowId, extend) => rowSelection.toggle(rowId, extend),
  };

  const editorCell = (rowId: string, columnIndex: number): EditingCell<TData> => ({
    columnIndex,
    render: ({ row, columnId, column, value, cellLayout, messageInset, position }) => {
      const pinned = cellLayout?.pinned ?? undefined;
      const editingProps = {
        ...position,
        ...editorFocusHandlers,
        role: "gridcell",
        // Out of the Tab order, but still focusable: without the attribute the browser has to
        // style the page before the editor opens, to take the focus off the cell.
        tabIndex: -1,
        className: ["gridly-cell", pinned && "gridly-cell-pinned", "gridly-cell-editing"]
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
      if (column?.renderEditor) {
        return (
          <td {...editingProps} data-gridly-editor="" onKeyDownCapture={revealEditor}>
            <MessageInset.Provider value={messageInset}>
              <div
                className="gridly-editor-form"
                data-gridly-editor=""
                style={EDITOR_STYLE}
                onKeyDown={(event) => event.stopPropagation()}
              >
                {column.renderEditor({
                  value,
                  row,
                  rowId,
                  columnId,
                  column,
                  error: editorError,
                  commit: (next) => commitCustomEditor({ rowId, columnId }, next),
                  cancel: closeEditor,
                })}
                {editorError !== null ? <EditorError message={editorError} /> : null}
              </div>
            </MessageInset.Provider>
          </td>
        );
      }
      return (
        <td
          {...editingProps}
          onKeyDownCapture={(event) => {
            revealEditor(event);
            moveFromEditor(event);
          }}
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
              row={row}
              initial={value}
              kindValue={policy.kindValue(rowId, columnId, value)}
              commitOnBlur={formState !== undefined}
              replace={editorReplaces}
              onCommit={(next) => commitEditor({ rowId, columnId }, next)}
              onCancel={closeEditor}
            />
          </MessageInset.Provider>
        </td>
      );
    },
  });

  /** What one row shows that others may not. */
  const rowFacts = (rowId: string, rowIndex: number) => {
    let errors: (string | undefined)[] | null = null;
    const flags = slots.map((slot, at) => {
      if (slot.kind === "gap") return 0;
      const columnId = columnIds[slot.index];
      if (columnId === undefined) return 0;
      let bits = 0;
      if (isSelectedAt(selectedBounds, pageStart + rowIndex, slot.index)) bits |= CELL_SELECTED;
      if (find.isMatch(pageStart + rowIndex, slot.index)) bits |= CELL_MATCH;
      if (inBounds(fillDrag.target, rowIndex, slot.index)) bits |= CELL_FILL_TARGET;
      if (formState !== undefined) {
        if (formState.isChanged(rowId, columnId)) bits |= CELL_CHANGED;
        if (formState.isPending(rowId, columnId)) bits |= CELL_PENDING;
        const error = formState.errorOf(rowId, columnId);
        if (error !== undefined) (errors ??= new Array(slots.length))[at] = error;
      }
      return bits;
    });
    const editingAt = editingCell?.rowId === rowId ? columnIds.indexOf(editingCell.columnId) : -1;
    return {
      row: shown.rowAt(rowIndex)!,
      rowId,
      rowIndex,
      ticked: selectableRows ? rowSelection.isSelected(rowId) : undefined,
      flags,
      errors,
      activeColumn: activeCell?.rowId === rowId ? activeCell.columnId : null,
      tabColumn: tabStop?.rowId === rowId ? tabStop.columnId : null,
      fillColumn: fillSource?.maxRowIndex === rowIndex ? fillSource.maxColumnIndex : -1,
      editing: editingAt === -1 ? null : editorCell(rowId, editingAt),
    };
  };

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
      {/* Only for tables large enough to be sorted in slices, and there before it starts. */}
      {data.length >= SLICE_FROM && !manualSorting ? (
        <span role="status" style={HIDDEN_STATUS}>
          {pendingSort !== null ? labels.view.sorting : ""}
        </span>
      ) : null}
      {pasteBar !== null ? (
        <PasteBar
          key={pasteBar.id}
          report={pasteBar}
          errors={shownErrors}
          labels={labels}
          onError={goToCell}
          // Only while the paste is the last edit does undo take it back.
          onUndo={
            pasteBar.data === data
              ? () => {
                  focusActiveCell();
                  stepHistory("undo");
                }
              : undefined
          }
          onClose={() => {
            focusActiveCell();
            setPasteReport(null);
          }}
        />
      ) : null}
      <div
        ref={scrollRef}
        className={rootClasses}
        data-loading={loading === true ? "" : undefined}
        data-sorting={pendingSort !== null ? "" : undefined}
        data-pasting={pasting !== null ? "" : undefined}
        onKeyDownCapture={held}
        onPointerDownCapture={held}
        onClickCapture={held}
        onDoubleClickCapture={held}
        onContextMenuCapture={held}
        onPasteCapture={held}
        onCutCapture={held}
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
          ...(pasting !== null
            ? ({ cursor: "progress", "--_gridly-progress": `${pastedShare}%` } as CSSProperties)
            : {}),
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
          aria-busy={
            loading === true || pendingSort !== null || pasting !== null ? true : undefined
          }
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
            <tr role="row" aria-rowindex={headerRowCount} className="gridly-header-row">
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
                const columnId = columnIds[slot.index];
                if (columnId === undefined) return null;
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
                    key={columnId}
                    id={columnId}
                    header={column?.header}
                    icon={column?.icon}
                    required={requiredIds.has(columnId)}
                    layout={headerLayout}
                    columnIndex={indexed ? slot.index : undefined}
                    leadingColumns={leadingColumns}
                    sorted={sortedBy(columnId)}
                    filtered={columnFilters.some(({ id }) => id === columnId)}
                    sortPlace={
                      sorting.length > 1 && sortedBy(columnId) !== false
                        ? {
                            place: sorting.findIndex(({ id }) => id === columnId) + 1,
                            count: sorting.length,
                          }
                        : undefined
                    }
                    onSort={
                      sortable && column !== undefined
                        ? (add) =>
                            setSorting((sorts) =>
                              toggleSorting(
                                sorts,
                                columnId,
                                sortsDescendingFirst(column, sampleRows()),
                                add,
                              ),
                            )
                        : undefined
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
              const id = rowIndex === undefined ? undefined : shown.idAt(rowIndex);
              // What acts on a row in view asks for it by ID.
              if (id !== undefined) shown.note(rowIndex!);
              // A pinned row can sit apart from the visible window, so there may
              // be a gap (and a spacer) before any row, not just the first.
              const above = virtualItems[position - 1];
              const gap = virtualItem.start - (above ? above.start + above.size : 0);
              const spacer =
                position === 0 || gap > 0 ? (
                  <tr className="gridly-spacer" style={{ height: `${gap}px` }} aria-hidden="true" />
                ) : null;
              if (id === undefined || rowIndex === undefined) {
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
              return (
                <Fragment key={rowKeys.keyOf(id)}>
                  {spacer}
                  <GridRow<TData>
                    key={rowKeys.keyOf(id)}
                    {...rowFacts(id, rowIndex)}
                    position={rowWindow === null ? undefined : virtualItem.index}
                    ariaRowIndex={headerRowCount + pageStart + virtualItem.index + 1}
                    place={pageStart + virtualItem.index + 1}
                    shape={rowShape}
                    consumer={rowShape.cells.hasRenderer ? consumer : null}
                    api={rowApi}
                    measure={rowScroller.measure}
                  />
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
              rows={all}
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
        {slowPaste && pasting !== null ? (
          <BusyStatus
            announce
            label={labels.view.pastingCells(pasting.cells)}
            percent={pastedShare}
            cancelLabel={labels.view.cancel}
            onCancel={() => {
              focusActiveCell();
              cancelPaste();
            }}
          />
        ) : slowSort ? (
          <BusyStatus
            label={labels.view.sortingRows(all.count)}
            cancelLabel={labels.view.cancel}
            // A sort an edit asked for has nothing to go back to.
            onCancel={
              sameValue(settledSorting.current, sorting)
                ? undefined
                : () => {
                    focusActiveCell();
                    setSorting(settledSorting.current);
                  }
            }
          />
        ) : null}
        {clipboardError !== null && !(messageIsNote && pasteBar !== null) ? (
          <span
            role={messageIsNote ? "status" : "alert"}
            aria-live="polite"
            className={messageIsNote ? "gridly-clipboard-note" : "gridly-clipboard-error"}
            // Below the table, so in sight only if it sticks to the bottom of the view.
            style={STICKY_MESSAGE}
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
