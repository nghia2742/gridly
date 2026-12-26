// @vitest-environment jsdom

// Guards the memoised rows: only rows whose own facts change render again, and custom cells also
// when the consumer renders.

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cellTypeOf } from "../cellTypes/index.js";
import { EditGrid } from "../testing/editGrid.js";
import { ROW, stubGridLayout } from "../testing/gridLayout.js";
import { Grid } from "./Grid.js";
import type { GridColumnDef } from "./types.js";

type Item = { id: string; name: string; note: string };

const data: Item[] = Array.from({ length: 500 }, (_, index) => ({
  id: `i${index}`,
  name: `Name ${index}`,
  note: `Note ${index}`,
}));

/** How often the custom cell of each row rendered since the last `taken`. */
let renders = new Map<string, number>();
const taken = (): string[] => {
  const rows = [...renders.keys()];
  renders = new Map();
  return rows;
};

const makeColumns = (suffix = ""): GridColumnDef<Item>[] => [
  {
    id: "name",
    header: "Name",
    editable: true,
    cell: ({ value, rowId }) => {
      renders.set(rowId, (renders.get(rowId) ?? 0) + 1);
      return `${String(value)}${suffix}`;
    },
  },
  { id: "note", header: "Note", editable: true },
];

const columns = makeColumns();
const getRowId = (item: Item) => item.id;

const cell = (row: number, column: number) =>
  document.querySelectorAll<HTMLElement>(`tr[data-index="${row}"] td.gridly-cell`)[column]!;
const click = (row: number, column: number) => {
  fireEvent.mouseDown(cell(row, column));
  fireEvent.mouseUp(cell(row, column));
  fireEvent.click(cell(row, column));
};
const grid = () => document.querySelector(".gridly-grid") as HTMLElement;

beforeEach(stubGridLayout);
afterEach(() => {
  cleanup();
  renders = new Map();
});

describe("memoised rows", () => {
  it("renders only the new rows when scrolling", async () => {
    render(createElement(EditGrid<Item>, { data, columns, getRowId }));
    const mounted = new Set(taken());
    await act(async () => {
      grid().scrollTop = 3 * ROW;
    });
    const after = taken();
    expect(after.length).toBeGreaterThan(0);
    expect(after.length).toBeLessThanOrEqual(3);
    expect(after.filter((id) => mounted.has(id))).toEqual([]);
  });

  it("renders two rows when the active cell moves", () => {
    render(createElement(EditGrid<Item>, { data, columns, getRowId }));
    click(2, 0);
    taken();
    click(4, 0);
    expect(taken().sort()).toEqual(["i2", "i4"]);
    fireEvent.keyDown(cell(4, 0), { key: "ArrowDown" });
    expect(taken().sort()).toEqual(["i4", "i5"]);
  });

  it("renders only the touched row on an edit", async () => {
    render(createElement(EditGrid<Item>, { data, columns, getRowId }));
    click(3, 1);
    fireEvent.doubleClick(cell(3, 1));
    taken();
    const input = document.querySelector<HTMLInputElement>(".gridly-editor-input")!;
    fireEvent.input(input, { target: { value: "Changed" } });
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
      fireEvent.submit(input.closest("form")!);
    });
    expect(cell(3, 1).textContent).toBe("Changed");
    expect(taken()).toEqual(["i3"]);
  });

  it("renders every row again for new columns", () => {
    const view = render(createElement(EditGrid<Item>, { data, columns, getRowId }));
    const mounted = taken().length;
    view.rerender(createElement(EditGrid<Item>, { data, columns: makeColumns("!"), getRowId }));
    expect(taken().length).toBe(mounted);
    expect(cell(1, 0).textContent).toBe("Name 1!");
  });

  it("renders only the custom cells again when the parent does", () => {
    const view = render(createElement(EditGrid<Item>, { data, columns, getRowId }));
    const mounted = taken().length;
    const builtIn = vi.spyOn(cellTypeOf(columns[1]!), "format");
    view.rerender(createElement(EditGrid<Item>, { data, columns, getRowId }));
    expect(taken().length).toBe(mounted);
    expect(builtIn).not.toHaveBeenCalled();
    builtIn.mockRestore();
  });

  it("runs a custom cell that reads the parent's state again, in a grid that owns its form", async () => {
    const onSubmit = () => {};
    let suffix = "";
    const reading: GridColumnDef<Item>[] = [
      {
        id: "name",
        header: "Name",
        editable: true,
        cell: ({ value, rowId }) => {
          renders.set(rowId, (renders.get(rowId) ?? 0) + 1);
          return `${String(value)}${suffix}`;
        },
      },
      { id: "note", header: "Note", editable: true },
    ];
    const grid = () =>
      createElement(Grid<Item>, { data, columns: reading, getRowId, onSubmit, height: 400 });
    const view = render(grid());
    click(3, 1);
    fireEvent.doubleClick(cell(3, 1));
    taken();
    const input = document.querySelector<HTMLInputElement>(".gridly-editor-input")!;
    fireEvent.input(input, { target: { value: "Changed" } });
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
      fireEvent.submit(input.closest("form")!);
    });
    // The form's own state is not the parent's: only the edited row renders.
    expect(taken()).toEqual(["i3"]);
    suffix = " (new)";
    view.rerender(grid());
    expect(cell(1, 0).textContent).toBe("Name 1 (new)");
  });

  it("shows rows of another data array that were changed in place", async () => {
    const own = data.map((item) => ({ ...item }));
    const view = render(createElement(EditGrid<Item>, { data: own, columns, getRowId }));
    own[1]!.name = "Mutated";
    view.rerender(createElement(EditGrid<Item>, { data: [...own], columns, getRowId }));
    await act(() => Promise.resolve());
    expect(cell(1, 0).textContent).toBe("Mutated");
  });
});
