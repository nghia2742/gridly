import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { BatchCellEdit, CellAddress, HistoryDirection } from "@niano/gridly-core";
import { isCellEditable, isEditableColumn } from "../columns/editable.js";
import type { GridColumnMeta } from "../components/types.js";
import type { WriteEdits } from "../data/writeCells.js";
import type { EditPolicy } from "../editing/cellValue.js";
import { changedBetween } from "../data/rowIndex.js";
import type { RowView } from "../rowModel/view.js";
import type { GridLabels } from "../labels.js";
import { cellTextReader, hasOwnCell, shownTextReader } from "./cellText.js";
import { FindBar } from "./FindBar.js";
import {
  findMatches,
  isNarrower,
  matchAfter,
  matchIndex,
  updateMatches,
  type FindColumn,
  type FindOptions,
} from "./matches.js";
import { replaceInCell } from "./replace.js";

interface FindGrid {
  rows: RowView;
  /** Shown columns in display order. */
  columnIds: readonly string[];
  columns: readonly GridColumnMeta[];
  /** The visible active cell: searching starts there, and a match becomes it. */
  activeCell: CellAddress | null;
  /** Makes a cell active and shows it, without moving DOM focus. */
  goTo: (address: CellAddress) => void;
  /** Gives DOM focus back to the cells. */
  focusCells: () => void;
  /** Absent in a read-only grid, which has no replace. */
  write: WriteEdits | undefined;
  /** Undoes or redoes one step; absent in a read-only grid. */
  stepHistory: ((direction: HistoryDirection) => unknown) | undefined;
  policy: EditPolicy;
  labels: GridLabels;
  /** More rows exist than `rows`; the result says that it is about those only. */
  partial?: boolean;
}

export interface FindControl {
  open: () => void;
  /** Whether a cell matches the search, by its displayed position. */
  isMatch: (rowIndex: number, columnIndex: number) => boolean;
  /** Height of the bar over the rows; 0 while it is closed. */
  height: number;
  /** The same, measured now. */
  measure: () => number;
  bar: ReactNode;
}

/** What the text of the cells depends on, so inline column definitions do not search again. */
function textKey(columns: readonly GridColumnMeta[]): string {
  return JSON.stringify(
    columns.map((column) => ({
      ...column,
      header: null,
      icon: null,
      schema: null,
      cell: hasOwnCell(column),
    })),
  );
}

/**
 * Find and replace over the displayed rows and columns, mounted or not. The current match is
 * the active cell when that matches, so there is no second position to keep in step.
 */
export function useFind(grid: FindGrid): FindControl {
  const { rows, columnIds, columns, activeCell, labels } = grid;
  const [isOpen, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<FindOptions>({ matchCase: false, wholeCell: false });
  /** Result of the last replace; shown until the next search or move. */
  const [message, setMessage] = useState<string | null>(null);
  const [height, setHeight] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const measure = () => barRef.current?.offsetHeight ?? 0;
  // Every render: the bar wraps when the grid gets narrower, which renders the grid again.
  useLayoutEffect(() => setHeight(measure()));

  const shown = isOpen
    ? columnIds.flatMap((id) => columns.find((column) => column.id === id) ?? [])
    : [];
  const shownKey = isOpen ? textKey(shown) : "";
  const last = useRef<{
    rows: FindGrid["rows"];
    /** The columns and the options. */
    key: string;
    text: string;
    matches: number[];
  } | null>(null);
  /** Kept while the bar is open, because the readers remember dates they wrote out. */
  const readers = useRef<{ key: string; columns: FindColumn[] } | null>(null);
  if (!isOpen) readers.current = null;
  /** The matches of before with the edited rows looked at again; null to search everything. */
  const updated = (key: string, text: string, how: FindOptions): number[] | null => {
    const before = last.current;
    if (before === null || before.key !== key || before.text !== text || text === "") return null;
    // The same rows in the same places.
    if (before.rows.order !== rows.order || before.rows.count !== rows.count) return null;
    const touched = changedBetween(before.rows.data, rows.data);
    if (touched === null) return null;
    const positions = touched.flatMap((source) => {
      const position = rows.positionOfSource(source);
      return position === -1 ? [] : [position];
    });
    const found = readers.current!.columns;
    return updateMatches(before.matches, rows, found, text, how, positions);
  };
  const search = (text: string, how: FindOptions): number[] => {
    const key = JSON.stringify([how.matchCase, how.wholeCell, shownKey]);
    const same = last.current?.rows === rows && last.current.key === key ? last.current : null;
    if (same?.text === text) return same.matches;
    if (readers.current?.key !== shownKey) {
      const readable = shown.map((column) => ({
        field: column.accessorKey ?? column.id,
        toText: cellTextReader(column),
        shown: shownTextReader(column),
      }));
      readers.current = { key: shownKey, columns: readable };
    }
    const within = same !== null && isNarrower(same.text, text, how) ? same.matches : undefined;
    const matches =
      updated(key, text, how) ?? findMatches(rows, readers.current.columns, text, how, within);
    last.current = { rows, key, text, matches };
    return matches;
  };
  const matches = isOpen ? search(query, options) : [];

  const width = columnIds.length;
  const activeKey = (() => {
    if (!isOpen || activeCell === null) return -1;
    const row = rows.positionOf(activeCell.rowId);
    const column = columnIds.indexOf(activeCell.columnId);
    return row === -1 || column === -1 ? -1 : row * width + column;
  })();
  const current = matchIndex(matches, activeKey);

  const cellAt = (key: number) => {
    const position = Math.floor(key / width);
    const id = rows.idAt(position);
    const column = shown[key % width];
    if (id === undefined || column === undefined) return undefined;
    rows.note(position);
    return { row: { id, original: rows.rowAt(position) }, column };
  };
  const goToMatch = (key: number | undefined) => {
    const cell = key === undefined ? undefined : cellAt(key);
    if (cell !== undefined) grid.goTo({ rowId: cell.row.id, columnId: cell.column.id });
  };
  const change = (text: string, how: FindOptions) => {
    setQuery(text);
    setOptions(how);
    setMessage(null);
    goToMatch(matchAfter(search(text, how), activeKey, "here"));
  };
  const step = (move: "next" | "previous") => {
    setMessage(null);
    goToMatch(matchAfter(matches, activeKey, move));
  };

  /** The edit for one match, "locked", or nothing when the value stays the same. */
  const editFor = (key: number, replacement: string): BatchCellEdit | "locked" | undefined => {
    const cell = cellAt(key);
    if (cell === undefined) return undefined;
    const { row, column } = cell;
    if (!isCellEditable(column, row.original)) return "locked";
    const value = (row.original as Record<string, unknown>)[column.accessorKey ?? column.id];
    const edit = replaceInCell(
      column,
      grid.policy.kindValue(row.id, column.id, value),
      value,
      { query, by: replacement, options },
      row.original,
    );
    return edit && { rowId: row.id, columnId: column.id, value: edit.value };
  };
  const replaceKeys = (keys: readonly number[], replacement: string): boolean => {
    const edits: BatchCellEdit[] = [];
    let locked = 0;
    for (const key of keys) {
      const edit = editFor(key, replacement);
      if (edit === "locked") locked += 1;
      else if (edit !== undefined) edits.push(edit);
    }
    if (edits.length > 0 && grid.write?.(edits) !== true) {
      setMessage(labels.find.conflict);
      return false;
    }
    // Also when nothing was: the match can be in what the cell shows and not in its value.
    const replaced =
      keys.length > 1 || edits.length > 0 || locked === 0
        ? [labels.find.replaced(edits.length)]
        : [];
    setMessage([...replaced, ...(locked > 0 ? [labels.find.locked(locked)] : [])].join(", "));
    return true;
  };
  const replaceCurrent = (replacement: string) => {
    if (current === -1) {
      step("next");
      return;
    }
    // Taken before the edit, which can move or hide the row; the address still holds then.
    const following = matchAfter(matches, activeKey, "next");
    if (replaceKeys([activeKey], replacement)) goToMatch(following);
  };

  const close = () => {
    setOpen(false);
    setMessage(null);
    grid.focusCells();
  };

  const result =
    message !== null && message !== ""
      ? message
      : query === ""
        ? ""
        : matches.length === 0
          ? labels.find.noMatch
          : current === -1
            ? labels.find.matches(matches.length)
            : labels.find.count(current + 1, matches.length);

  const status =
    grid.partial === true && result !== "" ? labels.server.findInLoaded(result) : result;

  return {
    open: () => {
      setOpen(true);
      inputRef.current?.focus();
      inputRef.current?.select();
    },
    isMatch: (rowIndex, columnIndex) =>
      matches.length > 0 && matchIndex(matches, rowIndex * width + columnIndex) !== -1,
    height: isOpen ? height : 0,
    measure,
    bar: isOpen ? (
      <FindBar
        barRef={barRef}
        inputRef={inputRef}
        query={query}
        options={options}
        status={status}
        hasMatches={matches.length > 0}
        onChange={change}
        onStep={step}
        onClose={close}
        onHistory={
          grid.stepHistory &&
          ((direction) => {
            // The result of the last replace is not true any more.
            setMessage(null);
            grid.stepHistory?.(direction);
          })
        }
        {...(grid.write !== undefined &&
          columns.some((column) => isEditableColumn(column)) && {
            replace: {
              onReplace: replaceCurrent,
              onReplaceAll: (replacement: string) => {
                replaceKeys(matches, replacement);
              },
            },
          })}
      />
    ) : null,
  };
}
