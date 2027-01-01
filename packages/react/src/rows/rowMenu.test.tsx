// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, type ComponentProps } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Grid } from "../components/Grid.js";
import type { GridCore } from "../components/GridCore.js";
import type { GridColumnDef } from "../components/types.js";
import {
  cellAt,
  latest,
  productColumns,
  select,
  showForm,
  undo,
  type Product,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

beforeAll(stubGridLayout);
afterEach(cleanup);

const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());

function clipboard(readText?: () => Promise<string>) {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText, ...(readText && { readText }) },
    configurable: true,
  });
}

const columns = productColumns.map((column) => ({ ...column, filterable: true }));
const show = (props: Partial<ComponentProps<typeof GridCore<Product>>> = {}) =>
  showForm({ columns }, props);
const open = (row: number, column: number) => fireEvent.contextMenu(cellAt(row, column));
const item = (name: string) => screen.getByRole("menuitem", { name });
const choose = (name: string) => act(async () => void fireEvent.click(item(name)));
const names = () => latest.form.data.map((row) => row.name);

describe("right-click menu: cells", () => {
  it("copies, with headers too, the selected cells", async () => {
    clipboard();
    show();
    select([0, 0], [1, 1]);
    open(0, 0);
    await choose("Copy");
    expect(writeText).toHaveBeenLastCalledWith("Apple\t1\nBanana\t2");
    open(0, 0);
    await choose("Copy with headers");
    expect(writeText).toHaveBeenLastCalledWith("Name\tQty\nApple\t1\nBanana\t2");
  });

  it("cuts and clears as the shortcuts do, in one undo step", async () => {
    clipboard();
    show();
    select([0, 0], [1, 0]);
    open(0, 0);
    await choose("Cut");
    await waitFor(() => expect(names()).toEqual(["", "", "Cherry"]));
    expect(writeText).toHaveBeenLastCalledWith("Apple\nBanana");
    undo();
    expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
    open(2, 0);
    await choose("Clear contents");
    expect(names()).toEqual(["Apple", "Banana", ""]);
  });

  it("pastes what the clipboard holds", async () => {
    clipboard(() => Promise.resolve("Fig\t9"));
    show();
    open(0, 0);
    await choose("Paste");
    await waitFor(() => expect(latest.form.data[0]).toMatchObject({ name: "Fig", qty: 9 }));
  });

  it("says to press the shortcut when the clipboard cannot be read", async () => {
    for (const readText of [undefined, () => Promise.reject(new Error("denied"))]) {
      clipboard(readText);
      show();
      open(0, 0);
      await choose("Paste");
      expect((await screen.findByRole("alert")).textContent).toContain("Press Ctrl V to paste");
      expect(document.activeElement).toBe(cellAt(0, 0));
      cleanup();
    }
  });

  it("keeps that message until the next key or press", async () => {
    clipboard(() => Promise.reject(new Error("denied")));
    show();
    open(0, 0);
    vi.useFakeTimers();
    await choose("Paste");
    act(() => void vi.advanceTimersByTime(10_000));
    expect(screen.queryByRole("alert")).not.toBeNull();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(screen.queryByRole("alert")).toBeNull();
    vi.useRealTimers();
  });

  it("disables what would change locked cells", () => {
    clipboard();
    showForm({ columns: [{ ...columns[0]!, editable: false }, columns[1]!] });
    open(0, 0);
    for (const name of ["Cut", "Paste", "Clear contents"]) {
      expect(item(name).getAttribute("aria-disabled")).toBe("true");
    }
    expect(item("Copy").getAttribute("aria-disabled")).toBeNull();
    expect(document.activeElement).toBe(item("Copy"));
  });

  it("tells locked from editable cells in a large table", () => {
    clipboard();
    const many = Array.from({ length: 5_000 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, qty: i }));
    // Only the first row is locked.
    showForm({
      initialData: many,
      columns: columns.map((column) => ({
        ...column,
        editable: (row: Product) => row.id !== "p0",
      })),
    });
    const disabled = () => item("Cut").getAttribute("aria-disabled");
    open(0, 0);
    expect(disabled()).toBe("true");
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    open(1, 0);
    expect(disabled()).toBeNull();
  });

  it("filters by the clicked value and clears that filter", async () => {
    const onColumnFiltersChange = vi.fn();
    show({ onColumnFiltersChange });
    open(1, 1);
    await choose("Filter by “2”");
    expect(onColumnFiltersChange).toHaveBeenLastCalledWith([
      { id: "qty", value: { operator: "equals", value: 2 } },
    ]);
    open(0, 0);
    expect(item("Filter by “Banana”")).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    open(0, 1);
    await choose("Clear filter");
    expect(onColumnFiltersChange).toHaveBeenLastCalledWith([]);
  });

  it("moves with the arrows through the top row and then down", () => {
    clipboard();
    show();
    open(0, 0);
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    expect(document.activeElement).toBe(item("Cut"));
    press("ArrowRight");
    press("ArrowRight");
    expect(document.activeElement).toBe(item("Paste"));
    press("ArrowRight");
    expect(document.activeElement).toBe(item("Cut"));
    press("ArrowLeft");
    press("ArrowDown");
    expect(document.activeElement).toBe(item("Copy with headers"));
    press("ArrowLeft");
    expect(document.activeElement).toBe(item("Copy with headers"));
  });

  it("holds your own items, above Delete", async () => {
    const onSelect = vi.fn();
    const rowMenu = vi.fn(() => [{ id: "open", label: "Open product", onSelect }]);
    show({ rowMenu });
    open(1, 0);
    const all = screen.getAllByRole("menuitem").map((entry) => entry.textContent);
    expect(all.slice(-2)).toEqual(["Open product", "Delete row"]);
    expect(rowMenu).toHaveBeenLastCalledWith({ rowIds: ["p2"], columnId: "name" });
    await choose("Open product");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("right-click menu: read-only grid", () => {
  const readOnly = productColumns.map((column) => ({
    ...column,
    editable: false,
    filterable: true,
  }));

  it("is off unless rowMenu is true, and then copies and filters", async () => {
    const props = { data: [{ id: "a", name: "Apple", qty: 1 }], columns: readOnly };
    const view = render(createElement(Grid<Product>, { ...props, getRowId: (row) => row.id }));
    expect(open(0, 0)).toBe(true);
    view.unmount();
    render(createElement(Grid<Product>, { ...props, getRowId: (row) => row.id, rowMenu: true }));
    expect(open(0, 0)).toBe(false);
    expect(
      screen
        .getAllByRole("menuitem")
        .map((entry) => entry.querySelector(".gridly-menu-label")?.textContent),
    ).toEqual(["Copy", "Copy with headers", "Filter by “Apple”"]);
  });
});

describe("right-click menu: link cells", () => {
  const links: GridColumnDef<Product>[] = [
    { id: "name", header: "Name", editable: true, editor: "link" },
    { id: "qty", header: "Qty", cell: () => createElement("a", { href: "#mine" }, "mine") },
  ];
  const data = [{ id: "p1", name: "example.com", qty: 1 }];
  const anchor = (selector: string) => document.querySelector(selector) as HTMLElement;

  it.each([".gridly-link", ".gridly-link-open"])("opens on %s, and opens the link", async (on) => {
    showForm({ columns: links, initialData: data });
    fireEvent.contextMenu(anchor(on));
    // First of the second group.
    expect(screen.getAllByRole("menuitem").map((entry) => entry.textContent)[3]).toBe("Open link");
    const follow = vi.spyOn(anchor(".gridly-link-open"), "click").mockImplementation(() => {});
    await choose("Open link");
    expect(follow).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("leaves a link of your own to the browser", () => {
    showForm({ columns: links, initialData: data });
    expect(fireEvent.contextMenu(anchor('a[href="#mine"]'))).toBe(true);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
