// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement, type ComponentProps } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Grid } from "../components/Grid.js";
import { useGridForm } from "../form/useGridForm.js";
import { products, productColumns, type Product } from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { resolveItems, trimSeparators } from "./items.js";

/** The level at which the stubbed toolbar fits. */
let fitsAt = 0;

beforeAll(() => {
  stubGridLayout();
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return Number(this.dataset.level ?? 0) < fitsAt ? 900 : 700;
    },
  });
});
afterEach(() => {
  cleanup();
  fitsAt = 0;
});

type Props = Partial<ComponentProps<typeof Grid<Product>>>;
const getRowId = (row: Product) => row.id;
let made = 0;
const createRow = () => ({ id: `n${++made}`, name: "", qty: 0 });

const show = (props: Props = {}) =>
  render(
    createElement(Grid<Product>, {
      data: products,
      columns: productColumns,
      getRowId,
      createRow,
      ...(props as object),
    }),
  );

const bar = () => screen.getByRole("toolbar");
const buttons = () =>
  within(bar())
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label") ?? button.textContent);
const button = (name: string) => within(bar()).getByRole("button", { name });
const rows = () => document.querySelectorAll("tr[data-index]").length;
const status = () => document.querySelector(".gridly-toolbar-status")?.textContent;
const pressed = (name: string) => act(async () => void fireEvent.click(button(name)));
const editFirst = async (text: string) => {
  const cell = document.querySelector('tr[data-index="0"] td') as HTMLElement;
  fireEvent.mouseDown(cell);
  fireEvent.doubleClick(cell);
  const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => expect(document.querySelector(".gridly-editor-input")).toBeNull());
};

describe("toolbar items", () => {
  const action = (name: string) => ({ label: name, run: () => {} });

  it("expands the default set, keeps Discard and Save apart and drops empty separators", () => {
    const { entries, discard, save } = resolveItems(["|", "default", "|", "|"], (name) =>
      name === "addRow" ? undefined : action(name),
    );
    expect(trimSeparators(entries).map((entry) => (entry === "|" ? "|" : entry.id))).toEqual([
      "undo",
      "redo",
      "|",
      "find",
      "columns",
    ]);
    expect([discard, save]).toEqual([true, true]);
  });
});

describe("Grid toolbar", () => {
  it("is on for a Grid with its own form, and saves and discards", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    expect(bar().getAttribute("aria-label")).toBe("Table actions");
    expect(buttons()).toEqual(["Undo", "Redo", "Add row", "Find", "Columns", "Save"]);
    expect(button("Save").getAttribute("aria-disabled")).toBe("true");
    expect(status()).toBe("No changes");
    await editFirst("Apricot");
    expect(status()).toBe("1 changed cell");
    await pressed("Discard");
    expect(status()).toBe("No changes");
    expect(document.activeElement).toBe(button("Save"));
    await editFirst("Apricot");
    await pressed("Save");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(status()).toBe("No changes · Saved"));
  });

  it("undoes, redoes and adds rows", async () => {
    show();
    expect(button("Undo").getAttribute("aria-disabled")).toBe("true");
    await pressed("Add row");
    expect(rows()).toBe(4);
    await pressed("Undo");
    expect(rows()).toBe(3);
    await pressed("Redo");
    expect(rows()).toBe(4);
  });

  it("is off when read-only, with actions={false}, toolbar={false} or renderActions", () => {
    const readOnly = productColumns.map((column) => ({ ...column, editable: false }));
    for (const props of [
      { columns: readOnly },
      { actions: false },
      { toolbar: false },
      { renderActions: () => null },
    ] as Props[]) {
      show(props);
      expect(screen.queryByRole("toolbar")).toBeNull();
      expect(document.querySelector(".gridly-frame")).toBeNull();
      cleanup();
    }
    show({ columns: readOnly, toolbar: true });
    expect(buttons()).toEqual(["Find", "Columns"]);
  });

  it("works with a form you run yourself", async () => {
    const onSubmit = vi.fn();
    function Harness() {
      const form = useGridForm<Product>({
        initialData: products,
        columns: productColumns,
        getRowId,
        onSubmit,
      });
      return createElement(Grid<Product>, { ...form.gridProps, toolbar: true });
    }
    render(createElement(Harness));
    await editFirst("Apricot");
    expect(status()).toBe("1 changed cell");
    expect(button("Undo").getAttribute("aria-disabled")).toBeNull();
    await pressed("Save");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("puts the class on the frame and gives it a height written as text", () => {
    show({ className: "mine", height: "60vh" });
    const frame = document.querySelector<HTMLElement>(".gridly-frame")!;
    expect(frame.classList.contains("mine")).toBe(true);
    expect(frame.style.height).toBe("60vh");
    const grid = frame.querySelector<HTMLElement>(".gridly-grid")!;
    expect(grid.classList.contains("mine")).toBe(false);
    expect(grid.style.height).toBe("");
  });

  it("holds own buttons and controls", async () => {
    const onSelect = vi.fn();
    show({
      toolbar: [
        "|",
        { id: "a", label: "Import", onSelect },
        "|",
        "|",
        { id: "b", render: () => createElement("input", { "aria-label": "Search" }) },
        "exportCsv",
        "|",
      ],
    });
    expect(buttons()).toEqual(["Import", "Export CSV"]);
    expect(within(bar()).getAllByRole("separator")).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Search" })).toBeTruthy();
    await pressed("Import");
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("downloads all rows with the shown columns as CSV", async () => {
    const blobs: Blob[] = [];
    URL.createObjectURL = (blob) => (blobs.push(blob as Blob), "blob:1");
    URL.revokeObjectURL = () => {};
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    show({ toolbar: ["exportCsv"], columnVisibility: { qty: false } });
    await pressed("Export CSV");
    expect(click).toHaveBeenCalledTimes(1);
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(blobs[0]!);
    });
    expect(text.split(/\r?\n/).filter(Boolean)).toEqual(["Name", "Apple", "Banana", "Cherry"]);
    click.mockRestore();
  });

  it("shows the list of all columns, and hides one", () => {
    show();
    fireEvent.click(button("Columns"));
    const panel = screen.getByRole("dialog", { name: "All columns" });
    fireEvent.click(within(panel).getByRole("checkbox", { name: "Qty" }));
    expect(screen.queryByRole("columnheader", { name: /Qty/ })).toBeNull();
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button("Columns"));
  });

  it("is one Tab stop that the arrows move through, disabled buttons too", () => {
    show();
    const stops = () => bar().querySelectorAll('button[tabindex="0"]');
    expect(stops()).toHaveLength(1);
    act(() => button("Undo").focus());
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(button("Redo"));
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement).toBe(button("Save"));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(button("Undo"));
    expect(stops()).toHaveLength(1);
    expect(button("Undo").getAttribute("title")).toBe("Undo");
  });

  it("drops labels, then moves buttons into the menu, as it gets narrower", async () => {
    const toolbar = [
      "default",
      { id: "i", label: "Import", icon: "↑", onSelect: () => {} },
      { id: "p", label: "Plain", onSelect: () => {} },
      "exportCsv",
    ] as const;
    fitsAt = 1;
    show({ toolbar });
    expect(bar().dataset.level).toBe("1");
    expect(button("Import").textContent).toBe("↑");
    expect(button("Find").textContent).toBe("Find");
    cleanup();
    fitsAt = 2;
    show({ toolbar });
    expect(button("Find").textContent).toBe("");
    expect(buttons()).not.toContain("Plain");
    await editFirst("Apricot");
    expect(button("Save").textContent).toBe("Save1");
    expect(status()).toBe("1 changed cell");
    cleanup();
    fitsAt = 3;
    show({ toolbar });
    await editFirst("Apricot");
    expect(buttons()).toEqual(["Undo", "Redo", "Add row", "More", "Save1"]);
    fireEvent.click(button("More"));
    const menu = screen.getByRole("menu", { name: "More" });
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Find", "Columns", "↑Import", "Plain", "Export CSV", "Discard changes"]);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(button("More"));
    fireEvent.click(button("More"));
    fireEvent.keyDown(document.activeElement!, { key: "Tab" });
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(button("More"));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("becomes the bar of the ticked rows", async () => {
    show({ selectableRows: true });
    const tick = (place: number) =>
      fireEvent.click(screen.getByRole("checkbox", { name: `Select row ${place}` }));
    tick(1);
    tick(2);
    expect(bar().getAttribute("aria-label")).toBe("Selected rows");
    expect(buttons()).toEqual(["Clear selection", "Duplicate", "Copy", "Delete"]);
    expect(bar().querySelector(".gridly-selection-count")?.textContent).toBe("2 rows selected");
    await pressed("Duplicate");
    expect(rows()).toBe(5);
    expect(bar().getAttribute("aria-label")).toBe("Table actions");
    tick(1);
    act(() => button("Delete").focus());
    await pressed("Delete");
    expect(rows()).toBe(4);
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "Select all rows" }));
  });

  it("shows renderSelectionActions in place of Duplicate and Delete", () => {
    show({ renderSelectionActions: () => createElement("button", null, "Archive") });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
    expect(buttons()).toEqual(["Clear selection", "Archive", "Copy"]);
  });

  it("leaves ticked rows that a filter hides alone, and says how many it acts on", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { rerender } = show({ selectableRows: true, columnFilters: [] });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    const filtered = (value: string) =>
      rerender(
        createElement(Grid<Product>, {
          data: products,
          columns: productColumns,
          getRowId,
          createRow,
          selectableRows: true,
          columnFilters: [{ id: "name", value }],
        }),
      );
    filtered("an");
    expect(bar().querySelector(".gridly-selection-count")?.textContent).toBe("3 rows selected");
    expect(buttons()).toEqual([
      "Clear selection",
      "Duplicate 1 of 3",
      "Copy 1 of 3",
      "Delete 1 of 3",
    ]);
    await pressed("Copy 1 of 3");
    expect(writeText).toHaveBeenLastCalledWith("Banana\t2");
    await pressed("Delete 1 of 3");
    expect(bar().querySelector(".gridly-selection-count")?.textContent).toBe("2 rows selected");
    // Nothing that passes the filter is ticked now.
    expect(button("Delete 0 of 2").getAttribute("aria-disabled")).toBe("true");
    filtered("");
    expect(rows()).toBe(2);
    expect(buttons()).toEqual(["Clear selection", "Duplicate", "Copy", "Delete"]);
  });

  it("keeps the number on an icon-only button for some of the ticked rows", () => {
    fitsAt = 2;
    show({ selectableRows: true, defaultColumnFilters: [{ id: "name", value: "" }] });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    expect(button("Delete").querySelector(".gridly-toolbar-badge")).toBeNull();
  });
});
