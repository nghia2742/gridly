import { createContext, useContext } from "react";
import { defaultCellLabels } from "./cellTypes/messages.js";

/**
 * Every text the grid shows or reads out, in English. One group per part of
 * the grid; texts with a value in them are functions.
 */
export const defaultLabels = {
  grid: {
    noMatchingRows: "No matching rows",
    checked: "Checked",
    unchecked: "Unchecked",
    copyFailed: "Clipboard copy failed",
    cutFailed: "Clipboard cut failed",
    pasteFailed: "Clipboard paste failed",
    fillFailed: "Fill failed",
    cutReadOnly: "Cut rejected: the selected cells are read-only",
    clearReadOnly: "Clear rejected: the selected cells are read-only",
    pasteReadOnly: "Paste rejected: the target cells are read-only",
    fillReadOnly: "Fill rejected: the target cells are read-only",
    cutConflict: "Cut rejected: the data has changed",
    pasteHidden: "Paste rejected: the target cell is not visible",
    pasteConflict: "Paste rejected: the data has changed",
    fillConflict: "Fill rejected: the data has changed",
    undoConflict: "Undo unavailable: the data has changed",
    redoConflict: "Redo unavailable: the data has changed",
  },
  menu: {
    title: (column: string) => `${column} column options`,
    filtered: "filtered",
    pinned: (side: "left" | "right") => `pinned ${side}`,
    position: (place: number, count: number) => `Column ${place} of ${count}`,
    sort: "Sort",
    sortTextAsc: "Sort A to Z",
    sortTextDesc: "Sort Z to A",
    sortNumberAsc: "Sort low to high",
    sortNumberDesc: "Sort high to low",
    sortOtherAsc: "Sort ascending",
    sortOtherDesc: "Sort descending",
    clearSort: "Clear sort",
    addToSort: "Add to sort",
    sortPlace: (place: number, count: number) => `Sort ${place} of ${count}`,
    /** `direction` is one of the six sort texts above. */
    sortAfterOthers: (direction: string) => `${direction}, after the others`,
    removeFromSort: "Remove from sort",
    pin: "Pin",
    pinTo: (side: "left" | "right") => `Pin ${side}`,
    unpin: "Unpin",
    unpinColumn: (column: string) => `Unpin ${column}`,
    move: "Move",
    moveLeft: "Move left",
    moveRight: "Move right",
    place: (place: number, count: number) => `${place} of ${count}`,
    width: "Width",
    widthInput: (column: string) => `Width of ${column} in pixels`,
    pixels: "px",
    resetWidth: "Reset width",
    narrower: "Narrower",
    wider: "Wider",
    hide: "Hide column",
    allColumns: "All columns",
    visibleCount: (visible: number, count: number) => `${visible} of ${count}`,
    back: "Back from all columns",
    showAll: "Show all",
    findColumn: "Find a column",
    findColumnPlaceholder: "Find a column…",
    columns: "Columns",
    noColumn: "No column matches.",
  },
  filter: {
    condition: (column: string) => `${column} filter condition`,
    value: (column: string) => `Filter ${column}`,
    from: (column: string) => `Filter ${column} from`,
    to: (column: string) => `Filter ${column} to`,
    fromShort: "From",
    toShort: "To",
    placeholder: "Value…",
    clear: "Clear filter",
    emptyChoice: "(Empty)",
    findValue: "Find a value…",
    noValue: "No value matches.",
    moreValues: (count: number) => `${count} more, use the search`,
  },
  filterConditions: {
    contains: "Contains",
    notContains: "Does not contain",
    startsWith: "Starts with",
    equals: "Equals",
    equalsDate: "Is on",
    notEquals: "Does not equal",
    greaterThan: "Greater than",
    greaterThanOrEqual: "Greater than or equal",
    lessThan: "Less than",
    lessThanOrEqual: "Less than or equal",
    before: "Before",
    after: "After",
    between: "Between",
    anyOf: "Is any of",
    empty: "Is empty",
    notEmpty: "Is not empty",
  },
  find: {
    title: "Find in grid",
    find: "Find",
    count: (place: number, count: number) => `${place} of ${count}`,
    matches: (count: number) => (count === 1 ? "1 match" : `${count} matches`),
    noMatch: "No matches",
    previous: "Previous match",
    next: "Next match",
    matchCase: "Match case",
    wholeCell: "Match whole cell",
    close: "Close find",
    replaceWith: "Replace with",
    replace: "Replace",
    replaceAll: "Replace all",
    replaced: (count: number) => (count === 1 ? "1 cell replaced" : `${count} cells replaced`),
    locked: (count: number) =>
      count === 1 ? "1 locked cell skipped" : `${count} locked cells skipped`,
    conflict: "Replace rejected: the data has changed",
  },
  editor: {
    cellEditor: "Cell editor",
    noSelection: "No selection",
    select: "Select…",
  },
  form: {
    noChanges: "No changes",
    changedCells: (count: number) =>
      `${count.toLocaleString("en-US")} changed ${count === 1 ? "cell" : "cells"}`,
    checking: "checking",
    discard: "Discard",
    save: "Save",
    saving: "Saving…",
    submitted: "Saved",
    unchanged: "Nothing to save",
    busy: "Already saving",
    blocked: "Fix the errors first",
    rejected: "Some cells were rejected",
    rejectedRows: "Some rows were rejected",
    /** Some rows were saved; `left` still have unsaved changes. */
    partial: (saved: number, left: number) =>
      `${saved.toLocaleString("en-US")} ${saved === 1 ? "row" : "rows"} saved, ${left.toLocaleString("en-US")} not saved`,
    failed: "Saving failed",
  },
  draft: {
    restored: "Unsaved changes restored",
    /** `dropped` is the number of changes that did not come back. */
    dropped: (dropped: number) =>
      `${dropped.toLocaleString("en-US")} unsaved ${dropped === 1 ? "change" : "changes"} could not be restored`,
  },
  rows: {
    menu: "Row actions",
    insertAbove: (count: number) =>
      count === 1 ? "Insert row above" : `Insert ${count.toLocaleString("en-US")} rows above`,
    insertBelow: (count: number) =>
      count === 1 ? "Insert row below" : `Insert ${count.toLocaleString("en-US")} rows below`,
    duplicate: (count: number) =>
      count === 1 ? "Duplicate row" : `Duplicate ${count.toLocaleString("en-US")} rows`,
    delete: (count: number) =>
      count === 1 ? "Delete row" : `Delete ${count.toLocaleString("en-US")} rows`,
    added: (count: number) =>
      `${count.toLocaleString("en-US")} added ${count === 1 ? "row" : "rows"}`,
    deleted: (count: number) =>
      `${count.toLocaleString("en-US")} deleted ${count === 1 ? "row" : "rows"}`,
    duplicateId: "No rows added: a new row has an ID that is already used",
    invalidId: "No rows added: a new row has no valid ID",
    failed: "The rows could not be changed",
    cut: "Cut",
    copy: "Copy",
    paste: "Paste",
    copyHeaders: "Copy with headers",
    openLink: "Open link",
    clear: "Clear contents",
    filterBy: (value: string) => `Filter by “${value}”`,
    /** `shortcut` is the key hint of the menu, such as "Ctrl V". */
    pasteBlocked: (shortcut: string) =>
      `The browser did not let the grid read the clipboard. Press ${shortcut} to paste`,
  },
  toolbar: {
    label: "Table actions",
    undo: "Undo",
    redo: "Redo",
    addRow: "Add row",
    find: "Find",
    columns: "Columns",
    exportCsv: "Export CSV",
    more: "More",
    discardChanges: "Discard changes",
    clearSelection: "Clear selection",
    duplicate: "Duplicate",
    delete: "Delete",
    copy: "Copy",
    /** A button for ticked rows while a filter hides some, such as "Delete 3 of 5". */
    someOf: (action: string, count: number, total: number) =>
      `${action} ${count.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`,
  },
  errors: {
    title: "Errors",
    count: (count: number) =>
      count === 0 ? "No errors" : count === 1 ? "1 error" : `${count} errors`,
    item: (row: number | "?", column: string, message: string) =>
      `Row ${row}, ${column}: ${message}`,
    rowItem: (row: number | "?", message: string) => `Row ${row}: ${message}`,
    deletedRowItem: (rowId: string, message: string) => `Deleted row ${rowId}: ${message}`,
    more: (count: number) => `${count} more not listed`,
  },
  cells: defaultCellLabels,
  rowSelection: {
    selectAll: "Select all rows",
    selectRow: (place: number) => `Select row ${place}`,
    actions: "Selected rows",
    count: (count: number) =>
      count === 0
        ? "No rows selected"
        : `${count.toLocaleString("en-US")} ${count === 1 ? "row" : "rows"} selected`,
  },
  pagination: {
    title: "Pages",
    pageSize: "Rows per page",
    range: (first: number, last: number, count: number) =>
      `${first.toLocaleString("en-US")}–${last.toLocaleString("en-US")} of ${count.toLocaleString("en-US")}`,
    page: (page: number, count: number) =>
      `Page ${page.toLocaleString("en-US")} of ${count.toLocaleString("en-US")}`,
    first: "First page",
    previous: "Previous page",
    next: "Next page",
    last: "Last page",
    errorsElsewhere: (count: number) =>
      `${count.toLocaleString("en-US")} ${count === 1 ? "error" : "errors"} on other pages`,
    selectAll: (count: number) => `Select all ${count.toLocaleString("en-US")} rows`,
    selectPage: "Select all rows on this page",
    clearSelection: "Clear selection",
    pastedElsewhere: (count: number) =>
      `${count.toLocaleString("en-US")} ${count === 1 ? "row" : "rows"} pasted on other pages`,
  },
  summary: {
    row: "Totals",
    sum: "Sum",
    average: "Average",
    min: "Min",
    max: "Max",
    count: "Count",
  },
  server: {
    loadFailed: "Some rows could not be loaded",
    retry: "Try again",
    notLoaded: "Nothing was done: some of these rows are not loaded yet. Scroll to them first",
    selectionStops: "The selection stops at rows that are not loaded yet",
    selectedLoaded: (count: number) =>
      `Only ${count.toLocaleString("en-US")} loaded ${count === 1 ? "row is" : "rows are"} selected`,
    notShown:
      "That row is not among the loaded rows. Scroll on, or change the sort or the filters, to find it",
    changedElsewhere: "This changed rows that are not shown",
    /** `result` is a text of the find bar, such as "3 matches". */
    findInLoaded: (result: string) => `${result} in the loaded rows`,
    /** `kind` is a text of the totals row, such as "Sum". */
    loadedTotal: (kind: string) => `${kind} of loaded rows`,
    addAtEnd: (count: number) =>
      count === 1 ? "Add row at the end" : `Add ${count.toLocaleString("en-US")} rows at the end`,
    conflicts: (count: number) =>
      `${count.toLocaleString("en-US")} ${count === 1 ? "cell" : "cells"} also changed on the server`,
    /** Rows of `form.rowConflicts`, by which side deleted them. */
    deletedRowsChanged: (count: number) =>
      `${count.toLocaleString("en-US")} deleted ${count === 1 ? "row" : "rows"} changed on the server`,
    editedRowsDeleted: (count: number) =>
      `${count.toLocaleString("en-US")} edited ${count === 1 ? "row was" : "rows were"} deleted on the server`,
  },
  view: {
    loading: "Loading…",
    fitToContent: "Fit to content",
  },
};

export type GridLabels = typeof defaultLabels;

/** Texts to replace, by group. Whatever is left out stays in English. */
export type GridLabelOverrides = { [Group in keyof GridLabels]?: Partial<GridLabels[Group]> };

export function mergeLabels(overrides: GridLabelOverrides | undefined): GridLabels {
  if (overrides === undefined) return defaultLabels;
  const groups = Object.keys(defaultLabels) as (keyof GridLabels)[];
  return Object.fromEntries(
    groups.map((group) => [group, { ...defaultLabels[group], ...overrides[group] }]),
  ) as GridLabels;
}

export const LabelsContext = createContext<GridLabels>(defaultLabels);

/** The texts of the grid this component is in. */
export function useLabels(): GridLabels {
  return useContext(LabelsContext);
}
