// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Grid } from "../components/Grid.js";
import type { GridColumnDef } from "../components/types.js";
import { importCsv } from "../csv/csv.js";

beforeAll(() => {
  for (const side of ["clientHeight", "clientWidth"]) {
    Object.defineProperty(HTMLElement.prototype, side, { get: () => 800, configurable: true });
  }
});
afterEach(cleanup);

type Row = { id: string; a: unknown };
type Column = Omit<GridColumnDef<Row>, "id">;

function show(column: Column, value: unknown = "x", onSubmit = vi.fn()) {
  render(
    createElement(Grid<Row>, {
      data: [{ id: "r1", a: value }],
      columns: [{ id: "a", header: "Name", editable: true, ...column }],
      getRowId: (row) => row.id,
      createRow: () => ({ id: "new", a: column.editor === "number" ? undefined : "" }),
      onSubmit,
      toolbar: true,
    }),
  );
  return onSubmit;
}

const isMarked = () => {
  const header = screen.getByRole("columnheader", { name: /Name/ });
  const mark = header.querySelector(".gridly-header-required") !== null;
  expect(header.getAttribute("aria-required")).toBe(mark ? "true" : null);
  return mark;
};
const cell = () => document.querySelector("tbody td[data-column-id='a'], tbody td.gridly-cell")!;
const clear = () => {
  fireEvent.mouseDown(cell(), { button: 0 });
  fireEvent.click(cell());
  fireEvent.keyDown(cell(), { key: "Delete" });
};
const errors = () =>
  [...document.querySelectorAll("tbody td[aria-invalid='true']")].map((each) => each.textContent);

describe("the mark of a column that must be filled in", () => {
  it.each<[string, Column, unknown, boolean]>([
    ["plain text", {}, "x", false],
    ["validate refuses empty", { validate: (v) => (v === "" ? "No" : null) }, "x", true],
    ["a schema that refuses empty", { schema: z.string().min(1) }, "x", true],
    ["an optional number", { editor: "number", schema: z.number().optional() }, 1, false],
    ["a number", { editor: "number" }, 1, true],
    ["a number without an editor", {}, 1, true],
    ["a date", { editor: "date" }, "2026-01-01", false],
    ["a checkbox", { editor: "checkbox" }, true, false],
    ["required", { required: true }, "x", true],
    ["required: false wins", { required: false, validate: () => "No" }, "x", false],
    [
      "a rule that needs the row",
      { validate: (v, row) => (String(v) < String(row.a) ? "No" : null) },
      "x",
      false,
    ],
    ["a locked column", { required: true, editable: false }, "x", false],
  ])("%s", (_name, column, value, marked) => {
    show(column, value);
    expect(isMarked()).toBe(marked);
  });

  it("keeps the name of the sort button", () => {
    show({ required: true });
    expect(screen.getByRole("button", { name: "Name" })).toBeTruthy();
  });
});

describe("required", () => {
  it("makes a cleared cell an error before the column's own rule", () => {
    const validate = vi.fn(() => null);
    show({ required: true, validate });
    validate.mockClear();
    clear();
    expect(errors()).toHaveLength(1);
    expect(document.body.textContent).toContain("1 error");
    expect(validate).not.toHaveBeenCalled();
  });

  it("false lets a number be cleared and saved", async () => {
    const onSubmit = show({ required: false, editor: "number" }, 5);
    clear();
    expect(errors()).toHaveLength(0);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Save/ })));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("blocks a new row nobody filled in", async () => {
    const onSubmit = show({ required: true });
    fireEvent.click(screen.getByRole("button", { name: /Add row/ }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: /Save/ })));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(errors()).toHaveLength(1);
  });

  it("false lets a CSV file leave a number out", () => {
    const columns: GridColumnDef[] = [{ id: "a" }, { id: "n", editor: "number", required: false }];
    expect(importCsv("x,", columns)).toMatchObject({ ok: true, rows: [{ a: "x", n: "" }] });
  });
});
