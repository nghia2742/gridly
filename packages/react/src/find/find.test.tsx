// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { GridCore } from "../components/GridCore.js";
import type { GridColumnDef } from "../components/types.js";
import { EditGrid } from "../testing/editGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

type Item = { id: string; name: string; qty: number; state: string; locked: boolean };

const items: Item[] = Array.from({ length: 500 }, (_, index) => ({
  id: `r${index}`,
  name: index % 100 === 0 ? `Needle ${index}` : `Item ${index}`,
  qty: index,
  state: index === 1 ? "wip" : "open",
  locked: index === 100,
}));

const columns: GridColumnDef<Item>[] = [
  { id: "name", header: "Name", editable: (row) => !row.locked, filterable: true },
  { id: "qty", header: "Qty", editable: true, editor: "number" },
  {
    id: "state",
    header: "State",
    editable: true,
    editor: "select",
    options: ["open", { value: "wip", label: "In progress" }],
  },
];

type Props = Partial<ComponentProps<typeof GridCore<Item>>>;
const base = { data: items, columns, getRowId: (row: Item) => row.id };

const cell = (row: number, column = 0) =>
  document.querySelector(`tr[data-index="${row}"]`)?.children[column] as HTMLElement;
const findInput = () => screen.getByLabelText("Find") as HTMLInputElement;
const status = () => document.querySelector(".gridly-find-status")?.textContent;
const active = () => document.querySelector(".gridly-cell-active")?.textContent;
const type = (text: string) => fireEvent.change(findInput(), { target: { value: text } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const open = () => {
  fireEvent.mouseDown(cell(0));
  return fireEvent.keyDown(cell(0), { key: "f", ctrlKey: true });
};

function edit(props: Props = {}) {
  const onDataChange = vi.fn<(next: Item[]) => void>();
  render(<EditGrid<Item> {...base} {...props} onDataChange={onDataChange} />);
  expect(open()).toBe(false);
  return onDataChange;
}

beforeEach(stubGridLayout);
afterEach(cleanup);

describe("find", () => {
  it("finds rows that are not mounted and goes to them without taking the focus", () => {
    render(<GridCore<Item> {...base} />);
    open();
    expect(document.activeElement).toBe(findInput());
    type("needle");
    expect(status()).toBe("1 of 5");
    expect(cell(0).className).toContain("gridly-cell-match");
    expect(cell(1).className).not.toContain("gridly-cell-match");
    fireEvent.keyDown(findInput(), { key: "Enter" });
    fireEvent.keyDown(findInput(), { key: "Enter" });
    expect([status(), active()]).toEqual(["3 of 5", "Needle 200"]);
    expect((document.querySelector(".gridly-grid") as HTMLElement).scrollTop).toBeGreaterThan(5000);
    expect(document.activeElement).toBe(findInput());
    expect(findInput().value).toBe("needle");
    for (let i = 0; i < 3; i += 1) fireEvent.keyDown(findInput(), { key: "Enter", shiftKey: true });
    expect([status(), active()]).toEqual(["5 of 5", "Needle 400"]);
    fireEvent.keyDown(findInput(), { key: "Escape" });
    expect(screen.queryByRole("search")).toBeNull();
    expect(document.activeElement?.textContent).toBe("Needle 400");
  });

  it("searches select labels, and narrows with match case and whole cell", () => {
    render(<GridCore<Item> {...base} />);
    open();
    type("in progress");
    expect(status()).toBe("1 of 1");
    press("Match case");
    expect(status()).toBe("No matches");
    press("Match case");
    type("400");
    expect(status()).toBe("1 of 2");
    press("Match whole cell");
    expect(status()).toBe("1 of 1");
    expect(active()).toBe("400");
  });

  it("searches only the displayed rows and columns", () => {
    render(
      <GridCore<Item>
        {...base}
        defaultColumnFilters={[{ id: "name", value: "Needle" }]}
        defaultColumnVisibility={{ qty: false }}
      />,
    );
    open();
    type("0");
    expect(status()).toBe("1 of 5");
  });

  it("leaves the shortcut to the browser when it is off, and inside a text input", () => {
    render(<GridCore<Item> {...base} find={false} />);
    expect(open()).toBe(true);
    expect(screen.queryByRole("search")).toBeNull();
    cleanup();

    render(<EditGrid<Item> {...base} />);
    fireEvent.doubleClick(cell(0));
    const editor = screen.getByLabelText("Cell editor");
    expect(fireEvent.keyDown(editor, { key: "f", ctrlKey: true })).toBe(true);
    expect(screen.queryByRole("search")).toBeNull();
  });

  it("does not move on the Enter that confirms an IME composition, and keeps grid shortcuts out", () => {
    render(<GridCore<Item> {...base} />);
    open();
    type("needle");
    fireEvent.keyDown(findInput(), { key: "Enter", keyCode: 229 });
    fireEvent.keyDown(screen.getByRole("button", { name: "Next match" }), { key: "ArrowDown" });
    expect(status()).toBe("1 of 5");
  });

  it("has no replace in a read-only grid", () => {
    render(<GridCore<Item> {...base} />);
    open();
    expect(screen.queryByLabelText("Replace with")).toBeNull();
  });
});

describe("find what is shown", () => {
  const shownColumns: GridColumnDef<Item>[] = [
    { id: "name", header: "Name", editable: true },
    {
      id: "qty",
      header: "Qty",
      editable: true,
      format: { style: "currency", currency: "USD", decimals: 0 },
    },
  ];

  it("follows the text typed, letter by letter and back", () => {
    render(<GridCore<Item> {...base} columns={shownColumns} />);
    open();
    for (const [text, result] of [
      ["$", "1 of 500"],
      ["$49", "1 of 11"],
      ["$498", "1 of 1"],
      ["$49", "1 of 11"],
      ["item 498", "1 of 1"],
    ] as const) {
      type(text);
      expect(status()?.replace(/^\d+/, "1"), text).toBe(result);
    }
  });

  it("says that nothing was replaced when the match is only in what is shown", () => {
    const onDataChange = edit({ columns: shownColumns });
    type("$499");
    fireEvent.change(screen.getByLabelText("Replace with"), { target: { value: "5" } });
    for (const name of ["Replace", "Replace all"]) {
      press(name);
      expect(status()).toBe("0 cells replaced");
    }
    expect(onDataChange).not.toHaveBeenCalled();
  });
});

describe("replace", () => {
  const replaceWith = (text: string) =>
    fireEvent.change(screen.getByLabelText("Replace with"), { target: { value: text } });

  it("replaces the current match and goes to the next one", () => {
    const onDataChange = edit();
    type("needle");
    replaceWith("Pin");
    press("Replace");
    expect(onDataChange).toHaveBeenCalledTimes(1);
    expect(onDataChange.mock.calls[0]?.[0][0]?.name).toBe("Pin 0");
    expect(active()).toBe("Needle 100");
    // The locked cell is passed over.
    press("Replace");
    expect(onDataChange).toHaveBeenCalledTimes(1);
    expect([status(), active()]).toEqual(["1 locked cell skipped", "Needle 200"]);
  });

  it("replaces everything but locked cells in one undo step", () => {
    const onDataChange = edit();
    type("needle");
    replaceWith("Pin");
    press("Replace all");
    expect(status()).toBe("4 cells replaced, 1 locked cell skipped");
    expect(onDataChange).toHaveBeenCalledTimes(1);
    const next = onDataChange.mock.calls[0]?.[0] ?? [];
    expect(next.filter(({ name }) => name.startsWith("Pin")).length).toBe(4);
    expect(next[100]?.name).toBe("Needle 100");
    fireEvent.keyDown(findInput(), { key: "Escape" });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "z", ctrlKey: true });
    expect(onDataChange.mock.calls.at(-1)?.[0]).toEqual(items);
  });

  it("reads the new text as a paste does, and keeps an invalid value", () => {
    const onDataChange = edit();
    press("Match whole cell");
    type("499");
    replaceWith("12");
    press("Replace all");
    expect(onDataChange.mock.calls.at(-1)?.[0][499]?.qty).toBe(12);
    type("498");
    replaceWith("many");
    press("Replace all");
    expect(onDataChange.mock.calls.at(-1)?.[0][498]?.qty).toBe("many");
    expect(cell(498, 1).getAttribute("aria-invalid")).toBe("true");
    type("in progress");
    replaceWith("open");
    press("Replace");
    expect(onDataChange.mock.calls.at(-1)?.[0][1]?.state).toBe("open");
  });

  it("undoes and redoes from the buttons, and leaves the text fields the undo of the browser", () => {
    const onDataChange = edit();
    type("needle");
    replaceWith("Pin");
    const all = screen.getByRole("button", { name: "Replace all" });
    all.focus();
    fireEvent.click(all);
    expect(status()).toContain("4 cells replaced");
    const undo = { key: "z", ctrlKey: true };
    for (const field of [findInput(), screen.getByLabelText("Replace with")]) {
      expect(fireEvent.keyDown(field, undo)).toBe(true);
    }
    expect(onDataChange).toHaveBeenCalledTimes(1);

    expect(fireEvent.keyDown(document.activeElement!, undo)).toBe(false);
    expect(onDataChange.mock.calls.at(-1)?.[0]).toEqual(items);
    expect(status()).toContain("of 5");
    expect(document.activeElement).toBe(all);
    fireEvent.keyDown(all, { key: "Z", ctrlKey: true, shiftKey: true });
    expect(onDataChange.mock.calls.at(-1)?.[0][0]?.name).toBe("Pin 0");
    expect(document.activeElement).toBe(all);
  });
});

describe("the open find bar", () => {
  it("counts as an edge where a drag starts to scroll", async () => {
    render(<GridCore<Item> {...base} />);
    const height = vi
      .spyOn(HTMLElement.prototype, "offsetHeight", "get")
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains("gridly-find-bar") ? 40 : 0;
      });
    open();
    const grid = document.querySelector(".gridly-grid") as HTMLElement;
    fireEvent.scroll(grid, { target: { scrollTop: 700 } });
    // Row 25 stands in the middle, and the bar ends below the edge of a grid without one.
    fireEvent.mouseDown(cell(25), { clientX: 50, clientY: 220, buttons: 1 });
    fireEvent.mouseMove(window, { clientX: 50, clientY: 62, buttons: 1 });
    await waitFor(() => expect(grid.scrollTop).toBeLessThan(700));
    fireEvent.mouseUp(window);
    height.mockRestore();
  });
});
