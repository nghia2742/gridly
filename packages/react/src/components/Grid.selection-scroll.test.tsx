// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { COLUMN, HEIGHT, ROW, stubGridLayout } from "../testing/gridLayout.js";
import { GridCore as Grid } from "./GridCore.js";
import type { GridCellSelectionState } from "./types.js";

beforeAll(() => {
  stubGridLayout();
  Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
    if (typeof options === "object" && options.top !== undefined) this.scrollTop = options.top;
  } as typeof Element.prototype.scrollTo;
});
afterEach(cleanup);

type Row = { id: string; name: string; note: string };
const rows: Row[] = Array.from({ length: 10_000 }, (_, i) => ({
  id: `r${i}`,
  name: `n${i}`,
  note: `t${i}`,
}));
const columns = [
  { id: "name", header: "Name" },
  { id: "note", header: "Note" },
];

let selection: GridCellSelectionState = [];
function show() {
  selection = [];
  render(
    createElement(Grid<Row>, {
      data: rows,
      columns,
      getRowId: (row) => row.id,
      onCellSelectionChange: (next) => {
        selection = next;
      },
    }),
  );
}

const grid = () => document.querySelector(".gridly-grid") as HTMLElement;
const cell = (row: number, column: number) =>
  document.querySelector(`tr[data-index="${row}"]`)?.children[column] as HTMLElement;
const at = (row: number, column: number) => ({
  clientX: column * COLUMN + 50,
  clientY: ROW + row * ROW + 17,
  buttons: 1,
});
const below = { clientX: 150, clientY: HEIGHT + 200, buttons: 1 };
const focusRow = () => Number(selection.at(-1)?.focusRowId.slice(1));
const pause = () => new Promise((resolve) => setTimeout(resolve, 60));

async function dragBelow(rowsToPass: number) {
  fireEvent.mouseDown(cell(2, 0), at(2, 0));
  fireEvent.mouseMove(window, below);
  await waitFor(() => expect(focusRow()).toBeGreaterThan(rowsToPass), { timeout: 5000 });
}

/** Releases the button and waits until React has rendered the last frame of the drag. */
async function release() {
  fireEvent.mouseUp(window);
  await waitFor(() => expect(cell(focusRow(), 0)?.className).toContain("gridly-cell-selected"));
}

describe("selection drag past the visible rows", () => {
  it("scrolls and extends the range, keeps the anchor, and stops on release", async () => {
    show();
    await dragBelow(60);
    await release();
    const stopped = { top: grid().scrollTop, row: focusRow() };
    await pause();
    expect(grid().scrollTop).toBe(stopped.top);
    expect(focusRow()).toBe(stopped.row);
    expect(selection).toEqual([
      {
        anchorRowId: "r2",
        anchorColumnId: "name",
        focusRowId: `r${stopped.row}`,
        focusColumnId: "note",
      },
    ]);
  });

  it("copies every row of the range, also those that were unmounted", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    show();
    await dragBelow(60);
    await release();
    const last = focusRow();
    expect(cell(30, 0)).toBeUndefined();
    fireEvent.keyDown(document.activeElement as Element, { key: "c", ctrlKey: true });
    const expected = rows.slice(2, last + 1).map((row) => `${row.name}\t${row.note}`);
    expect(writeText).toHaveBeenCalledWith(expected.join("\n"));
  });

  it("keeps native text selection off on every cell of the range", async () => {
    show();
    await dragBelow(40);
    const cells = Array.from(document.querySelectorAll<HTMLElement>(".gridly-cell-selected"));
    expect(cells.length).toBeGreaterThan(10);
    expect(cells.every((entry) => entry.style.userSelect === "none")).toBe(true);
    fireEvent.mouseUp(window);
  });

  it("does not scroll for a click, a sideways drag, or a button released elsewhere", async () => {
    show();
    const lastRow = 9;
    fireEvent.mouseDown(cell(lastRow, 0), at(lastRow, 0));
    await pause();
    fireEvent.mouseMove(window, at(lastRow, 1));
    await pause();
    fireEvent.mouseMove(window, { ...below, buttons: 0 });
    await pause();
    fireEvent.mouseMove(window, below);
    await pause();
    expect(grid().scrollTop).toBe(0);
    expect(focusRow()).toBe(lastRow);
  });
});

describe("Shift+Arrow", () => {
  const extend = (key: string) =>
    fireEvent.keyDown(document.activeElement as Element, { key, shiftKey: true });

  it("scrolls the extended edge into view and leaves the active cell", () => {
    show();
    fireEvent.mouseDown(cell(0, 0), at(0, 0));
    fireEvent.mouseUp(window);
    for (let i = 0; i < 30; i += 1) extend("ArrowDown");
    expect(focusRow()).toBe(30);
    const rect = cell(30, 0).getBoundingClientRect();
    expect(rect.bottom).toBeLessThanOrEqual(HEIGHT);
    expect(rect.top).toBeGreaterThanOrEqual(0);
    expect(cell(0, 0).className).toContain("gridly-cell-active");
  });

  it("returns to the edge after the user scrolled far away", async () => {
    show();
    fireEvent.mouseDown(cell(5, 0), at(5, 0));
    fireEvent.mouseUp(window);
    extend("ArrowDown");
    grid().scrollTop = 5000 * ROW;
    await waitFor(() => expect(cell(5000, 0)).toBeDefined());
    extend("ArrowDown");
    await waitFor(() => expect(grid().scrollTop).toBeLessThan(10 * ROW));
    expect(cell(7, 0).className).toContain("gridly-cell-selected");
  });
});
