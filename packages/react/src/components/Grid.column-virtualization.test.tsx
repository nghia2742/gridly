// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { createElement, type ComponentProps } from "react";
import { EditGrid } from "../testing/editGrid.js";
import { COLUMN, stubGridLayout } from "../testing/gridLayout.js";
import { GridCore } from "./GridCore.js";
import type { GridCellSelectionState, GridColumnDef } from "./types.js";

type Wide = Record<string, string>;

const COUNT = 100;
/** With the 800 px view of the layout stub and 100 px columns: 8 in view. */
const VISIBLE = 8;
const OVERSCAN = 3;

const ids = Array.from({ length: COUNT }, (_, index) => `c${index}`);
const columns: GridColumnDef<Wide>[] = ids.map((id) => ({
  id,
  header: id.toUpperCase(),
  editable: true,
  width: COLUMN,
}));
const rows: Wide[] = Array.from({ length: 3 }, (_, row) => ({
  id: `r${row}`,
  ...Object.fromEntries(ids.map((id, index) => [id, `${row}:${index}`])),
}));

const getRowId = (row: Wide) => row.id as string;

function renderGrid(props: Partial<ComponentProps<typeof GridCore<Wide>>> = {}, extra = columns) {
  return render(createElement(GridCore<Wide>, { data: rows, columns: extra, getRowId, ...props }));
}

const root = () => document.querySelector(".gridly-grid") as HTMLElement;
const table = () => document.querySelector("table") as HTMLElement;
const row = (index: number) => document.querySelector(`tr[data-index="${index}"]`) as HTMLElement;
/** Column indexes (zero-based) of the data cells mounted in a row. */
const mounted = (index: number) =>
  Array.from(row(index).querySelectorAll<HTMLElement>("td[data-column-index]")).map((cell) =>
    Number(cell.dataset.columnIndex),
  );
const headerIndexes = () =>
  Array.from(document.querySelectorAll<HTMLElement>("th[data-column-id]")).map((cell) =>
    Number(cell.dataset.columnIndex),
  );
const cellOf = (rowIndex: number, columnIndex: number) =>
  row(rowIndex).querySelector(`td[data-column-index="${columnIndex}"]`) as HTMLElement;
const key = (name: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? root(), { key: name, ...init });
const press = (name: string, times: number, init: KeyboardEventInit = {}) => {
  for (let count = 0; count < times; count++) key(name, init);
};

beforeEach(() => {
  stubGridLayout();
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
    get: () => 800,
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
    get: () => 400,
    configurable: true,
  });
});
afterEach(() => cleanup());

describe("column virtualization", () => {
  it("mounts every column of a small grid, with no extra attributes", () => {
    renderGrid({}, columns.slice(0, 20));
    expect(row(0).querySelectorAll("td")).toHaveLength(20);
    expect(table().hasAttribute("aria-colcount")).toBe(false);
    expect(document.querySelector("[data-column-index]")).toBeNull();
    expect(document.querySelector("td[aria-colindex]")).toBeNull();
  });

  it("mounts only the visible columns plus overscan from 30 columns", () => {
    renderGrid();
    const shown = mounted(0);
    expect(shown[0]).toBe(0);
    expect(shown).toHaveLength(VISIBLE + OVERSCAN);
    expect(headerIndexes()).toEqual(shown);
    expect(row(0).querySelectorAll("td")).toHaveLength(shown.length + 1);
  });

  it("keeps aria-colcount and aria-colindex true to the whole grid", () => {
    renderGrid();
    expect(table().getAttribute("aria-colcount")).toBe(String(COUNT));
    const cell = cellOf(0, 4);
    expect(cell.getAttribute("aria-colindex")).toBe("5");
    expect(cell.textContent).toBe("0:4");
    const header = document.querySelector('th[data-column-id="c4"]') as HTMLElement;
    expect(header.getAttribute("aria-colindex")).toBe("5");
    for (const gap of document.querySelectorAll(".gridly-spacer")) {
      expect(gap.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("keeps the widths of the columns that are left out", () => {
    renderGrid();
    const cols = Array.from(document.querySelectorAll<HTMLElement>("col"));
    const widths = cols.map((col) => Number.parseInt(col.style.width || "0", 10));
    // Mounted columns and the gap behind them add up to the whole width, except the stretch one.
    expect(cols.length).toBe(mounted(0).length + 1);
    expect(widths.reduce((sum, width) => sum + width, 0)).toBe(COUNT * COLUMN);
  });

  it("can be switched off and on", () => {
    const off = renderGrid({ columnVirtualization: false });
    expect(row(0).querySelectorAll("td")).toHaveLength(COUNT);
    expect(table().hasAttribute("aria-colcount")).toBe(false);
    off.unmount();
    renderGrid({ columnVirtualization: true }, columns.slice(0, 20));
    expect(table().getAttribute("aria-colcount")).toBe("20");
    expect(mounted(0).length).toBeLessThan(20);
  });

  it("uses columnOverscan", () => {
    renderGrid({ columnOverscan: 0 });
    expect(mounted(0)).toHaveLength(VISIBLE);
  });

  it("always mounts pinned columns, with their sticky offsets", () => {
    renderGrid({ defaultColumnPinning: { left: ["c0", "c1"], right: ["c99"] } });
    const shown = mounted(0);
    expect(shown.slice(0, 2)).toEqual([0, 1]);
    expect(shown.at(-1)).toBe(99);
    expect(cellOf(0, 1).style.left).toBe("100px");
    expect(cellOf(0, 99).style.right).toBe("0px");
    // Scroll to the middle: the pinned columns stay mounted.
    root().scrollLeft = 4000;
    fireEvent.scroll(root());
    const scrolled = mounted(0);
    expect(scrolled.slice(0, 2)).toEqual([0, 1]);
    expect(scrolled.at(-1)).toBe(99);
    expect(scrolled).toContain(40);
  });

  it("follows the scroll position", async () => {
    renderGrid();
    root().scrollLeft = 5000;
    fireEvent.scroll(root());
    await waitFor(() => expect(mounted(0)).toContain(50));
    // Column 0 holds the tab stop, so it stays mounted; its neighbours do not.
    expect(mounted(0)).not.toContain(1);
    expect(cellOf(0, 50).textContent).toBe("0:50");
  });
});

describe("keyboard and selection across unmounted columns", () => {
  // 198 key presses, each a render: up to 5 s on a busy CI runner, the default limit.
  it(
    "moves the active cell to a column that is not mounted and mounts it",
    { timeout: 20_000 },
    () => {
      renderGrid();
      fireEvent.click(cellOf(0, 0));
      press("ArrowRight", COUNT - 1);
      const last = cellOf(0, COUNT - 1);
      expect(last.getAttribute("aria-current")).toBe("true");
      expect(last.getAttribute("aria-colindex")).toBe(String(COUNT));
      expect(last.tabIndex).toBe(0);
      expect(document.activeElement).toBe(last);
      press("ArrowLeft", COUNT - 1);
      expect(cellOf(0, 0).getAttribute("aria-current")).toBe("true");
      expect(document.activeElement).toBe(cellOf(0, 0));
    },
  );

  it("steps through columns one by one past the mounted window", () => {
    renderGrid();
    fireEvent.click(cellOf(0, 0));
    for (let step = 0; step < 20; step++) key("ArrowRight");
    expect(cellOf(0, 20).getAttribute("aria-current")).toBe("true");
    expect(document.activeElement).toBe(cellOf(0, 20));
  });

  it("extends the selection to a column that is not mounted", () => {
    renderGrid();
    fireEvent.click(cellOf(0, 0));
    press("ArrowRight", 30, { shiftKey: true });
    expect(cellOf(0, 30).getAttribute("aria-selected")).toBe("true");
    expect(cellOf(0, 0).getAttribute("aria-selected")).toBe("true");
  });

  it("copies and pastes across unmounted columns", async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: (text: string) => (copied.push(text), Promise.resolve()) },
      configurable: true,
    });
    const selection: GridCellSelectionState = [
      { anchorRowId: "r0", anchorColumnId: "c0", focusRowId: "r1", focusColumnId: "c99" },
    ];
    renderGrid({ defaultCellSelection: selection });
    fireEvent.click(cellOf(0, 0));
    fireEvent.keyDown(root(), { key: "c", ctrlKey: true });
    await waitFor(() => expect(copied).toHaveLength(1));
    const lines = (copied[0] as string).split("\n");
    expect(lines[0]?.split("\t")).toHaveLength(COUNT);
    expect(lines[0]?.split("\t")[99]).toBe("0:99");
  });

  it("pastes into columns that are not mounted", async () => {
    const committed: Wide[][] = [];
    render(
      createElement(EditGrid<Wide>, {
        data: rows,
        columns,
        getRowId,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.click(cellOf(0, 0));
    press("ArrowRight", COUNT - 2);
    // Active on column 98; two columns of text reach column 99 only (clipped at the edge).
    fireEvent.paste(root(), { clipboardData: { getData: () => "X\tY" } });
    await waitFor(() => expect(committed.length).toBeGreaterThan(0));
    expect(committed[0]?.[0]?.c98).toBe("X");
    expect(committed[0]?.[0]?.c99).toBe("Y");
  });

  it("mounts the column of an open editor", () => {
    render(createElement(EditGrid<Wide>, { data: rows, columns, getRowId }));
    fireEvent.click(cellOf(0, 0));
    press("ArrowRight", COUNT - 1);
    key("F2");
    expect(document.querySelector(".gridly-cell-editing")?.getAttribute("aria-colindex")).toBe(
      String(COUNT),
    );
  });
});

describe("column changes", () => {
  it("renumbers when a column is hidden", () => {
    renderGrid({ defaultColumnVisibility: { c1: false } });
    expect(table().getAttribute("aria-colcount")).toBe(String(COUNT - 1));
    expect(cellOf(0, 1).textContent).toBe("0:2");
    expect(cellOf(0, 1).getAttribute("aria-colindex")).toBe("2");
  });

  it("follows a new column order", () => {
    renderGrid({ defaultColumnOrder: ["c5", ...ids.filter((id) => id !== "c5")] });
    expect(cellOf(0, 0).textContent).toBe("0:5");
    expect(cellOf(0, 5).textContent).toBe("0:4");
  });

  it("follows column widths", () => {
    renderGrid({ columnSizing: { c0: 400 } });
    // The first column now fills half the view, so fewer columns are in view.
    expect(mounted(0).length).toBeLessThan(VISIBLE + OVERSCAN);
  });
});
