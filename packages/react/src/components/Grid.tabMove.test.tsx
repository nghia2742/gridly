// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { EditGrid } from "../testing/editGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import type { GridColumnDef } from "./types.js";

type Row = { id: string; name: string; qty: number };

const rows: Row[] = [
  { id: "1", name: "Apple", qty: 1 },
  { id: "2", name: "Banana", qty: 2 },
];

const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "qty", header: "Qty", editable: true, editor: "number" },
];

beforeAll(stubGridLayout);
afterEach(cleanup);

const show = (shown: GridColumnDef<Row>[] = columns) =>
  render(
    createElement(EditGrid<Row>, { data: rows, columns: shown, getRowId: (row) => row.id }),
  );
const cell = (row: number, column: number) =>
  document.querySelectorAll("tr[data-index]")[row]!.querySelectorAll("td")[column] as HTMLElement;
const focus = (row: number, column: number) => act(() => cell(row, column).focus());
/** False when the grid kept the key, true when the browser gets it. */
const tab = (shiftKey = false, extra: object = {}) =>
  fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey, ...extra });
const at = async (row: number, column: number) => {
  await waitFor(() => expect(document.activeElement).toBe(cell(row, column)));
  expect([...document.querySelectorAll("td.gridly-cell-selected")]).toEqual([cell(row, column)]);
};

describe("Tab on a cell", () => {
  it("goes along the row and on to the next one, and back with Shift", async () => {
    show();
    focus(0, 0);
    for (const [row, column] of [
      [0, 1],
      [1, 0],
      [1, 1],
    ] as const) {
      expect(tab()).toBe(false);
      await at(row, column);
    }
    for (const [row, column] of [
      [1, 0],
      [0, 1],
      [0, 0],
    ] as const) {
      expect(tab(true)).toBe(false);
      await at(row, column);
    }
  });

  it("leaves the table past the first and the last cell", async () => {
    show();
    focus(0, 0);
    expect(tab(true)).toBe(true);
    focus(1, 1);
    expect(tab()).toBe(true);
  });

  it("leaves the table after Escape", () => {
    show();
    focus(0, 0);
    fireEvent.keyDown(cell(0, 0), { key: "Escape" });
    expect(tab()).toBe(true);
  });

  it("leaves Tab with Ctrl, Alt or Cmd to the browser", () => {
    show();
    focus(0, 0);
    for (const modifier of ["ctrlKey", "altKey", "metaKey"]) {
      expect(tab(false, { [modifier]: true })).toBe(true);
    }
  });

  it("goes into a control of the cell first", () => {
    show([
      { id: "name", header: "Name", cell: () => createElement("button", null, "Open") },
      columns[1]!,
    ]);
    focus(0, 0);
    expect(tab()).toBe(true);
  });
});

describe("Tab in an editor at the end of a row", () => {
  it("saves and goes to the start of the next row, and Shift+Tab back up", async () => {
    show();
    focus(0, 1);
    fireEvent.keyDown(cell(0, 1), { key: "F2" });
    await act(async () => void tab());
    await at(1, 0);
    fireEvent.keyDown(cell(1, 0), { key: "F2" });
    await act(async () => void tab(true));
    expect(screen.queryByLabelText("Cell editor")).toBeNull();
    await at(0, 1);
  });
});
