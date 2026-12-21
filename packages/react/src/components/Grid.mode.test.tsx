// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, useState } from "react";
import { COLUMN, ROW, stubGridLayout } from "../testing/gridLayout.js";
import { useGridForm } from "../form/useGridForm.js";
import { Grid } from "./Grid.js";
import type { GridColumnDef } from "./types.js";

beforeAll(stubGridLayout);
afterEach(cleanup);

type Row = { id: string; sku: string; name: string; stock: number };
const rows: Row[] = [
  { id: "r1", sku: "TEA-001", name: "Green tea", stock: 120 },
  { id: "r2", sku: "TEA-002", name: "Black tea", stock: 80 },
];
const editable: GridColumnDef<Row>[] = [
  { id: "sku", header: "SKU", editable: true },
  { id: "name", header: "Name", editable: true },
  { id: "stock", header: "Stock", editable: true },
];
const readOnly: GridColumnDef<Row>[] = editable.map((column) => ({ ...column, editable: false }));
const getRowId = (row: Row) => row.id;

const cell = (row: number, column: number) =>
  document.querySelector(`tr[data-index="${row}"]`)?.children[column] as HTMLElement;

describe("Grid without editable columns", () => {
  it("is a read-only table: no fill handle, no action bar, no error list", () => {
    render(createElement(Grid<Row>, { data: rows, columns: readOnly, getRowId }));
    fireEvent.mouseDown(cell(0, 0));
    fireEvent.mouseUp(cell(0, 0));
    expect(document.querySelector(".gridly-fill-handle")).toBeNull();
    expect(document.querySelector(".gridly-form-actions")).toBeNull();
    expect(document.querySelector(".gridly-error-list")).toBeNull();
  });

  it("opens no editor on double click", () => {
    render(createElement(Grid<Row>, { data: rows, columns: readOnly, getRowId }));
    fireEvent.doubleClick(cell(0, 0));
    expect(document.querySelector(".gridly-editor-input")).toBeNull();
  });
});

describe("Grid with editable columns", () => {
  it("is a form: the action bar and error list show, and Save sends the changes", async () => {
    const onSubmit = vi.fn(() => undefined);
    render(createElement(Grid<Row>, { data: rows, columns: editable, getRowId, onSubmit }));
    expect(screen.getByText("No changes")).toBeTruthy();
    fireEvent.mouseDown(cell(0, 1));
    fireEvent.doubleClick(cell(0, 1));
    const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Matcha" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(screen.getByText(/1 changed cell/)).toBeTruthy());
    await act(async () => {
      fireEvent.click(screen.getByText("Save changes"));
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const calls = onSubmit.mock.calls as unknown as [{ changes: unknown[] }][];
    expect(calls[0]?.[0].changes).toEqual([
      { rowId: "r1", columnId: "name", previous: "Green tea", next: "Matcha" },
    ]);
  });

  it("keeps a value a column rejects and marks the cell, when dragging across columns", async () => {
    const columns = editable.map((column) =>
      column.id === "stock"
        ? {
            ...column,
            validate: (value: unknown) => (typeof value === "number" ? null : "Enter a number"),
          }
        : column,
    );
    render(createElement(Grid<Row>, { data: rows, columns, getRowId }));
    fireEvent.mouseDown(cell(0, 0));
    fireEvent.mouseUp(cell(0, 0));
    const handle = document.querySelector(".gridly-fill-handle") as HTMLElement;
    const to = { clientX: 2 * COLUMN + 50, clientY: ROW + 17, pointerId: 1 };
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, isPrimary: true });
    fireEvent.pointerMove(window, to);
    fireEvent.pointerUp(window, to);
    await waitFor(() => expect(cell(0, 2).textContent).toContain("TEA-001"));
    expect(cell(0, 2).className).toContain("gridly-cell-invalid");
    expect(screen.getByText(/Row 1, Stock/)).toBeTruthy();
  });

  it("can hide the default bar", () => {
    render(createElement(Grid<Row>, { data: rows, columns: editable, getRowId, actions: false }));
    expect(document.querySelector(".gridly-form-actions")).toBeNull();
    expect(document.querySelector(".gridly-error-list")).toBeNull();
  });

  it("renders renderActions with the running form", () => {
    render(
      createElement(Grid<Row>, {
        data: rows,
        columns: editable,
        getRowId,
        renderActions: (form) => createElement("p", null, `custom ${form.changes.length}`),
      }),
    );
    expect(screen.getByText("custom 0")).toBeTruthy();
    expect(document.querySelector(".gridly-form-actions")).toBeNull();
  });

  it("starts again from a new data array", async () => {
    let next: (data: Row[]) => void = () => undefined;
    function Harness() {
      const [data, setData] = useState(rows);
      next = setData;
      return createElement(Grid<Row>, { data, columns: editable, getRowId });
    }
    render(createElement(Harness));
    await act(async () => next([{ id: "r9", sku: "NEW-1", name: "Fresh", stock: 1 }]));
    expect(screen.getByText("NEW-1")).toBeTruthy();
    expect(screen.queryByText("TEA-001")).toBeNull();
  });
});

describe("Grid with a form you run yourself", () => {
  it("follows useGridForm's gridProps and shows no default bar", () => {
    function Harness() {
      const form = useGridForm<Row>({ initialData: rows, columns: editable, getRowId });
      return createElement(Grid<Row>, { ...form.gridProps });
    }
    render(createElement(Harness));
    expect(screen.getByText("TEA-001")).toBeTruthy();
    expect(document.querySelector(".gridly-form-actions")).toBeNull();
  });
});

describe("the save message", () => {
  it("is cleared by the next edit", async () => {
    render(
      createElement(Grid<Row>, {
        data: rows,
        columns: editable,
        getRowId,
        onSubmit: () => undefined,
      }),
    );
    const edit = async (text: string) => {
      fireEvent.mouseDown(cell(0, 1));
      fireEvent.doubleClick(cell(0, 1));
      const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
      fireEvent.change(input, { target: { value: text } });
      fireEvent.keyDown(input, { key: "Enter" });
      await waitFor(() => expect(document.querySelector(".gridly-editor-input")).toBeNull());
    };
    await edit("One");
    await act(async () => {
      fireEvent.click(screen.getByText("Save changes"));
    });
    await waitFor(() => expect(screen.getByText(/Saved/)).toBeTruthy());
    await edit("Two");
    await waitFor(() => expect(screen.queryByText(/Saved/)).toBeNull());
  });
});
