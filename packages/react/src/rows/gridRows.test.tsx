// @vitest-environment jsdom

import { act, cleanup, createEvent, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";
import type { GridCore } from "../components/GridCore.js";
import type { GridColumnDef } from "../components/types.js";
import type { UseGridFormOptions } from "../form/useGridForm.js";
import { filterInput } from "../testing/columnMenu.js";
import {
  cellAt,
  edit,
  latest,
  paste,
  productColumns,
  redo,
  select,
  showForm,
  stubClipboard,
  undo,
  type Product,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

function show(
  options: Partial<UseGridFormOptions<Product>> = {},
  gridProps: Partial<ComponentProps<typeof GridCore<Product>>> = {},
) {
  let next = 0;
  return showForm(
    { createRow: () => ({ id: `n${++next}`, name: "", qty: 0 }), ...options },
    gridProps,
  );
}
const ids = () => latest.form.data.map((row) => row.id).join(" ");
const names = () =>
  Array.from(document.querySelectorAll("tr[data-index]")).map(
    (row) => row.children[0]?.textContent ?? "",
  );
const focused = () => document.activeElement;
const menu = () => screen.queryByRole("menu", { name: "Row actions" });
const items = () =>
  screen
    .getAllByRole("menuitem")
    .map((item) => item.querySelector(".gridly-menu-label")?.textContent);
/** The items for the cells, which stand above those for the rows. */
const cellItems = (value: string) => [
  "Cut",
  "Copy",
  "Paste",
  "Copy with headers",
  "Clear contents",
  `Filter by “${value}”`,
];
const choose = (name: string) => fireEvent.click(screen.getByRole("menuitem", { name }));
/** A right-click as a browser sends it: press, menu event, release. */
const rightClick = (cell: HTMLElement, at = { clientX: 10, clientY: 20 }) => {
  fireEvent.pointerDown(cell, { button: 2, pointerType: "mouse" });
  fireEvent.mouseDown(cell, { button: 2 });
  const opened = fireEvent.contextMenu(cell, { button: 2, ...at });
  fireEvent.mouseUp(cell, { button: 2 });
  return opened;
};
const addRow = () =>
  act(() => {
    latest.form.addRows();
  });

describe("new rows in a sorted or filtered grid", () => {
  it("stay at the end while edited, until the sort changes", async () => {
    const view = show({}, { defaultSorting: [{ id: "name", desc: true }] });
    expect(names()).toEqual(["Cherry", "Banana", "Apple"]);
    addRow();
    expect(names()).toEqual(["Cherry", "Banana", "Apple", ""]);
    expect(focused()).toBe(cellAt(3, 0));
    await edit(3, 0, "Zucchini");
    expect(names()).toEqual(["Cherry", "Banana", "Apple", "Zucchini"]);
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    // The same sort as before, but not the row's place in it.
    expect(names()).toEqual(["Zucchini", "Cherry", "Banana", "Apple"]);
    view.unmount();
  });

  it("show although a filter does not match them, until the filter changes", () => {
    show();
    fireEvent.change(filterInput(), { target: { value: "an" } });
    fireEvent.keyDown(filterInput(), { key: "Escape" });
    act(() => {
      latest.form.insertRow({ after: "p2" });
    });
    expect(ids()).toBe("p1 p2 n1 p3");
    expect(names()).toEqual(["Banana", ""]);
    expect(cellAt(1, 0).getAttribute("aria-selected")).toBe("true");
    undo();
    expect(names()).toEqual(["Banana"]);
    redo();
    expect(names()).toEqual(["Banana", ""]);
    // The selection sees the same order as the screen.
    select([0, 0], [1, 1]);
    expect(document.querySelectorAll('td[aria-selected="true"]')).toHaveLength(4);
    fireEvent.change(filterInput(), { target: { value: "a" } });
    expect(names()).toEqual(["Apple", "Banana"]);
  });

  it("are not lost when the consumer passes an equal sort again", () => {
    let version = 0;
    const view = showForm(
      { createRow: () => ({ id: "n1", name: "", qty: 0 }) },
      {
        get sorting() {
          version += 1;
          return [{ id: "name", desc: false }];
        },
      },
    );
    addRow();
    expect(version).toBeGreaterThan(1);
    expect(names()).toEqual(["Apple", "Banana", "Cherry", ""]);
    view.unmount();
  });

  it("stand where they were inserted without a sort", () => {
    show();
    act(() => {
      latest.form.insertRow({ before: "p1" });
    });
    expect(names()).toEqual(["", "Apple", "Banana", "Cherry"]);
  });

  it("stay at the end when they get their real ID", async () => {
    show(
      { onSubmit: () => Promise.resolve({ ids: { n1: "77" } }) },
      { defaultSorting: [{ id: "name", desc: false }] },
    );
    addRow();
    const cell = cellAt(3, 0);
    await act(async () => {
      await latest.form.submit();
    });
    expect(ids()).toBe("p1 p2 p3 77");
    expect(names()).toEqual(["Apple", "Banana", "Cherry", ""]);
    expect(cellAt(3, 0)).toBe(cell);
    expect(focused()).toBe(cell);
    expect(cell.getAttribute("aria-selected")).toBe("true");
  });
});

describe("row menu", () => {
  it("has row items only with createRow, and can be turned off", () => {
    const view = showForm();
    expect(rightClick(cellAt(0, 0))).toBe(false);
    expect(items()).toEqual([...cellItems("Apple"), "Delete row"]);
    view.unmount();
    show({}, { rowMenu: false });
    expect(rightClick(cellAt(0, 0))).toBe(true);
    fireEvent.mouseDown(cellAt(0, 0));
    fireEvent.keyDown(cellAt(0, 0), { key: "ContextMenu" });
    expect(menu()).toBeNull();
  });

  it("selects the cell and acts on its row", () => {
    show();
    select([0, 0], [1, 0]);
    expect(rightClick(cellAt(2, 1))).toBe(false);
    expect(cellAt(2, 1).getAttribute("aria-selected")).toBe("true");
    expect(document.querySelectorAll('td[aria-selected="true"]')).toHaveLength(1);
    expect(items()).toEqual([
      // The qty column has no filter.
      ...cellItems("").slice(0, -1),
      "Insert row above",
      "Insert row below",
      "Duplicate row",
      "Delete row",
    ]);
    choose("Insert row above");
    expect(ids()).toBe("p1 p2 n1 p3");
    expect(menu()).toBeNull();
    expect(focused()).toBe(cellAt(2, 0));
    rightClick(cellAt(3, 0));
    choose("Insert row below");
    expect(ids()).toBe("p1 p2 n1 p3 n2");
    rightClick(cellAt(1, 0));
    choose("Duplicate row");
    expect(ids()).toBe("p1 p2 n3 n1 p3 n2");
  });

  it("acts on every row of a selection it is opened in, as one step", () => {
    show();
    select([0, 0], [1, 1]);
    rightClick(cellAt(1, 0));
    expect(document.querySelectorAll('td[aria-selected="true"]')).toHaveLength(4);
    expect(items()).toEqual([
      ...cellItems("Banana"),
      "Insert 2 rows above",
      "Insert 2 rows below",
      "Duplicate 2 rows",
      "Delete 2 rows",
    ]);
    choose("Delete 2 rows");
    expect(ids()).toBe("p3");
    expect(focused()).toBe(cellAt(0, 0));
    undo();
    expect(ids()).toBe("p1 p2 p3");
    select([0, 0], [1, 1]);
    rightClick(cellAt(0, 0));
    choose("Duplicate 2 rows");
    expect(ids()).toBe("p1 p2 n1 n2 p3");
    undo();
    select([1, 0], [2, 1]);
    rightClick(cellAt(1, 0));
    choose("Insert 2 rows above");
    expect(ids()).toBe("p1 n3 n4 p2 p3");
  });

  it("opens and works from the keyboard", () => {
    show();
    fireEvent.mouseDown(cellAt(1, 0));
    const key = createEvent.keyDown(cellAt(1, 0), { key: "F10", shiftKey: true });
    fireEvent(cellAt(1, 0), key);
    expect(key.defaultPrevented).toBe(true);
    const all = screen.getAllByRole("menuitem");
    const press = (name: string) => fireEvent.keyDown(focused()!, { key: name });
    expect(focused()).toBe(all[0]);
    press("ArrowUp");
    expect(focused()).toBe(all.at(-1));
    press("ArrowDown");
    expect(focused()).toBe(all[0]);
    press("End");
    expect(focused()).toBe(all.at(-1));
    press("Home");
    press("ArrowDown");
    expect(focused()).toBe(all[1]);
    expect(cellAt(1, 0).getAttribute("aria-current")).toBe("true");
    press("Escape");
    expect(menu()).toBeNull();
    expect(focused()).toBe(cellAt(1, 0));
    fireEvent.keyDown(focused()!, { key: "ContextMenu" });
    expect(menu()).not.toBeNull();
    press("Tab");
    expect(menu()).toBeNull();
    expect(focused()).toBe(cellAt(1, 0));
  });

  it("closes on a press elsewhere, and stays inside the window", () => {
    show();
    const size = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
    rightClick(cellAt(0, 0), { clientX: 990, clientY: 390 });
    // The menu measures 800 by 400 in these tests, in a window of 1000 by 400.
    expect(menu()?.style.left).toBe("196px");
    expect(menu()?.style.top).toBe("4px");
    fireEvent.pointerDown(document.body);
    expect(menu()).toBeNull();
    size.mockRestore();
  });

  it("leaves links their own menu, and a long press without one", () => {
    const columns: GridColumnDef<Product>[] = [
      { id: "name", editable: true, cell: () => <a href="#top">Open</a> },
    ];
    show({ columns });
    expect(rightClick(screen.getAllByRole("link")[0]!)).toBe(true);
    expect(menu()).toBeNull();
    const cell = cellAt(1, 0);
    fireEvent.pointerDown(cell, { pointerType: "touch", isPrimary: true, pointerId: 1 });
    fireEvent.contextMenu(cell);
    expect(menu()).toBeNull();
  });

  it("says why rows could not be added", () => {
    show({ createRow: () => ({ id: "p1", name: "", qty: 0 }) });
    rightClick(cellAt(0, 0));
    choose("Insert row above");
    expect(screen.getByRole("alert").textContent).toContain("already used");
    expect(focused()).toBe(cellAt(0, 0));
    expect(ids()).toBe("p1 p2 p3");
  });
});

describe("paste past the last row", () => {
  it("adds no rows by default, also with createRow", async () => {
    const createRow = vi.fn(() => ({ id: "n1", name: "", qty: 0 }));
    show({ createRow });
    await paste([2, 0], "A\t1\nB\t2\nC\t3");
    expect(latest.form.data).toHaveLength(3);
    expect(createRow).not.toHaveBeenCalled();
  });

  it("needs createRow to add rows", async () => {
    showForm({ pasteOverflow: "addRows" });
    await paste([2, 0], "A\t1\nB\t2");
    expect(latest.form.data).toHaveLength(3);
  });

  it("adds and fills the missing rows with addRows, in one undo step", async () => {
    show({ pasteOverflow: "addRows" });
    await paste([2, 0], "A\t1\nB\t2\nC\tabc");
    expect(latest.form.data.slice(2)).toEqual([
      { id: "p3", name: "A", qty: 1 },
      { id: "n1", name: "B", qty: 2 },
      { id: "n2", name: "C", qty: "abc" },
    ]);
    expect(latest.form.errors).toMatchObject([{ rowId: "n2", message: "Invalid number" }]);
    undo();
    expect(latest.form.isDirty).toBe(false);
    redo();
    expect(latest.form.addedRows).toHaveLength(2);
    expect(latest.form.errors).toHaveLength(1);
  });

  it("appends to the data and the screen when the grid is sorted", async () => {
    show({ pasteOverflow: "addRows" }, { defaultSorting: [{ id: "qty", desc: true }] });
    await paste([2, 0], "A\nB");
    expect(ids()).toBe("p1 p2 p3 n1");
    expect(names()).toEqual(["Cherry", "Banana", "A", "B"]);
  });

  it("adds nothing when an ID is taken, or no value would go into the new row", async () => {
    const view = show({
      pasteOverflow: "addRows",
      createRow: () => ({ id: "p1", name: "", qty: 0 }),
    });
    fireEvent.mouseDown(cellAt(2, 0));
    fireEvent.paste(cellAt(2, 0), { clipboardData: { getData: () => "A\nB" } });
    expect(screen.getByRole("alert").textContent).toContain("already used");
    expect(latest.form.isDirty).toBe(false);
    view.unmount();
    show({
      pasteOverflow: "addRows",
      columns: [{ id: "name", editable: (row) => row.id !== "n1" }, productColumns[1]!],
    });
    await paste([2, 0], "A\nB");
    expect(ids()).toBe("p1 p2 p3");
    expect(latest.form.data[2]?.name).toBe("A");
  });
});

describe("deleting rows from the menu", () => {
  const container = () => document.querySelector(".gridly-grid") as HTMLElement;

  it("keeps the focus in the grid with no rows left, so that undo works", () => {
    show({}, { "aria-label": "Products" });
    select([0, 0]);
    fireEvent.keyDown(focused()!, { key: "a", ctrlKey: true });
    rightClick(cellAt(1, 0));
    choose("Delete 3 rows");
    expect(ids()).toBe("");
    expect(focused()).toBe(container());
    expect(container().tabIndex).toBe(0);
    expect(screen.getByRole("group", { name: "Products" })).toBe(container());
    undo();
    expect(ids()).toBe("p1 p2 p3");
    expect(focused()).toBe(cellAt(0, 0));
    expect(container().hasAttribute("tabindex")).toBe(false);
    redo();
    expect(focused()).toBe(container());
    // Closing the find bar gives the focus back to the same place.
    fireEvent.keyDown(container(), { key: "f", ctrlKey: true });
    fireEvent.keyDown(screen.getByLabelText("Find"), { key: "Escape" });
    expect(focused()).toBe(container());
    // Rows that come from elsewhere take the focus over as well.
    addRow();
    expect(focused()).toBe(cellAt(0, 0));
  });

  it("gives the focus to the active cell when its row stays, or to the first one", () => {
    // The consumer keeps the active cell where it is.
    const view = show({}, { activeCell: { rowId: "p3", columnId: "qty" } });
    rightClick(cellAt(0, 0));
    choose("Delete row");
    expect(ids()).toBe("p2 p3");
    expect(focused()).toBe(cellAt(1, 1));
    undo();
    expect(ids()).toBe("p1 p2 p3");
    view.unmount();

    show({}, { activeCell: null });
    rightClick(cellAt(1, 0));
    choose("Delete row");
    expect(focused()).toBe(cellAt(0, 0));
    undo();
    expect(ids()).toBe("p1 p2 p3");
  });

  it("leaves the focus alone when it is outside the grid", () => {
    show();
    const outside = document.body.appendChild(document.createElement("button"));
    select([1, 0]);
    outside.focus();
    act(() => {
      latest.form.deleteRows(["p1"]);
    });
    expect(focused()).toBe(outside);
    outside.remove();
  });
});

describe("undoing a deletion", () => {
  it("puts the row back in its sorted place", () => {
    show({}, { defaultSorting: [{ id: "name", desc: true }] });
    expect(names()).toEqual(["Cherry", "Banana", "Apple"]);
    act(() => {
      latest.form.deleteRows(["p2"]);
    });
    act(() => {
      latest.form.undo();
    });
    expect(names()).toEqual(["Cherry", "Banana", "Apple"]);
    expect(cellAt(1, 0).getAttribute("aria-selected")).toBe("true");
  });

  it("puts a new row back at the end, where it was", async () => {
    show({}, { defaultSorting: [{ id: "name", desc: false }] });
    addRow();
    await edit(3, 0, "Aaa");
    act(() => {
      latest.form.deleteRows(["n1"]);
    });
    act(() => {
      latest.form.undo();
    });
    expect(names()).toEqual(["Apple", "Banana", "Cherry", "Aaa"]);
  });

  it("says so when a filter hides the row", () => {
    show();
    act(() => {
      latest.form.deleteRows(["p1"]);
    });
    fireEvent.change(filterInput(), { target: { value: "an" } });
    fireEvent.keyDown(filterInput(), { key: "Escape" });
    act(() => {
      latest.form.undo();
    });
    expect(ids()).toBe("p1 p2 p3");
    expect(names()).toEqual(["Banana"]);
    expect(screen.getByRole("alert").textContent).toContain("not shown");
  });
});

describe("row actions and undo in one event", () => {
  it("undoes the deletion that was not rendered yet", () => {
    show();
    act(() => {
      latest.form.deleteRows(["p1"]);
      expect(latest.form.undo()).toEqual({ status: "applied" });
    });
    expect(ids()).toBe("p1 p2 p3");
    expect(latest.form.canUndo).toBe(false);
    act(() => {
      latest.form.redo();
    });
    expect(ids()).toBe("p2 p3");
  });

  it("undoes only the last of several", () => {
    show();
    act(() => {
      latest.form.addRows();
      latest.form.deleteRows(["p1"]);
      latest.form.undo();
    });
    expect(ids()).toBe("p1 p2 p3 n1");
    act(() => {
      latest.form.undo();
      latest.form.addRows(2);
      latest.form.undo();
      latest.form.redo();
    });
    expect(ids()).toBe("p1 p2 p3 n2 n3");
    expect(focused()).toBe(cellAt(3, 0));
  });

  it("leaves nothing active that was never shown", () => {
    show();
    select([1, 0]);
    act(() => {
      latest.form.addRows();
      latest.form.undo();
    });
    expect(ids()).toBe("p1 p2 p3");
    expect(focused()).toBe(cellAt(1, 0));
    expect(cellAt(1, 0).getAttribute("aria-current")).toBe("true");
  });
});

describe("ticked rows", () => {
  const box = (row: number) => screen.getByLabelText(`Select row ${row}`) as HTMLInputElement;
  /** The checkboxes come first in each row. */
  const cell = (row: number, column = 0) => cellAt(row, column + 1);

  it("are what the row menu acts on, in the order shown", () => {
    show({}, { defaultRowSelection: ["p1", "p3"], defaultSorting: [{ id: "name", desc: true }] });
    rightClick(cell(0));
    expect(items()).toEqual([
      ...cellItems("Cherry"),
      "Insert row above",
      "Insert row below",
      "Duplicate 2 rows",
      "Delete 2 rows",
    ]);
    choose("Delete 2 rows");
    expect(ids()).toBe("p2");
    undo();
    expect(ids()).toBe("p1 p2 p3");
    expect([1, 2, 3].map((row) => box(row).checked)).toEqual([true, false, true]);
    rightClick(cell(2));
    choose("Duplicate 2 rows");
    expect(ids()).toBe("p1 p2 p3 n1 n2");
    undo();
    // Next to the row clicked, not around all ticked ones.
    rightClick(cell(2));
    choose("Insert row below");
    expect(ids()).toBe("p1 n3 p2 p3");
  });

  it("are left alone by the menu of another row", () => {
    show({}, { defaultRowSelection: ["p1", "p3"] });
    rightClick(cell(1));
    choose("Delete row");
    expect(ids()).toBe("p1 p3");
  });

  it("are not deleted while a filter hides them", () => {
    show({}, { defaultRowSelection: ["p1", "p2"] });
    fireEvent.change(filterInput(), { target: { value: "an" } });
    fireEvent.keyDown(filterInput(), { key: "Escape" });
    rightClick(cell(0));
    choose("Delete row");
    expect(ids()).toBe("p1 p3");
  });

  it("stay ticked with their real IDs, also as the start of a Shift+click", async () => {
    const changed = vi.fn();
    show(
      { onSubmit: () => ({ ids: { n1: "77" } }) },
      { selectableRows: true, onRowSelectionChange: changed },
    );
    addRow();
    fireEvent.click(box(4));
    expect(changed).toHaveBeenLastCalledWith(["n1"]);
    await act(async () => {
      await latest.form.submit();
    });
    expect(ids()).toBe("p1 p2 p3 77");
    expect(box(4).checked).toBe(true);
    expect(changed).toHaveBeenLastCalledWith(["77"]);
    fireEvent.click(box(2), { shiftKey: true });
    expect(changed).toHaveBeenLastCalledWith(["p2", "p3", "77"]);
  });
});
