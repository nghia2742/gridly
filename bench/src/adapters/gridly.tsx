import type { Grid, GridColumnDef, GridColumnFiltersState, GridSortingState } from "@niano/gridly";
import { useState } from "react";
import { columnId, COLUMN_WIDTH, isNumberColumn, ROW_HEIGHT, type Row } from "../data.js";
import { sleep, waitFor } from "../measure.js";
import { query, typeInto, type GridlyAdapter, type Setup } from "./types.js";

/**
 * Either version of Gridly, as its normal `Grid`: a form when columns are editable. Sorting and
 * filtering go through its controlled props; the rest is DOM events on real elements.
 */
export function gridlyAdapter(Component: typeof Grid, setup: Setup): GridlyAdapter {
  const columns: GridColumnDef<Row>[] = Array.from({ length: setup.columns }, (_, column) => ({
    id: columnId(column),
    header: `Column ${column}`,
    editor: isNumberColumn(column) ? "number" : "text",
    editable: setup.form,
    filterable: true,
    width: COLUMN_WIDTH,
  }));
  let setSorting: (next: GridSortingState) => void;
  let setFilters: (next: GridColumnFiltersState) => void;

  function Harness() {
    const [sorting, onSortingChange] = useState<GridSortingState>([]);
    const [columnFilters, onColumnFiltersChange] = useState<GridColumnFiltersState>([]);
    setSorting = onSortingChange;
    setFilters = onColumnFiltersChange;
    return (
      <Component<Row>
        data={setup.rows}
        columns={columns}
        getRowId={(row) => row.id}
        height="100%"
        rowHeight={ROW_HEIGHT}
        sorting={sorting}
        onSortingChange={onSortingChange}
        columnFilters={columnFilters}
        onColumnFiltersChange={onColumnFiltersChange}
      />
    );
  }

  const cell = (row: number, column: number) => {
    const tr = query(`.gridly-grid tbody tr[data-index="${row}"]`);
    // With column virtualization only some cells are there, and they say which they are.
    return (
      tr?.querySelector<HTMLElement>(`td[data-column-index="${column}"]`) ??
      (tr?.querySelector("td[data-column-index]")
        ? null
        : (tr?.querySelectorAll<HTMLElement>("td.gridly-cell")[column] ?? null))
    );
  };
  const focused = () => document.activeElement as HTMLElement;
  const key = (target: HTMLElement, name: string, ctrlKey = false) =>
    target.dispatchEvent(new KeyboardEvent("keydown", { key: name, ctrlKey, bubbles: true }));
  const focusCell = async (row: number, column: number) => {
    const target = cell(row, column)!;
    for (const type of ["mousedown", "mouseup", "click"]) {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
    }
    target.focus({ preventScroll: true });
    // The next key acts on the active cell, which React has to render first.
    await waitFor(() => cell(row, column)?.getAttribute("aria-current") === "true", "cell active");
    await sleep();
  };
  const editor = () => query<HTMLInputElement>(".gridly-editor-input");

  return {
    element: <Harness />,
    cell,
    rowCount: () => {
      const count = query('.gridly-grid [role="grid"]')?.getAttribute("aria-rowcount");
      return count == null ? undefined : Number(count) - 1;
    },
    scroller: () => query(".gridly-grid")!,
    bodyTop: () => query(".gridly-grid thead")!.getBoundingClientRect().bottom,
    rowElements: () => [...document.querySelectorAll<HTMLElement>("tbody tr[data-index]")],
    sort: (column) => setSorting([{ id: columnId(column), desc: false }]),
    filter: (column, text) => setFilters([{ id: columnId(column), value: text }]),
    clearFilter: () => setFilters([]),
    // As dragging the scrollbar to the end.
    jumpToRow: () => {
      const grid = query(".gridly-grid")!;
      grid.scrollTop = grid.scrollHeight;
    },
    openEditor: async (row, column, value) => {
      await focusCell(row, column);
      key(cell(row, column)!, "F2");
      await waitFor(() => editor() !== null, "editor opened");
      typeInto(editor()!, value);
    },
    commitEdit: () => key(editor()!, "Enter"),
    focusCell,
    press: (name) => key(focused(), name, true),
    paste: (text) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", text);
      focused().dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true }));
    },
  };
}
