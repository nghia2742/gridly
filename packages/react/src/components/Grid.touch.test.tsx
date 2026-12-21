// @vitest-environment jsdom

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createElement } from "react";
import { COLUMN, ROW, stubGridLayout } from "../testing/gridLayout.js";
import { EditGrid as Grid } from "../testing/editGrid.js";
import { DOUBLE_TAP_MS, LONG_PRESS_MS, TOUCH_SLOP } from "../touch/useTouchCells.js";
import type { GridCellSelectionState, GridColumnDef } from "./types.js";

beforeAll(stubGridLayout);
beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }));
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

type Row = { id: string; name: string; note: string };
const rows: Row[] = Array.from({ length: 20 }, (_, i) => ({
  id: `r${i}`,
  name: `n${i}`,
  note: `t${i}`,
}));
const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true },
  { id: "note", accessorKey: "note", header: "Note", editable: true },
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

const cell = (row: number, column: number) =>
  document.querySelector(`tr[data-index="${row}"]`)?.children[column] as HTMLElement;
const editor = () => document.querySelector("td.gridly-cell-editing input");
const point = (row: number, column: number) => ({
  clientX: column * COLUMN + 50,
  clientY: ROW + row * ROW + 17,
});
const touch = { pointerType: "touch", pointerId: 7, isPrimary: true };

/** A finger down and up, then the click the browser sends after it. */
function tap(row: number, column: number) {
  const target = cell(row, column);
  fireEvent.pointerDown(target, { ...touch, ...point(row, column) });
  fireEvent.pointerUp(window, { ...touch, ...point(row, column) });
  fireEvent.mouseDown(target, point(row, column));
  fireEvent.mouseUp(target, point(row, column));
  fireEvent.click(target, point(row, column));
}

describe("tap", () => {
  it("jsdom keeps pointerType on pointer events", () => {
    let seen = "";
    window.addEventListener("pointerdown", (event) => (seen = event.pointerType), { once: true });
    fireEvent.pointerDown(window, touch);
    expect(seen).toBe("touch");
  });

  it("selects and activates a cell without opening the editor", () => {
    show();
    tap(1, 0);
    expect(cell(1, 0).getAttribute("aria-current")).toBe("true");
    expect(editor()).toBeNull();
  });

  it("opens the editor when the active cell is tapped again", () => {
    show();
    tap(1, 0);
    vi.advanceTimersByTime(DOUBLE_TAP_MS * 3);
    tap(1, 0);
    expect(editor()).not.toBeNull();
    expect(document.activeElement).toBe(editor());
  });

  it("opens the editor on a double tap of another cell too", () => {
    show();
    tap(2, 1);
    tap(2, 1);
    expect(editor()).not.toBeNull();
  });

  it("does not open it for two taps on different cells", () => {
    show();
    tap(1, 0);
    vi.advanceTimersByTime(50);
    tap(2, 0);
    expect(editor()).toBeNull();
  });

  it("does not count a tap when the finger moved: that is a scroll", () => {
    show();
    tap(1, 0);
    vi.advanceTimersByTime(DOUBLE_TAP_MS * 3);
    const target = cell(1, 0);
    fireEvent.pointerDown(target, { ...touch, ...point(1, 0) });
    fireEvent.pointerMove(window, {
      ...touch,
      clientX: 50,
      clientY: ROW + ROW + 17 + TOUCH_SLOP + 5,
    });
    fireEvent.pointerUp(window, { ...touch, clientX: 50, clientY: ROW + ROW + 40 });
    fireEvent.click(target, point(1, 0));
    expect(editor()).toBeNull();
  });

  it("ignores mouse pointers; they keep their own handlers", () => {
    show();
    const target = cell(1, 0);
    fireEvent.click(target);
    for (let i = 0; i < 2; i++) {
      fireEvent.pointerDown(target, { pointerType: "mouse", pointerId: 1, isPrimary: true });
      fireEvent.pointerUp(window, { pointerType: "mouse", pointerId: 1, isPrimary: true });
      fireEvent.click(target);
    }
    expect(editor()).toBeNull();
  });
});

describe("long press", () => {
  const press = (row: number, column: number) =>
    fireEvent.pointerDown(cell(row, column), { ...touch, ...point(row, column) });
  const held = () => act(() => void vi.advanceTimersByTime(LONG_PRESS_MS + 10));

  it("selects the cell and drags the range's far corner", () => {
    show();
    press(1, 0);
    held();
    expect(selection).toHaveLength(1);
    fireEvent.pointerMove(window, { ...touch, ...point(3, 1) });
    expect(selection).toEqual([
      { anchorRowId: "r1", anchorColumnId: "name", focusRowId: "r3", focusColumnId: "note" },
    ]);
    fireEvent.pointerUp(window, { ...touch, ...point(3, 1) });
    expect(editor()).toBeNull();
  });

  it("cancels the browser's pan only while a selection is being made", () => {
    show();
    const container = document.querySelector(".gridly-grid") as HTMLElement;
    const pan = () => {
      const event = new Event("touchmove", { bubbles: true, cancelable: true });
      container.dispatchEvent(event);
      return event.defaultPrevented;
    };
    press(1, 0);
    expect(pan()).toBe(false);
    held();
    expect(pan()).toBe(true);
    fireEvent.pointerUp(window, { ...touch, ...point(1, 0) });
    expect(pan()).toBe(false);
  });

  it("is not started by a finger that moves first", () => {
    show();
    press(1, 0);
    fireEvent.pointerMove(window, {
      ...touch,
      clientX: 50,
      clientY: ROW + ROW + 17 + TOUCH_SLOP + 5,
    });
    held();
    fireEvent.pointerUp(window, touch);
    expect(selection).toEqual([]);
  });

  it("is not started by a tap shorter than the press time", () => {
    show();
    press(1, 0);
    act(() => void vi.advanceTimersByTime(LONG_PRESS_MS - 100));
    fireEvent.pointerUp(window, { ...touch, ...point(1, 0) });
    held();
    expect(selection).toEqual([]);
  });

  it("keeps the context menu closed after a long press that selects", () => {
    show();
    press(1, 0);
    held();
    const open = fireEvent.contextMenu(cell(1, 0));
    expect(open).toBe(false);
    fireEvent.pointerUp(window, { ...touch, ...point(1, 0) });
    expect(fireEvent.contextMenu(cell(1, 0))).toBe(true);
  });

  it("does not turn the click after a long press into an edit", () => {
    show();
    tap(1, 0);
    vi.advanceTimersByTime(DOUBLE_TAP_MS * 3);
    press(1, 0);
    held();
    fireEvent.pointerUp(window, { ...touch, ...point(1, 0) });
    fireEvent.click(cell(1, 0));
    expect(editor()).toBeNull();
  });
});

describe("choice editors", () => {
  type Task = { id: string; status: string; done: boolean };
  const tasks: Task[] = [{ id: "t1", status: "open", done: false }];
  const choiceColumns: GridColumnDef<Task>[] = [
    {
      id: "status",
      header: "Status",
      editable: true,
      editor: "select",
      options: ["open", "closed"],
    },
    { id: "done", header: "Done", editable: true, editor: "checkbox" },
  ];
  const showTasks = () => {
    const onDataChange = vi.fn();
    render(
      createElement(Grid<Task>, {
        data: tasks,
        columns: choiceColumns,
        getRowId: (row) => row.id,
        onDataChange,
      }),
    );
    return onDataChange;
  };

  it("a second tap on a checkbox cell toggles it without opening an editor", async () => {
    vi.useRealTimers();
    const onDataChange = showTasks();
    tap(0, 1);
    await new Promise((resolve) => setTimeout(resolve, DOUBLE_TAP_MS + 100));
    tap(0, 1);
    await vi.waitFor(() => expect(onDataChange).toHaveBeenCalledTimes(1));
    expect(onDataChange.mock.calls[0]?.[0][0].done).toBe(true);
    expect(editor()).toBeNull();
  });

  it("a second tap on a select cell opens its select editor", () => {
    showTasks();
    tap(0, 0);
    vi.advanceTimersByTime(DOUBLE_TAP_MS * 3);
    tap(0, 0);
    expect(document.querySelector("td.gridly-cell-editing select")).not.toBeNull();
  });

  it("typing does not open an editor on a checkbox or select cell", () => {
    showTasks();
    for (const column of [0, 1]) {
      tap(0, column);
      fireEvent.keyDown(cell(0, column), { key: "x" });
      fireEvent.keyDown(cell(0, column), { key: "Process", keyCode: 229 });
    }
    expect(document.querySelector("td.gridly-cell-editing")).toBeNull();
  });
});
