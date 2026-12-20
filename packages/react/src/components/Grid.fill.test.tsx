// @vitest-environment jsdom

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, useState, type ComponentProps } from "react";
import { z } from "zod";
import { Grid } from "./Grid.js";
import type { GridCellSelectionState, GridColumnDef } from "./types.js";

const ROW = 35;
const COLUMN = 100;
const HEIGHT = 400;

// A simple layout: a header row, then rows of equal height, columns of equal width.
beforeAll(() => {
  for (const [name, value] of [
    ["clientHeight", HEIGHT],
    ["clientWidth", 800],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, name, { get: () => value, configurable: true });
  }
  const scrollTops = new WeakMap<Element, number>();
  Object.defineProperty(HTMLElement.prototype, "scrollTop", {
    configurable: true,
    get(this: HTMLElement) {
      return scrollTops.get(this) ?? 0;
    },
    set(this: HTMLElement, value: number) {
      scrollTops.set(this, Math.max(0, value));
      this.dispatchEvent(new Event("scroll"));
    },
  });
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const row = this.closest("tr");
    if (row?.dataset.index === undefined) return new DOMRect(0, 0, 800, HEIGHT);
    const scrolled = (this.closest(".gridly-grid") as HTMLElement).scrollTop;
    const top = ROW + Number(row.dataset.index) * ROW - scrolled;
    return this instanceof HTMLTableCellElement
      ? new DOMRect(this.cellIndex * COLUMN, top, COLUMN, ROW)
      : new DOMRect(0, top, 800, ROW);
  };
});
afterEach(cleanup);

type Row = { id: string; name: string; qty: number | undefined; note: string; code: string };
const rows: Row[] = Array.from({ length: 8 }, (_, i) => ({
  id: `r${i}`,
  name: `n${i}`,
  qty: i,
  note: `t${i}`,
  code: `c${i}`,
}));
const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "qty", header: "Qty", editable: true },
  { id: "note", header: "Note", editable: true },
  { id: "code", header: "Code" },
];

let current: Row[] = [];
let selection: GridCellSelectionState = [];
let setRows: (next: Row[]) => void = () => undefined;
const changed = vi.fn<(next: Row[]) => void>();
beforeEach(() => {
  changed.mockClear();
  selection = [];
});

function show(props: Partial<ComponentProps<typeof Grid<Row>>> = {}, initial = rows) {
  function Harness() {
    const [data, setData] = useState(initial);
    current = data;
    setRows = setData;
    return createElement(Grid<Row>, {
      data,
      columns,
      getRowId: (row) => row.id,
      onCellSelectionChange: (next) => {
        selection = next;
      },
      onDataChange: (next) => {
        changed(next);
        setData(next);
      },
      ...props,
    });
  }
  render(createElement(Harness));
}

const cell = (row: number, column: number) =>
  document.querySelector(`tr[data-index="${row}"]`)?.children[column] as HTMLElement;
const handle = () => document.querySelector(".gridly-fill-handle") as HTMLElement;
const at = (row: number, column: number) => ({
  clientX: column * COLUMN + 50,
  clientY: ROW + row * ROW + 17,
  pointerId: 1,
});
const preview = () => document.querySelectorAll(".gridly-cell-fill-target").length;

function select(from: [number, number], to: [number, number] = from) {
  fireEvent.mouseDown(cell(...from));
  if (to !== from) fireEvent.mouseEnter(cell(...to));
  fireEvent.mouseUp(cell(...to));
}

function grab() {
  fireEvent.pointerDown(handle(), { button: 0, pointerId: 1, isPrimary: true });
}

function fill(to: [number, number]) {
  grab();
  fireEvent.pointerMove(window, at(...to));
  fireEvent.pointerUp(window, at(...to));
}

const values = (field: keyof Row) => current.map((row) => row[field]);
const undo = () =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "z", ctrlKey: true });

describe("fill handle", () => {
  it("sits on the bottom-right cell of the selected range", () => {
    show();
    expect(handle()).toBeNull();
    select([1, 0], [2, 1]);
    expect(document.querySelectorAll(".gridly-fill-handle")).toHaveLength(1);
    expect(handle().closest("td")).toBe(cell(2, 1));
  });

  it("is hidden for read-only columns, several ranges, an open editor, or no onDataChange", () => {
    show();
    select([0, 3]);
    expect(handle()).toBeNull();
    select([0, 0]);
    fireEvent.mouseDown(cell(3, 0), { ctrlKey: true });
    fireEvent.mouseUp(cell(3, 0));
    expect(handle()).toBeNull();
    select([0, 0]);
    fireEvent.doubleClick(cell(0, 0));
    expect(handle()).toBeNull();
    cleanup();
    render(createElement(Grid<Row>, { data: rows, columns }));
    select([0, 0]);
    expect(handle()).toBeNull();
  });

  it("does not select, move focus or open the editor when pressed", () => {
    show();
    select([0, 0], [2, 1]);
    const before = selection;
    expect(fireEvent.mouseDown(handle())).toBe(false);
    fireEvent.click(handle());
    fireEvent.doubleClick(handle());
    expect(selection).toEqual(before);
    expect(document.activeElement).toBe(cell(0, 0));
    expect(document.querySelector(".gridly-editor-input")).toBeNull();
  });
});

describe("drag to fill", () => {
  it("copies one cell down, as one change, and undoes it in one step", () => {
    show();
    select([1, 0]);
    fill([4, 0]);
    expect(values("name")).toEqual(["n0", "n1", "n1", "n1", "n1", "n5", "n6", "n7"]);
    expect(changed).toHaveBeenCalledTimes(1);
    undo();
    expect(current).toEqual(rows);
  });

  it("repeats the selected pattern over several columns and keeps value types", () => {
    show();
    select([0, 0], [1, 1]);
    fill([6, 1]);
    expect(values("name")).toEqual(["n0", "n1", "n0", "n1", "n0", "n1", "n0", "n7"]);
    expect(values("qty")).toEqual([0, 1, 0, 1, 0, 1, 0, 7]);
  });

  it("fills up, right and left", () => {
    show();
    select([4, 0], [5, 0]);
    fill([1, 0]);
    expect(values("name").slice(0, 6)).toEqual(["n0", "n5", "n4", "n5", "n4", "n5"]);
    select([7, 2]);
    fill([7, 0]);
    // Qty holds numbers, so the text is rejected as a whole.
    expect(screen.getByRole("alert").textContent).toMatch(/^Fill rejected/);
    expect(current[7]).toEqual(rows[7]);
    cleanup();
    show({ columns: [columns[0]!, columns[2]!] });
    select([0, 0]);
    fill([0, 1]);
    expect(current[0]).toEqual({ ...rows[0], note: "n0" });
    select([2, 1]);
    fill([2, 0]);
    expect(current[2]).toEqual({ ...rows[2], name: "t2" });
  });

  it("previews the target and changes nothing before release", () => {
    show();
    select([0, 0], [0, 1]);
    grab();
    fireEvent.pointerMove(window, at(3, 0));
    expect(preview()).toBe(6);
    fireEvent.pointerMove(window, at(1, 0));
    expect(preview()).toBe(2);
    expect(changed).not.toHaveBeenCalled();
    fireEvent.pointerUp(window, at(1, 0));
    expect(preview()).toBe(0);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("selects source and target afterwards and keeps the active cell", () => {
    show();
    select([1, 0]);
    fill([3, 0]);
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(3);
    expect(handle().closest("td")).toBe(cell(3, 0));
    expect(cell(1, 0).className).toContain("gridly-cell-active");
    expect(document.activeElement).toBe(cell(1, 0));
    // The enlarged range is the next pattern.
    fill([4, 0]);
    expect(values("name").slice(0, 5)).toEqual(["n0", "n1", "n1", "n1", "n1"]);
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
    ["a cancelled pointer", () => fireEvent.pointerCancel(window, { pointerId: 1 })],
    ["losing the window", () => fireEvent.blur(window)],
    ["a data change", () => act(() => setRows(current.map((row) => ({ ...row, code: "new" }))))],
  ])("is cancelled by %s without changing anything", (_name, cancel) => {
    show();
    select([0, 0]);
    grab();
    fireEvent.pointerMove(window, at(3, 0));
    expect(preview()).toBe(3);
    cancel();
    expect(preview()).toBe(0);
    fireEvent.pointerUp(window, at(3, 0));
    expect(changed).not.toHaveBeenCalled();
    expect(values("name")).toEqual(rows.map((row) => row.name));
  });

  it("keeps the selection when Escape cancels, and can start again", () => {
    show();
    select([0, 0], [1, 0]);
    grab();
    fireEvent.pointerMove(window, at(3, 0));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(2);
    fireEvent.pointerUp(window, at(3, 0));
    fill([2, 0]);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("does nothing when released on the source or pressed without moving", () => {
    show();
    select([0, 0], [2, 0]);
    grab();
    fireEvent.pointerUp(window, { ...at(2, 0), clientX: 0, clientY: 0 });
    grab();
    fireEvent.pointerMove(window, at(5, 0));
    fireEvent.pointerMove(window, at(1, 0));
    fireEvent.pointerUp(window, at(1, 0));
    expect(changed).not.toHaveBeenCalled();
  });

  it("ignores other pointers and buttons", () => {
    show();
    select([0, 0]);
    fireEvent.pointerDown(handle(), { button: 2, pointerId: 1 });
    fireEvent.pointerMove(window, at(3, 0));
    expect(preview()).toBe(0);
    grab();
    fireEvent.pointerMove(window, { ...at(3, 0), pointerId: 2 });
    expect(preview()).toBe(0);
  });
});

describe("fill rules", () => {
  it("skips read-only columns and keeps the pattern aligned", () => {
    show({ columns: [columns[0]!, { id: "code", header: "Code" }, columns[2]!] });
    select([0, 0], [0, 2]);
    fill([1, 2]);
    expect(current[1]).toEqual({ ...rows[1], name: "n0", note: "t0" });
  });

  it("reports an error when every target cell is read-only", () => {
    show();
    select([0, 2]);
    fill([0, 3]);
    expect(screen.getByRole("alert").textContent).toMatch(/read-only/);
    expect(changed).not.toHaveBeenCalled();
  });

  it("rejects the whole fill when one value fails validation", () => {
    const note = { ...columns[2]!, schema: z.string().startsWith("t", "Must start with t") };
    show({ columns: [columns[0]!, note] });
    select([0, 0]);
    fill([0, 1]);
    expect(screen.getByRole("alert").textContent).toBe("Fill rejected: Must start with t");
    expect(changed).not.toHaveBeenCalled();
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(1);
  });

  it("fills a number into an empty cell of a column without an editor kind", () => {
    show(
      {},
      rows.map((row, i) => (i === 2 ? { ...row, qty: undefined } : row)),
    );
    select([1, 1]);
    fill([2, 1]);
    expect(current[2]?.qty).toBe(1);
  });

  it("fills in visual order while sorted, and clears a selection whose rows moved", () => {
    show({ defaultSorting: [{ id: "name", desc: true }] });
    select([0, 0]); // n7
    fill([2, 0]);
    expect(values("name")).toEqual(["n0", "n1", "n2", "n3", "n4", "n7", "n7", "n7"]);
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(0);
  });

  it("leaves rows hidden by a filter alone", () => {
    show(
      {},
      rows.map((row, i) => ({ ...row, name: i % 2 === 0 ? "even" : "odd" })),
    );
    fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "even" } });
    select([0, 2]);
    fill([2, 2]);
    expect(values("note")).toEqual(["t0", "t1", "t0", "t3", "t0", "t5", "t6", "t7"]);
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(3);
  });

  it("proposes the new selection to a controlled grid", () => {
    const onCellSelectionChange = vi.fn();
    const range = {
      anchorRowId: "r0",
      anchorColumnId: "name",
      focusRowId: "r0",
      focusColumnId: "name",
    };
    show({ cellSelection: [range], onCellSelectionChange });
    fill([2, 0]);
    expect(onCellSelectionChange).toHaveBeenLastCalledWith([{ ...range, focusRowId: "r2" }]);
  });
});

describe("large tables", () => {
  const many = Array.from({ length: 10_000 }, (_, i) => ({
    ...rows[0]!,
    id: `r${i}`,
    name: `n${i}`,
  }));

  it("scrolls at the edge and fills rows that were never on screen together", async () => {
    show({}, many);
    select([0, 0]);
    grab();
    const below = { ...at(0, 0), clientY: HEIGHT + 200 };
    fireEvent.pointerMove(window, below);
    // The source row, and with it the handle, can leave the DOM during the drag.
    fireEvent.mouseDown(cell(5, 2)); // moves the tab stop so row 0 is not pinned
    const grid = document.querySelector(".gridly-grid") as HTMLElement;
    await waitFor(() => expect(grid.scrollTop).toBeGreaterThan(60 * ROW), { timeout: 5000 });
    expect(cell(0, 0)).toBeUndefined();
    fireEvent.pointerUp(window, below);
    const filled = values("name").filter((name) => name === "n0").length;
    expect(filled).toBeGreaterThan(50);
    expect(
      values("name")
        .slice(0, filled)
        .every((name) => name === "n0"),
    ).toBe(true);
    const stopped = grid.scrollTop;
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(grid.scrollTop).toBe(stopped);
  });

  it("keeps keyboard focus in the grid when undo leaves the focused row behind", () => {
    show({}, many);
    select([0, 0]);
    fill([4, 0]);
    expect(document.activeElement).toBe(cell(0, 0));
    act(() => {
      (document.querySelector(".gridly-grid") as HTMLElement).scrollTop = 100 * ROW;
    });
    undo();
    expect(document.activeElement).toBe(cell(1, 0));
    expect(cell(1, 0).className).toContain("gridly-cell-active");
  });

  it("fills a whole column quickly", () => {
    show({}, many);
    select([0, 0]);
    const grid = document.querySelector(".gridly-grid") as HTMLElement;
    grab();
    act(() => {
      grid.scrollTop = ROW * 10_001 - HEIGHT;
    });
    const started = performance.now();
    fireEvent.pointerUp(window, { ...at(0, 0), clientY: HEIGHT - 30 });
    // About 100 ms here; the limit only catches rows × cells behavior.
    expect(performance.now() - started).toBeLessThan(1500);
    expect(new Set(values("name"))).toEqual(new Set(["n0"]));
    undo();
    expect(current).toEqual(many);
  });
});
