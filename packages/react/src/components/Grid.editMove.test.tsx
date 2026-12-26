// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { EditGrid } from "../testing/editGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import type { GridColumnDef, GridSortingState } from "./types.js";

type Row = { id: string; name: string; notes: string; size: string; qty: number; due: string };

const rows: Row[] = [
  { id: "1", name: "Apple", notes: "a", size: "S", qty: 1, due: "2026-01-01" },
  { id: "2", name: "Banana", notes: "b", size: "M", qty: 2, due: "2026-02-02" },
  { id: "3", name: "Cherry", notes: "c", size: "L", qty: 3, due: "2026-03-03" },
];

const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "notes", header: "Notes", editable: true, editor: "longtext" },
  { id: "size", header: "Size", editable: true, editor: "select", options: ["S", "M", "L"] },
  { id: "qty", header: "Qty", editable: true, editor: "number" },
  { id: "due", header: "Due", editable: true, editor: "date" },
];

beforeAll(stubGridLayout);
afterEach(cleanup);

const show = (sorting: GridSortingState = []) =>
  render(
    createElement(EditGrid<Row>, {
      data: rows,
      columns,
      getRowId: (row) => row.id,
      defaultSorting: sorting,
    }),
  );
const cell = (row: number, column: number) =>
  document.querySelectorAll("tr[data-index]")[row]!.querySelectorAll("td")[column] as HTMLElement;
const editor = () => screen.queryByLabelText("Cell editor") as HTMLInputElement | null;
const press = (key: string, extra: object = {}) =>
  act(async () => void fireEvent.keyDown(document.activeElement!, { key, ...extra }));
const open = async (row: number, column: number, text?: string) => {
  act(() => cell(row, column).focus());
  await press("F2");
  if (text !== undefined) fireEvent.change(editor()!, { target: { value: text } });
};
/** The editor is gone, and this cell has the focus and is the whole selection. */
const movedTo = async (row: number, column: number) => {
  await waitFor(() => expect(editor()).toBeNull());
  expect(document.activeElement).toBe(cell(row, column));
  const selected = document.querySelectorAll("td.gridly-cell-selected");
  expect([...selected]).toEqual([cell(row, column)]);
};

describe("Enter and Tab in an open editor", () => {
  it.each([
    ["Enter", false, 2, 0],
    ["Enter", true, 0, 0],
    ["Tab", false, 1, 1],
  ])("saves and moves with %s (Shift: %s)", async (key, shiftKey, row, column) => {
    show();
    await open(1, 0, "Kiwi");
    await press(key, { shiftKey });
    await movedTo(row, column);
    expect(cell(1, 0).textContent).toBe("Kiwi");
  });

  it("goes left with Shift+Tab", async () => {
    show();
    await open(1, 1, "Ripe");
    await press("Tab", { shiftKey: true });
    await movedTo(1, 0);
    expect(cell(1, 1).textContent).toBe("Ripe");
  });

  it("moves from an unchanged value too", async () => {
    show();
    await open(0, 0);
    await press("Enter");
    await movedTo(1, 0);
  });

  it("leaves Tab to the date field, which has a stop for each of its parts", async () => {
    show();
    await open(1, 4);
    // Not cancelled, so the browser goes on to the next part.
    expect(fireEvent.keyDown(editor()!, { key: "Tab" })).toBe(true);
    expect(editor()).not.toBeNull();
    fireEvent.keyUp(editor()!, { key: "Tab" });
    // A click elsewhere after that is not a move.
    act(() => cell(2, 0).focus());
    await waitFor(() => expect(editor()).toBeNull());
    expect(document.activeElement).toBe(cell(2, 0));
  });

  it("stays on the cell at the last row and column, inside the table", async () => {
    show();
    await open(2, 4, "2026-09-09");
    await press("Enter");
    await movedTo(2, 4);
    await open(2, 3, "9");
    await press("Tab");
    await movedTo(2, 4);
  });

  it("keeps the editor open on Enter with an invalid value, and saves it on Tab", async () => {
    show();
    await open(0, 3, "many");
    await press("Enter");
    expect(editor()).not.toBeNull();
    await press("Tab", { shiftKey: true });
    await movedTo(0, 2);
    expect(cell(0, 3).textContent).toContain("many");
  });

  it("does not move when a click elsewhere ends an edit that Enter could not", async () => {
    show();
    await open(0, 3, "many");
    await press("Enter");
    act(() => cell(2, 0).focus());
    await waitFor(() => expect(editor()).toBeNull());
    expect(document.activeElement).toBe(cell(2, 0));
  });

  it("moves from a select and from a long text, where Shift+Enter is a new line", async () => {
    show();
    await open(0, 2);
    await press("Enter");
    await movedTo(1, 2);
    await open(0, 1);
    await press("Enter", { shiftKey: true });
    expect(editor()).not.toBeNull();
    await press("Enter");
    await movedTo(1, 1);
  });

  it("leaves Escape and an input method's keys alone", async () => {
    show();
    await open(1, 0, "Kiwi");
    await press("Enter", { isComposing: true });
    await press("Tab", { keyCode: 229 });
    expect(editor()).not.toBeNull();
    await press("Escape");
    expect(document.activeElement).toBe(cell(1, 0));
  });

  it("goes to the neighbour from before the save when the row is sorted away", async () => {
    show([{ id: "name", desc: false }]);
    await open(0, 0, "Zucchini");
    await press("Enter");
    // Banana was below Apple; it is now first.
    await movedTo(0, 0);
    expect(cell(0, 0).textContent).toBe("Banana");
  });
});

describe("Shift+Enter on a cell", () => {
  it("goes up, as Enter goes down", async () => {
    show();
    act(() => cell(1, 0).focus());
    await press("Enter", { shiftKey: true });
    expect(document.activeElement).toBe(cell(0, 0));
  });
});
