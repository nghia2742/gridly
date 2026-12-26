// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState, type ComponentProps } from "react";
import { chooseInMenu, filterInput, menuButton } from "../testing/columnMenu.js";
import { HEIGHT, ROW, stubGridLayout } from "../testing/gridLayout.js";
import { EditGrid as Grid } from "../testing/editGrid.js";
import type { GridColumnDef } from "./types.js";

type Item = { id: string; name: string; team: string; score: number };

const items: Item[] = [
  { id: "r0", name: "Alpha", team: "Red", score: 12 },
  { id: "r1", name: "Beta", team: "Blue", score: 25 },
  { id: "r2", name: "Gamma", team: "Green", score: 31 },
];

const columns: GridColumnDef<Item>[] = [
  { id: "name", header: "Name", editable: true, filterable: true, width: 100 },
  { id: "team", header: "Team", editable: true, filterable: true, width: 120, maxWidth: 300 },
  { id: "score", header: "Score", editable: true, filterable: true, width: 80 },
];

function Example(props: Partial<ComponentProps<typeof Grid<Item>>>) {
  const [data, setData] = useState(items);
  return (
    <Grid<Item>
      data={data}
      columns={columns}
      getRowId={(row) => row.id}
      onDataChange={setData}
      {...props}
    />
  );
}

const headers = () =>
  screen
    .getAllByRole("columnheader")
    .map((header) => header.querySelector(".gridly-header-label")?.textContent);
const rowTexts = (index: number) =>
  Array.from(document.querySelector(`tr[data-index="${index}"]`)?.children ?? []).map(
    (cell) => cell.textContent,
  );
const cell = (text: string) => screen.getByText(text).closest("td") as HTMLElement;
const columnWidths = () =>
  Array.from(document.querySelectorAll("col")).map((column) => column.style.width);
const handle = (column: string) =>
  menuButton(column).closest("th")?.querySelector(".gridly-resize-handle") as HTMLElement;
const pointer = (type: string, clientX: number) =>
  act(() => {
    window.dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, bubbles: true }));
  });

beforeEach(stubGridLayout);
afterEach(cleanup);

describe("column menu", () => {
  it("sorts, marks the active direction and clears the sort", () => {
    render(<Example />);
    chooseInMenu("Name", "Sort Z to A");
    expect(rowTexts(0)[0]).toBe("Gamma");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(menuButton("Name"));

    fireEvent.click(menuButton("Name"));
    const pressed = screen.getByRole("button", { name: "Sort Z to A" });
    expect(pressed.getAttribute("aria-pressed")).toBe("true");
    expect(pressed.getAttribute("title")).toBe("Clear sort");
    fireEvent.click(pressed);
    expect(rowTexts(0)[0]).toBe("Alpha");
  });

  it("filters text and numbers, and shows that a column is filtered", async () => {
    render(<Example />);
    expect(screen.queryByLabelText("Filter Score")).toBeNull();
    fireEvent.change(filterInput("Score"), { target: { value: "25" } });
    await waitFor(() => expect(screen.queryByText("Gamma")).toBeNull());
    expect(screen.queryByText("Alpha")).toBeNull();
    expect(screen.getByText("Beta")).not.toBeNull();
    expect(menuButton("Score").getAttribute("aria-label")).toBe("Score column options, filtered");
    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(screen.getByText("Gamma")).not.toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText("Filter Score"));
  });

  it("closes on Escape, on its own button and on a press outside", () => {
    render(<Example />);
    const button = menuButton("Team");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(button);

    fireEvent.click(button);
    fireEvent.pointerDown(button);
    fireEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(button);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("names the directions of the sort by what the column holds", () => {
    render(<Example />);
    fireEvent.click(menuButton("Score"));
    expect(screen.getByRole("button", { name: "Sort low to high" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Sort high to low" })).not.toBeNull();
  });

  it("starts with the focus on a button, so a phone does not open its keyboard", () => {
    render(<Example />);
    fireEvent.click(menuButton("Name"));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Sort A to Z" }));
  });

  it("marks the pin side, and unpins when the pressed one is chosen", () => {
    render(<Example />);
    chooseInMenu("Team", "Pin left");
    expect(headers()[0]).toBe("Team");
    fireEvent.click(menuButton("Team"));
    const left = screen.getByRole("button", { name: "Pin left" });
    expect(left.getAttribute("aria-pressed")).toBe("true");
    expect(left.getAttribute("title")).toBe("Unpin");
    fireEvent.click(left);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(headers()[0]).toBe("Name");
  });

  it("keeps grid shortcuts away from keys pressed in the menu", () => {
    render(<Example />);
    fireEvent.mouseDown(cell("Alpha"));
    fireEvent.click(menuButton("Name"));
    fireEvent.keyDown(screen.getByRole("button", { name: "Pin left" }), { key: "ArrowDown" });
    expect(cell("Alpha").className).toContain("gridly-cell-active");
  });

  it("leaves out what a column does not allow", () => {
    const fixed: GridColumnDef<Item>[] = [
      {
        id: "name",
        header: "Name",
        sortable: false,
        pinnable: false,
        hideable: false,
        resizable: false,
        reorderable: false,
      },
      { id: "team", header: "Team", pinnable: false },
    ];
    render(<Example columns={fixed} />);
    expect(screen.queryByRole("button", { name: /^Name/ })).toBeNull();
    fireEvent.click(menuButton("Team"));
    expect(screen.queryByRole("button", { name: "Pin left" })).toBeNull();
    expect(screen.queryByLabelText("Filter Team")).toBeNull();
    expect(document.querySelectorAll(".gridly-resize-handle")).toHaveLength(1);
  });
});

describe("column icon", () => {
  it("shows the icon without changing the name of the header", () => {
    const withIcon: GridColumnDef<Item>[] = [
      { id: "name", header: "Name", icon: <i data-testid="icon" /> },
      { id: "team", header: "Team", icon: <i data-testid="icon" />, sortable: false },
    ];
    render(<Example columns={withIcon} />);
    expect(screen.getAllByTestId("icon")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Name" })).not.toBeNull();
    expect(headers()).toEqual(["Name", "Team"]);
  });
});

describe("column pinning", () => {
  it("moves pinned columns to their side in the header and every row", () => {
    render(<Example />);
    chooseInMenu("Score", "Pin left");
    chooseInMenu("Name", "Pin right");
    expect(headers()).toEqual(["Score", "Team", "Name"]);
    expect(rowTexts(0)).toEqual(["12", "Red", "Alpha"]);
    expect(cell("12").style.position).toBe("sticky");
    expect(cell("12").style.left).toBe("0px");
    expect(cell("Alpha").style.right).toBe("0px");

    const shadows = Array.from(document.querySelectorAll<HTMLElement>(".gridly-pin-shadow"));
    expect(shadows.map((shadow) => shadow.dataset.edge)).toEqual(["right", "left"]);
    chooseInMenu("Team", "Pin left");
    expect(document.querySelector(".gridly-pin-shadow")).toBeNull();
    chooseInMenu("Team", "Pin left");

    chooseInMenu("Score", "Pin left");
    expect(headers()).toEqual(["Team", "Score", "Name"]);
  });

  it("shows a pin in pinned headers, which unpins without sorting", () => {
    const onColumnPinningChange = vi.fn();
    const onSortingChange = vi.fn();
    render(
      <Example
        defaultColumnPinning={{ left: ["score"], right: ["name"] }}
        onColumnPinningChange={onColumnPinningChange}
        onSortingChange={onSortingChange}
      />,
    );
    expect(document.querySelectorAll(".gridly-header-pin")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Unpin Team" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Unpin Score" }));
    expect(onColumnPinningChange).toHaveBeenLastCalledWith({ left: [], right: ["name"] });
    expect(headers()).toEqual(["Team", "Score", "Name"]);
    expect(screen.queryByRole("button", { name: "Unpin Score" })).toBeNull();
    expect(document.activeElement).toBe(menuButton("Score"));

    fireEvent.click(screen.getByRole("button", { name: "Unpin Name" }));
    expect(headers()).toEqual(["Name", "Team", "Score"]);
    expect(document.activeElement).toBe(menuButton("Name"));
    expect(onSortingChange).not.toHaveBeenCalled();
  });

  it("only marks a pinned column that the user cannot unpin", () => {
    render(
      <Example
        columns={columns.map((column) => ({ ...column, pinnable: false }))}
        defaultColumnPinning={{ left: ["score"], right: [] }}
      />,
    );
    const pin = document.querySelector(".gridly-header-pin");
    expect(pin?.tagName).toBe("SPAN");
    expect(pin?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("button", { name: /^Unpin/ })).toBeNull();
  });

  it("moves and selects in the displayed order", () => {
    render(<Example defaultColumnPinning={{ left: ["score"], right: [] }} />);
    fireEvent.mouseDown(cell("12"));
    fireEvent.keyDown(cell("12"), { key: "ArrowRight" });
    expect(cell("Alpha").className).toContain("gridly-cell-active");

    fireEvent.mouseDown(cell("12"));
    fireEvent.keyDown(cell("12"), { key: "ArrowRight", shiftKey: true });
    const selected = Array.from(document.querySelectorAll(".gridly-cell-selected"));
    expect(selected.map((entry) => entry.textContent)).toEqual(["12", "Alpha"]);
  });

  it("copies and pastes in the displayed order", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    try {
      render(<Example defaultColumnPinning={{ left: ["score"], right: [] }} />);
      fireEvent.mouseDown(cell("12"));
      fireEvent.keyDown(cell("12"), { key: "ArrowRight", shiftKey: true });
      fireEvent.keyDown(cell("12"), { key: "c", ctrlKey: true });
      await waitFor(() => expect(writeText).toHaveBeenCalledWith("12\tAlpha"));

      fireEvent.paste(cell("12"), { clipboardData: { getData: () => "99\tPasted" } });
      await waitFor(() => expect(rowTexts(0)).toEqual(["99", "Pasted", "Red"]));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("fills along the displayed columns", () => {
    render(<Example defaultColumnPinning={{ left: ["team"], right: [] }} />);
    fireEvent.mouseDown(cell("Red"));
    const fill = document.querySelector(".gridly-fill-handle") as HTMLElement;
    fireEvent.pointerDown(fill, { clientX: 95, clientY: ROW + 30, pointerId: 1, button: 0 });
    pointer("pointermove", 150);
    act(() => {
      window.dispatchEvent(
        new PointerEvent("pointerup", { clientX: 150, clientY: ROW + 10, pointerId: 1 }),
      );
    });
    expect(rowTexts(0)).toEqual(["Red", "Red", "12"]);
  });

  it("keeps the order the consumer controls", () => {
    const onColumnPinningChange = vi.fn();
    render(
      <Example
        columnPinning={{ left: ["team"], right: [] }}
        onColumnPinningChange={onColumnPinningChange}
      />,
    );
    chooseInMenu("Score", "Pin left");
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ["team", "score"], right: [] });
    expect(headers()).toEqual(["Team", "Name", "Score"]);
  });
});

describe("column resizing", () => {
  it("follows the pointer from the rendered width and stops on release", () => {
    render(<Example />);
    vi.spyOn(
      menuButton("Name").closest("th") as HTMLElement,
      "getBoundingClientRect",
    ).mockReturnValue(new DOMRect(0, 0, 100, 30));
    fireEvent.pointerDown(handle("Name"), { clientX: 100, pointerId: 1, button: 0 });
    pointer("pointermove", 150);
    expect(columnWidths()).toEqual(["150px", "120px", ""]);
    pointer("pointermove", 0);
    expect(columnWidths()[0]).toBe("60px");
    pointer("pointerup", 0);
    pointer("pointermove", 300);
    expect(columnWidths()[0]).toBe("60px");

    fireEvent.doubleClick(handle("Name"));
    expect(columnWidths()[0]).toBe("100px");
  });

  it("shows a guide with the current width only while dragging", () => {
    render(<Example defaultColumnSizing={{ name: 130 }} />);
    const size = () => document.querySelector(".gridly-resize-size")?.textContent;
    fireEvent.pointerDown(handle("Name"), { clientX: 0, pointerId: 1, button: 2 });
    expect(size()).toBeUndefined();
    fireEvent.pointerDown(handle("Name"), { clientX: 0, pointerId: 1, button: 0 });
    expect(size()).toBe("130 px");
    expect(document.querySelectorAll(".gridly-resize-guide")).toHaveLength(1);
    pointer("pointerup", 0);
    expect(size()).toBeUndefined();

    fireEvent.pointerDown(handle("Name"), { clientX: 0, pointerId: 1, button: 0 });
    fireEvent.keyDown(window, { key: "Escape" });
    expect(size()).toBeUndefined();
  });

  it("restores the width on Escape", () => {
    render(<Example defaultColumnSizing={{ name: 130 }} />);
    fireEvent.pointerDown(handle("Name"), { clientX: 0, pointerId: 1, button: 0 });
    pointer("pointermove", 20);
    expect(columnWidths()[0]).not.toBe("130px");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(columnWidths()[0]).toBe("130px");
  });

  it("takes a typed width within the limits and resets it", () => {
    const onColumnSizingChange = vi.fn();
    render(<Example onColumnSizingChange={onColumnSizingChange} />);
    fireEvent.click(menuButton("Team"));
    const input = screen.getByLabelText("Width of Team in pixels");
    fireEvent.change(input, { target: { value: "900" } });
    expect(onColumnSizingChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onColumnSizingChange).toHaveBeenLastCalledWith({ team: 300 });
    fireEvent.click(screen.getByRole("button", { name: "Reset width" }));
    expect(onColumnSizingChange).toHaveBeenLastCalledWith({});
  });

  it("steps the width, and offers the reset only for a changed one", () => {
    const onColumnSizingChange = vi.fn();
    render(
      <Example defaultColumnSizing={{ name: 130 }} onColumnSizingChange={onColumnSizingChange} />,
    );
    fireEvent.click(menuButton("Name"));
    fireEvent.click(screen.getByRole("button", { name: "Wider" }));
    expect(onColumnSizingChange).toHaveBeenLastCalledWith({ name: 140 });
    fireEvent.click(screen.getByRole("button", { name: "Narrower" }));
    expect(onColumnSizingChange).toHaveBeenLastCalledWith({ name: 130 });
    expect(screen.queryByRole("button", { name: "Reset width" })).not.toBeNull();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(menuButton("Team"));
    expect(screen.queryByRole("button", { name: "Reset width" })).toBeNull();
  });

  it("keeps a typed width when a press outside closes the menu", () => {
    render(<Example />);
    fireEvent.click(menuButton("Name"));
    const input = screen.getByLabelText("Width of Name in pixels");
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "140" } });
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(columnWidths()[0]).toBe("140px");
  });
});

describe("editing without layout shift", () => {
  it("keeps the height of the cell and takes the editor out of the layout", () => {
    render(<Example />);
    fireEvent.doubleClick(cell("Alpha"));
    const input = screen.getByLabelText("Cell editor");
    expect(input.closest("td")?.style.height).toBe(`${ROW}px`);
    expect(input.closest("form")?.style.position).toBe("absolute");
  });

  it("floats the validation message, above the cell when there is no room below", () => {
    const strict: GridColumnDef<Item>[] = [
      { id: "name", header: "Name", editable: true, validate: () => "Not allowed" },
    ];
    render(<Example columns={strict} />);
    fireEvent.doubleClick(cell("Alpha"));
    // The stub reports the message as part of its row; put it past the bottom edge.
    const measure = vi
      .spyOn(HTMLSpanElement.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(0, HEIGHT - 5, 50, 20));
    fireEvent.keyDown(screen.getByLabelText("Cell editor"), { key: "Enter" });
    return screen
      .findByRole("alert")
      .then((alert) => {
        expect(alert.parentElement?.style.position).toBe("absolute");
        expect(alert.parentElement?.style.bottom).toBe("100%");
      })
      .finally(() => measure.mockRestore());
  });
});
