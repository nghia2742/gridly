// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { CellAddress } from "@niano/gridly-core";
import { filterInput } from "../testing/columnMenu.js";
import { EditGrid as Grid } from "../testing/editGrid.js";
import type { GridCellSelectionState, GridColumnDef } from "./types.js";

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get: () => 400,
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get: () => 800,
    configurable: true,
  });
});

afterEach(cleanup);

type User = { id: string; name: string; age: number };

const users: User[] = Array.from({ length: 100 }, (_, index) => ({
  id: `u${index}`,
  name: `User ${index}`,
  age: index,
}));

const columns: GridColumnDef<User>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "age", header: "Age" },
];

const getRowId = (row: User) => row.id;

type GridProps = Parameters<typeof Grid<User>>[0];

function grid(props: Partial<GridProps> = {}): ReactNode {
  return createElement(Grid<User>, { data: users, columns, getRowId, ...props });
}

function EditableGrid(props: Partial<GridProps>) {
  const [data, setData] = useState(props.data ?? users);
  return grid({ ...props, data, onDataChange: setData });
}

function cell(text: string): HTMLElement {
  return screen.getByText(text).closest("td") as HTMLElement;
}

/** The events a real press and release on one cell produce. */
function clickCell(text: string) {
  fireEvent.mouseDown(cell(text));
  fireEvent.mouseUp(cell(text));
  fireEvent.click(cell(text));
}

/** Presses a key where the browser would deliver it: the focused element. */
function press(key: string, extra: Record<string, unknown> = {}) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ...extra });
}

function tabStops(): Element[] {
  return [...document.querySelectorAll('td[tabindex="0"]')];
}

function mockClipboard() {
  const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  return writeText;
}

describe("DOM focus follows the active cell", () => {
  it("focuses the clicked cell and keeps focus through repeated arrow keys", () => {
    render(grid());
    clickCell("User 0");
    expect(document.activeElement).toBe(cell("User 0"));
    for (let step = 1; step <= 10; step += 1) {
      press("ArrowDown");
      expect(document.activeElement).toBe(cell(`User ${step}`));
    }
    press("Enter");
    expect(document.activeElement).toBe(cell("User 11"));
    press("ArrowRight");
    expect(document.activeElement).toBe(cell("11"));
    expect(tabStops()).toEqual([cell("11")]);
  });

  it("activates and focuses the first cell of a drag, then copies the range", async () => {
    const writeText = mockClipboard();
    render(grid());
    fireEvent.mouseDown(cell("User 1"));
    fireEvent.mouseEnter(cell("User 2"));
    fireEvent.mouseEnter(cell("2"));
    fireEvent.mouseUp(cell("2"));
    expect(document.activeElement).toBe(cell("User 1"));
    expect(cell("User 1").className).toContain("gridly-cell-active");
    press("c", { ctrlKey: true });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("User 1\t1\nUser 2\t2"));
  });

  it("moves the selection with arrows and Enter", async () => {
    const writeText = mockClipboard();
    const onCellSelectionChange = vi.fn<(next: GridCellSelectionState) => void>();
    render(grid({ onCellSelectionChange }));
    clickCell("User 0");
    press("ArrowDown");
    press("Enter");
    expect(onCellSelectionChange).toHaveBeenLastCalledWith([
      { anchorRowId: "u2", anchorColumnId: "name", focusRowId: "u2", focusColumnId: "name" },
    ]);
    expect(cell("User 0").getAttribute("aria-selected")).toBe("false");
    press("c", { ctrlKey: true });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("User 2"));
    press("ArrowDown", { shiftKey: true });
    expect(cell("User 2").getAttribute("aria-selected")).toBe("true");
    expect(cell("User 3").getAttribute("aria-selected")).toBe("true");
  });

  it("extends from the active cell when nothing is selected", () => {
    render(grid({ defaultActiveCell: { rowId: "u4", columnId: "name" } }));
    act(() => cell("User 4").focus());
    press("ArrowDown", { shiftKey: true });
    expect(cell("User 4").getAttribute("aria-selected")).toBe("true");
    expect(cell("User 5").getAttribute("aria-selected")).toBe("true");
    expect(cell("User 0").getAttribute("aria-selected")).toBe("false");
  });

  it("does not steal focus when the consumer changes activeCell", () => {
    const view = (activeCell: CellAddress | null) =>
      createElement("div", null, createElement("input", { "aria-label": "Outside" }), [
        createElement(Grid<User>, { key: "grid", data: users, columns, getRowId, activeCell }),
      ]);
    const { rerender } = render(view(null));
    const outside = screen.getByLabelText("Outside");
    outside.focus();
    rerender(view({ rowId: "u3", columnId: "name" }));
    expect(cell("User 3").className).toContain("gridly-cell-active");
    expect(document.activeElement).toBe(outside);
    act(() => screen.getByRole("button", { name: "Name" }).focus());
    rerender(view({ rowId: "u4", columnId: "name" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Name" }));
    act(() => cell("User 4").focus());
    rerender(view({ rowId: "u5", columnId: "name" }));
    expect(document.activeElement).toBe(cell("User 5"));
  });

  it("keeps focus where it is when a controlled consumer rejects the move", () => {
    const onActiveCellChange = vi.fn();
    render(grid({ activeCell: { rowId: "u1", columnId: "name" }, onActiveCellChange }));
    act(() => cell("User 1").focus());
    press("ArrowDown");
    expect(onActiveCellChange).toHaveBeenCalledWith({ rowId: "u2", columnId: "name" });
    expect(document.activeElement).toBe(cell("User 1"));
  });

  it("leaves focus on a control inside a cell renderer, and Enter to it", () => {
    const withButton: GridColumnDef<User>[] = [
      {
        id: "name",
        header: "Name",
        cell: ({ value }) => createElement("button", null, String(value)),
      },
    ];
    render(grid({ columns: withButton }));
    const button = screen.getByRole("button", { name: "User 1" });
    button.focus();
    fireEvent.mouseDown(button);
    fireEvent.click(button);
    expect(document.activeElement).toBe(button);
    expect(cell("User 1").className).toContain("gridly-cell-active");
    expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(true);
    expect(cell("User 1").className).toContain("gridly-cell-active");
    press("ArrowDown");
    expect(document.activeElement).toBe(cell("User 2"));
  });

  it("keeps the active row mounted while it is outside the visible window", async () => {
    const { container } = render(grid());
    clickCell("User 2");
    const root = container.querySelector(".gridly-grid") as HTMLElement;
    root.scrollTop = 2000;
    fireEvent.scroll(root);
    await waitFor(() => expect(screen.queryByText("User 57")).not.toBeNull());
    expect(screen.queryByText("User 20")).toBeNull();
    expect(document.activeElement).toBe(cell("User 2"));
    const rows = [...container.querySelectorAll("tbody tr")] as HTMLElement[];
    const index = rows.indexOf(cell("User 2").parentElement as HTMLElement);
    // Spacers around the separated row keep the total height right.
    expect(rows[index - 1]?.style.height).toBe("70px");
    expect(Number.parseInt(rows[index + 1]?.style.height ?? "0", 10)).toBeGreaterThan(1000);
    press("ArrowDown");
    expect(document.activeElement).toBe(cell("User 3"));
  });
});

describe("focus edge cases", () => {
  it("drops a rejected move once the user leaves the grid", () => {
    const view = (rowId: string) =>
      createElement("div", null, [
        createElement("input", { key: "input", "aria-label": "Outside" }),
        createElement(Grid<User>, {
          key: "grid",
          data: users,
          columns,
          getRowId,
          activeCell: { rowId, columnId: "name" },
        }),
      ]);
    const { rerender } = render(view("u1"));
    act(() => cell("User 1").focus());
    press("ArrowDown");
    const outside = screen.getByLabelText("Outside");
    act(() => outside.focus());
    rerender(view("u2"));
    expect(cell("User 2").className).toContain("gridly-cell-active");
    expect(document.activeElement).toBe(outside);

    act(() => cell("User 2").focus());
    press("ArrowDown");
    const filter = filterInput();
    act(() => filter.focus());
    rerender(view("u3"));
    expect(document.activeElement).toBe(filter);
  });

  it("ignores keys from a portal and keys a control already handled", () => {
    const withMenu: GridColumnDef<User>[] = [
      {
        id: "name",
        header: "Name",
        cell: ({ value, rowId }) =>
          createElement("span", null, [
            createElement(
              "button",
              {
                key: "b",
                onKeyDown: (event: { preventDefault(): void }) => event.preventDefault(),
              },
              String(value),
            ),
            rowId === "u1"
              ? createPortal(createElement("div", { tabIndex: 0 }, "Menu"), document.body, "menu")
              : null,
          ]),
      },
    ];
    render(grid({ columns: withMenu }));
    act(() => screen.getByText("Menu").focus());
    press("ArrowDown");
    expect(document.activeElement).toBe(screen.getByText("Menu"));
    expect(document.querySelector(".gridly-cell-active")).toBeNull();
    const button = screen.getByRole("button", { name: "User 5" });
    act(() => button.focus());
    expect(cell("User 5").className).toContain("gridly-cell-active");
    expect(document.activeElement).toBe(button);
    press("ArrowDown");
    expect(document.activeElement).toBe(button);
  });

  it("does not re-activate a dismissed cell when the window regains focus", () => {
    render(grid());
    clickCell("User 1");
    press("Escape");
    const dismissed = cell("User 1");
    expect(document.activeElement).toBe(dismissed);
    // The element stays activeElement while the window is in the background.
    fireEvent.focusOut(dismissed);
    fireEvent.focusIn(dismissed);
    expect(document.querySelector(".gridly-cell-active")).toBeNull();
    act(() => screen.getByRole("button", { name: "Age" }).focus());
    act(() => cell("User 1").focus());
    expect(cell("User 1").className).toContain("gridly-cell-active");
  });

  it("scrolls an offscreen active cell back when F2 opens its editor", async () => {
    const { container } = render(grid());
    clickCell("User 1");
    const root = container.querySelector(".gridly-grid") as HTMLElement;
    root.scrollTop = 2000;
    fireEvent.scroll(root);
    await waitFor(() => expect(screen.queryByText("User 57")).not.toBeNull());
    const target = cell("User 1");
    target.getBoundingClientRect = () => new DOMRect(0, -1900, 100, 35);
    press("F2");
    expect(root.scrollTop).toBe(100);
  });
});

describe("keyboard entry and editing", () => {
  it("offers the first cell as the only tab stop and activates it on focus", () => {
    const onActiveCellChange = vi.fn();
    render(grid({ onActiveCellChange }));
    expect(tabStops()).toEqual([cell("User 0")]);
    act(() => cell("User 0").focus());
    expect(onActiveCellChange).toHaveBeenCalledTimes(1);
    expect(cell("User 0").className).toContain("gridly-cell-active");
    press("ArrowDown");
    expect(document.activeElement).toBe(cell("User 1"));
  });

  it("edits with F2 and Enter, then returns focus to the cell", async () => {
    render(createElement(EditableGrid));
    act(() => cell("User 0").focus());
    press("ArrowDown");
    press("F2");
    const editor = screen.getByLabelText("Cell editor");
    expect(document.activeElement).toBe(editor);
    fireEvent.change(editor, { target: { value: "Renamed" } });
    press("Enter");
    await waitFor(() => expect(screen.queryByLabelText("Cell editor")).toBeNull());
    expect(document.activeElement).toBe(cell("Renamed"));
    press("ArrowDown");
    expect(document.activeElement).toBe(cell("User 2"));
  });

  it("returns focus after Escape, and ignores F2 on read-only cells", () => {
    render(grid());
    clickCell("User 1");
    press("F2");
    press("Escape");
    expect(document.activeElement).toBe(cell("User 1"));
    press("ArrowRight");
    press("F2");
    expect(screen.queryByLabelText("Cell editor")).toBeNull();
    expect(document.activeElement).toBe(cell("1"));
  });

  it("does not pull focus back when the editor closes because focus left", () => {
    render(createElement("div", null, createElement("input", { "aria-label": "Outside" }), grid()));
    clickCell("User 1");
    press("F2");
    act(() => screen.getByLabelText("Outside").focus());
    expect(screen.queryByLabelText("Cell editor")).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText("Outside"));
  });

  it("keeps focus in the grid when an edit filters its own row out", async () => {
    render(
      createElement(EditableGrid, {
        data: users.slice(0, 5),
        defaultColumnFilters: [{ id: "name", value: "User" }],
      }),
    );
    clickCell("User 1");
    press("F2");
    fireEvent.change(screen.getByLabelText("Cell editor"), { target: { value: "Gone" } });
    press("Enter");
    await waitFor(() => expect(screen.queryByLabelText("Cell editor")).toBeNull());
    expect(document.activeElement).toBe(cell("User 0"));
  });

  it("focuses a custom editor's first control and returns focus, also from a portal", () => {
    const custom: GridColumnDef<User>[] = [
      {
        id: "name",
        header: "Name",
        editable: true,
        renderEditor: ({ commit }) =>
          createElement("div", null, [
            createElement("button", { key: "trigger" }, "Trigger"),
            createPortal(
              createElement("button", { key: "option", onClick: () => commit("Picked") }, "Option"),
              document.body,
              "portal",
            ),
          ]),
      },
    ];
    render(createElement(EditableGrid, { columns: custom }));
    clickCell("User 1");
    press("F2");
    expect(document.activeElement).toBe(screen.getByText("Trigger"));
    act(() => screen.getByText("Option").focus());
    fireEvent.click(screen.getByText("Option"));
    expect(document.activeElement).toBe(cell("Picked"));
  });
});

it("returns focus when a custom editor commits and then cancels", () => {
  const custom: GridColumnDef<User>[] = [
    {
      id: "name",
      header: "Name",
      editable: true,
      renderEditor: ({ commit, cancel }) =>
        createElement(
          "button",
          {
            onClick: () => {
              commit("Picked");
              cancel();
            },
          },
          "Pick",
        ),
    },
  ];
  render(createElement(EditableGrid, { columns: custom }));
  clickCell("User 1");
  press("F2");
  fireEvent.click(screen.getByText("Pick"));
  expect(document.activeElement).toBe(cell("Picked"));
});

describe("semantics", () => {
  it("exposes grid roles, row positions and counts", () => {
    render(grid());
    const table = screen.getByRole("grid");
    expect(table.getAttribute("aria-rowcount")).toBe("101");
    expect(table.getAttribute("aria-multiselectable")).toBe("true");
    expect(cell("User 0").getAttribute("role")).toBe("gridcell");
    expect(cell("User 0").parentElement?.getAttribute("role")).toBe("row");
    expect(cell("User 0").parentElement?.getAttribute("aria-rowindex")).toBe("2");
  });

  it("sorts with a real button and reports aria-sort on the header cell", () => {
    render(grid());
    const button = screen.getByRole("button", { name: "Age" });
    const header = button.closest("th");
    expect(button.tagName).toBe("BUTTON");
    expect(header?.hasAttribute("aria-sort")).toBe(false);
    const indicator = button.querySelector(".gridly-sort-indicator");
    expect(indicator?.getAttribute("data-sort")).toBe("none");
    // Enter must reach the button and not move the active cell.
    expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(true);
    expect(document.querySelector(".gridly-cell-active")).toBeNull();
    fireEvent.click(button);
    const first = header?.getAttribute("aria-sort");
    expect(indicator?.getAttribute("data-sort")).toBe(first === "ascending" ? "asc" : "desc");
    fireEvent.click(button);
    expect(header?.getAttribute("aria-sort")).not.toBe(first);
  });

  it("shows an empty row only when filters hide existing data", () => {
    const { rerender } = render(grid({ data: [] }));
    expect(screen.queryByText("No matching rows")).toBeNull();
    rerender(grid());
    const filter = filterInput();
    fireEvent.change(filter, { target: { value: "nobody" } });
    expect(cell("No matching rows").getAttribute("colspan")).toBe("2");
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("2");
    fireEvent.change(filter, { target: { value: "" } });
    expect(screen.queryByText("No matching rows")).toBeNull();
  });

  it("turns off native text selection on data cells only", () => {
    render(grid());
    expect(cell("User 0").style.userSelect).toBe("none");
    expect(filterInput().closest('[style*="user-select"]')).toBeNull();
    fireEvent.doubleClick(cell("User 0"));
    expect(screen.getByLabelText("Cell editor").closest('[style*="user-select"]')).toBeNull();
  });
});

describe("accessible name", () => {
  it("has no name unless the consumer gives one", () => {
    render(grid());
    const table = screen.getByRole("grid");
    expect(table.hasAttribute("aria-label")).toBe(false);
    expect(table.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("puts aria-label on the grid", () => {
    render(grid({ "aria-label": "Team members" }));
    expect(screen.getByRole("grid", { name: "Team members" }).tagName).toBe("TABLE");
  });

  it("names the grid by another element with aria-labelledby", () => {
    render(
      createElement(
        "div",
        null,
        createElement("h2", { id: "title" }, "Staff"),
        grid({
          "aria-labelledby": "title",
        }),
      ),
    );
    expect(screen.getByRole("grid", { name: "Staff" }).getAttribute("aria-labelledby")).toBe(
      "title",
    );
  });
});
