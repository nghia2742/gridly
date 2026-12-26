// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { EditGrid } from "../testing/editGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import type { GridColumnDef } from "./types.js";

type Row = { id: string; a: string; b: string; locked: boolean };
const rows: Row[] = Array.from({ length: 30 }, (_, i) => ({
  id: `r${i}`,
  a: `a${i}`,
  b: `b${i}`,
  locked: i === 1,
}));
const columns: GridColumnDef<Row>[] = [
  { id: "a", header: "A", editable: (row) => !row.locked },
  { id: "b", header: "B", editable: true },
];

beforeAll(stubGridLayout);
afterEach(cleanup);

function setup(cols = columns) {
  const onDataChange = vi.fn();
  render(
    createElement(EditGrid<Row>, {
      data: rows,
      columns: cols,
      getRowId: (r) => r.id,
      onDataChange,
    }),
  );
  return () => onDataChange.mock.lastCall?.[0] as Row[] | undefined;
}
const cell = (text: string) => screen.getByText(text).closest("td") as HTMLElement;
const press = (key: string, extra = {}) =>
  fireEvent.keyDown(document.activeElement as HTMLElement, { key, ...extra });
const activeText = () => document.querySelector(".gridly-cell-active")?.textContent;
const selectedCount = () => document.querySelectorAll('[aria-selected="true"]').length;
const paste = (text: string) =>
  fireEvent.paste(document.activeElement as HTMLElement, {
    clipboardData: { getData: () => text },
  });

describe("clearing cells", () => {
  it("empties the selection in one undo step and keeps it selected", () => {
    const last = setup();
    fireEvent.click(cell("a2"));
    fireEvent.mouseDown(cell("a2"));
    fireEvent.mouseUp(cell("a2"));
    press("ArrowRight", { shiftKey: true });
    press("Delete");
    expect(last()?.[2]).toMatchObject({ a: "", b: "" });
    expect(selectedCount()).toBe(2);
    press("z", { ctrlKey: true });
    expect(last()?.[2]).toMatchObject({ a: "a2", b: "b2" });
  });

  it("Backspace skips a locked cell and says so when nothing is left", () => {
    const last = setup();
    fireEvent.mouseDown(cell("a1"));
    press("Backspace");
    expect(last()).toBeUndefined();
    expect(screen.getByRole("alert").textContent).toContain("read-only");
  });
});

describe("moving further than one cell", () => {
  it("goes to row and grid edges and by pages", () => {
    setup();
    fireEvent.mouseDown(cell("a2"));
    press("End");
    expect(activeText()).toBe("b2");
    press("Home");
    expect(activeText()).toBe("a2");
    press("PageDown");
    expect(activeText()).not.toBe("a2");
    press("End", { ctrlKey: true });
    expect(activeText()).toBe("b29");
    press("ArrowUp", { ctrlKey: true });
    expect(activeText()).toBe("b0");
    press("ArrowLeft", { metaKey: true });
    expect(activeText()).toBe("a0");
  });

  it("extends with Shift and selects everything with Ctrl+A", async () => {
    setup();
    fireEvent.mouseDown(cell("a0"));
    press("End", { shiftKey: true });
    await waitFor(() => expect(selectedCount()).toBe(2));
    press("a", { ctrlKey: true });
    await waitFor(() => {
      const shown = document.querySelectorAll('td[role="gridcell"]').length;
      expect(selectedCount()).toBe(shown);
    });
  });
});

describe("pasting into a selection", () => {
  it("repeats one value over the whole selection, except locked cells", () => {
    const last = setup();
    fireEvent.mouseDown(cell("a0"));
    press("ArrowDown", { shiftKey: true });
    press("ArrowDown", { shiftKey: true });
    paste("x");
    expect(
      last()
        ?.slice(0, 4)
        .map((row) => row.a),
    ).toEqual(["x", "a1", "x", "a3"]);
  });

  it("pastes a block once when the selection is not a multiple of it", () => {
    const last = setup();
    fireEvent.mouseDown(cell("b0"));
    press("ArrowDown", { shiftKey: true });
    press("ArrowDown", { shiftKey: true });
    paste("x\ny");
    expect(
      last()
        ?.slice(0, 4)
        .map((row) => row.b),
    ).toEqual(["x", "y", "b2", "b3"]);
  });
});

describe("rules that read the row", () => {
  it("checks an untouched cell again when its row changes", () => {
    const rule = (value: unknown, row: Row) => (value === row.a ? "Same as A" : null);
    setup([columns[0]!, { ...columns[1]!, validate: rule }]);
    fireEvent.mouseDown(cell("a3"));
    paste("b3");
    expect(document.querySelectorAll('td[aria-invalid="true"]')).toHaveLength(1);
  });

  it("does not open the editor of a locked cell", () => {
    setup();
    fireEvent.doubleClick(cell("a1"));
    expect(screen.queryByLabelText("Cell editor")).toBeNull();
    fireEvent.doubleClick(cell("a2"));
    expect(screen.getByLabelText("Cell editor")).toBeTruthy();
  });
});
