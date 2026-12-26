import { createContext, useContext } from "react";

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
    pasteConflict: "Paste rejected: the data has changed",
    fillConflict: "Fill rejected: the data has changed",
    undoConflict: "Undo unavailable: the data has changed",
    redoConflict: "Redo unavailable: the data has changed",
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
    discard: "Discard changes",
    save: "Save changes",
    saving: "Saving…",
    submitted: "Saved",
    unchanged: "Nothing to save",
    busy: "Already saving",
    blocked: "Fix the errors first",
    rejected: "Some cells were rejected",
    failed: "Saving failed",
  },
  errors: {
    title: "Errors",
    count: (count: number) =>
      count === 0 ? "No errors" : count === 1 ? "1 error" : `${count} errors`,
    item: (row: number | "?", column: string, message: string) =>
      `Row ${row}, ${column}: ${message}`,
    more: (count: number) => `${count} more not listed`,
  },
  rowSelection: {
    selectAll: "Select all rows",
    selectRow: (place: number) => `Select row ${place}`,
    actions: "Selected rows",
    count: (count: number) =>
      count === 0
        ? "No rows selected"
        : `${count.toLocaleString("en-US")} ${count === 1 ? "row" : "rows"} selected`,
  },
  summary: {
    row: "Totals",
    sum: "Sum",
    average: "Average",
    min: "Min",
    max: "Max",
    count: "Count",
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
