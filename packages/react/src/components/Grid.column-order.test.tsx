// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState, type ComponentProps } from "react";
import { chooseInMenu, menuButton } from "../testing/columnMenu.js";
import { COLUMN, ROW, stubGridLayout } from "../testing/gridLayout.js";
import { EditGrid as Grid } from "../testing/editGrid.js";
import type { GridColumnDef } from "./types.js";

type Item = { id: string; name: string; team: string; score: number; city: string };

const items: Item[] = [
  { id: "r0", name: "Beta", team: "Red", score: 12, city: "Hue" },
  { id: "r1", name: "Alpha", team: "Blue", score: 25, city: "Vinh" },
];

const columns: GridColumnDef<Item>[] = [
  { id: "name", header: "Name", editable: true, width: COLUMN },
  { id: "team", header: "Team", editable: true, width: COLUMN },
  { id: "score", header: "Score", editable: true, width: COLUMN },
  { id: "city", header: "City", editable: true, width: COLUMN },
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
const sortButton = (column: string) => screen.getByRole("button", { name: column });
const indicator = () => document.querySelector<HTMLElement>(".gridly-drop-indicator");
const pointer = (type: string, clientX: number, buttons = type === "pointermove" ? 1 : 0) =>
  act(() => {
    window.dispatchEvent(new PointerEvent(type, { clientX, clientY: 10, pointerId: 1, buttons }));
  });
/** A click made with the mouse; one from the keyboard has `detail` 0. */
const mouseClick = (element: Element) => fireEvent.click(element, { detail: 1 });
/** Presses the middle of a header. Columns are COLUMN wide and start at 0. */
const press = (column: string, init: PointerEventInit = {}) => {
  const x = headers().indexOf(column) * COLUMN + COLUMN / 2;
  fireEvent.pointerDown(sortButton(column), {
    clientX: x,
    clientY: 10,
    pointerId: 1,
    button: 0,
    ...init,
  });
};
const drag = (column: string, toX: number) => {
  press(column);
  pointer("pointermove", toX);
  pointer("pointerup", toX);
  // Browsers send a click after the release.
  mouseClick(sortButton(column));
};

beforeEach(stubGridLayout);
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("column order state", () => {
  it("starts from the default order and adds the columns it does not list", () => {
    render(<Example defaultColumnOrder={["score", "gone", "name"]} />);
    expect(headers()).toEqual(["Score", "Name", "Team", "City"]);
    expect(rowTexts(0)).toEqual(["12", "Beta", "Red", "Hue"]);
  });

  it("proposes the whole order and leaves a controlled one alone", () => {
    const onColumnOrderChange = vi.fn();
    render(<Example columnOrder={["team"]} onColumnOrderChange={onColumnOrderChange} />);
    drag("Team", 2.8 * COLUMN);
    expect(onColumnOrderChange).toHaveBeenCalledExactlyOnceWith(["name", "score", "team", "city"]);
    expect(headers()).toEqual(["Team", "Name", "Score", "City"]);
  });

  it("returns an unpinned column to its place in the order", () => {
    render(<Example defaultColumnOrder={["city", "score", "team", "name"]} />);
    chooseInMenu("Team", "Pin left");
    expect(headers()).toEqual(["Team", "City", "Score", "Name"]);
    chooseInMenu("Team", "Unpin");
    expect(headers()).toEqual(["City", "Score", "Team", "Name"]);
  });
});

describe("dragging a header", () => {
  it("shows where the column lands and moves it on release", () => {
    render(<Example />);
    press("Name");
    expect(indicator()).toBeNull();
    pointer("pointermove", 2.2 * COLUMN);
    expect(indicator()?.closest("th")?.dataset.columnId).toBe("team");
    expect(indicator()?.dataset.edge).toBe("right");
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
    pointer("pointerup", 2.2 * COLUMN);
    expect(headers()).toEqual(["Team", "Name", "Score", "City"]);
    expect(rowTexts(0)).toEqual(["Red", "Beta", "12", "Hue"]);
    expect(indicator()).toBeNull();

    press("City");
    pointer("pointermove", 10);
    expect(indicator()?.closest("th")?.dataset.columnId).toBe("team");
    expect(indicator()?.dataset.edge).toBe("left");
    pointer("pointerup", 10);
    expect(headers()).toEqual(["City", "Team", "Name", "Score"]);
  });

  it("does not move a column dropped next to its own place", () => {
    const onColumnOrderChange = vi.fn();
    render(<Example onColumnOrderChange={onColumnOrderChange} />);
    drag("Team", 2.2 * COLUMN);
    drag("Team", 0.8 * COLUMN);
    expect(onColumnOrderChange).not.toHaveBeenCalled();
  });

  it("sorts on a click but not after a drag", async () => {
    render(<Example />);
    drag("Name", 3.8 * COLUMN);
    expect(headers()).toEqual(["Team", "Score", "City", "Name"]);
    expect(rowTexts(0)[3]).toBe("Beta");

    await new Promise((done) => setTimeout(done));
    press("Name");
    pointer("pointermove", 3.5 * COLUMN + 2);
    pointer("pointerup", 3.5 * COLUMN + 2);
    mouseClick(sortButton("Name"));
    expect(rowTexts(0)[3]).toBe("Alpha");
  });

  it("stops on Escape without moving, sorting or clearing the selection", async () => {
    render(<Example />);
    fireEvent.mouseDown(cell("Red"));
    press("Name");
    pointer("pointermove", 3 * COLUMN);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(indicator()).toBeNull();
    await new Promise((done) => setTimeout(done));
    pointer("pointerup", 3 * COLUMN);
    mouseClick(sortButton("Name"));
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
    expect(rowTexts(0)[0]).toBe("Beta");
    expect(cell("Red").className).toContain("gridly-cell-selected");
  });

  it.each(["pointercancel", "blur"])("stops on %s", (type) => {
    render(<Example />);
    press("Name");
    pointer("pointermove", 3 * COLUMN);
    if (type === "blur") fireEvent.blur(window);
    else pointer(type, 3 * COLUMN);
    expect(indicator()).toBeNull();
    pointer("pointerup", 3 * COLUMN);
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
  });

  it("ends when the button was released outside the page", () => {
    render(<Example />);
    press("Name");
    pointer("pointermove", 3 * COLUMN, 0);
    expect(indicator()).toBeNull();
    pointer("pointermove", 3 * COLUMN);
    expect(indicator()).toBeNull();

    press("Name");
    pointer("pointermove", 3 * COLUMN);
    expect(indicator()).not.toBeNull();
    pointer("pointermove", 3.2 * COLUMN, 0);
    pointer("pointerup", 3.2 * COLUMN);
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
  });

  it("lets a keyboard click through after a cancelled drag", () => {
    render(<Example />);
    press("Name");
    pointer("pointermove", 3 * COLUMN);
    fireEvent.blur(window);
    fireEvent.click(sortButton("Name"), { detail: 0 });
    expect(rowTexts(0)[0]).toBe("Alpha");
  });

  it("stops when the columns change", () => {
    const { rerender } = render(<Example />);
    press("Name");
    pointer("pointermove", 3 * COLUMN);
    rerender(<Example columns={columns.slice(0, 3)} />);
    expect(indicator()).toBeNull();
    pointer("pointerup", 3 * COLUMN);
    expect(headers()).toEqual(["Name", "Team", "Score"]);
  });

  it("leaves touch, other buttons, the menu button and the resize handle alone", () => {
    render(<Example />);
    const attempt = () => {
      pointer("pointermove", 3 * COLUMN);
      expect(indicator()).toBeNull();
      pointer("pointerup", 3 * COLUMN);
    };
    press("Name", { pointerType: "touch" });
    attempt();
    press("Name", { button: 2 });
    attempt();
    const start = { clientX: 50, clientY: 10, pointerId: 1, button: 0 };
    fireEvent.pointerDown(menuButton("Name"), start);
    attempt();
    const handle = menuButton("Name").closest("th")?.querySelector(".gridly-resize-handle");
    fireEvent.pointerDown(handle as Element, start);
    attempt();
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
  });

  it("keeps a column on its side of the pinned ones", () => {
    const onColumnOrderChange = vi.fn();
    const onColumnPinningChange = vi.fn();
    render(
      <Example
        defaultColumnPinning={{ left: ["name", "team"], right: [] }}
        onColumnPinningChange={onColumnPinningChange}
        onColumnOrderChange={onColumnOrderChange}
      />,
    );
    drag("Name", 3.9 * COLUMN);
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ["team", "name"], right: [] });
    expect(headers()).toEqual(["Team", "Name", "Score", "City"]);
    expect(onColumnOrderChange).not.toHaveBeenCalled();
    drag("City", 10);
    expect(headers()).toEqual(["Team", "Name", "City", "Score"]);
  });
});

describe("moving from the menu", () => {
  it("moves step by step, keeps the menu open and stops at the ends", () => {
    render(<Example />);
    fireEvent.click(menuButton("Team"));
    const left = screen.getByRole("button", { name: "Move left" });
    const right = screen.getByRole("button", { name: "Move right" });
    act(() => right.focus());
    expect(screen.getByRole("status").textContent).toBe("Position 2 of 4");
    fireEvent.click(right);
    fireEvent.click(right);
    expect(headers()).toEqual(["Name", "Score", "City", "Team"]);
    expect(screen.getByRole("status").textContent).toBe("Position 4 of 4");
    expect(right.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(right);
    fireEvent.click(right);
    expect(headers()).toEqual(["Name", "Score", "City", "Team"]);
    fireEvent.click(left);
    expect(headers()).toEqual(["Name", "Score", "Team", "City"]);
  });

  it("moves a pinned column within its side", () => {
    render(<Example defaultColumnPinning={{ left: [], right: ["name", "team"] }} />);
    chooseInMenu("Team", "Move left");
    expect(headers()).toEqual(["Score", "City", "Team", "Name"]);
    expect(screen.getByRole("status").textContent).toBe("Position 1 of 2");
  });

  it("is not offered for a column that cannot be moved, which others can still pass", () => {
    const fixed = columns.map((column) =>
      column.id === "team" ? { ...column, reorderable: false } : column,
    );
    render(<Example columns={fixed} />);
    drag("Team", 3.9 * COLUMN);
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
    fireEvent.click(menuButton("Team"));
    expect(screen.queryByRole("button", { name: "Move left" })).toBeNull();
    chooseInMenu("Name", "Move right");
    expect(headers()).toEqual(["Team", "Name", "Score", "City"]);
  });
});

describe("working in the new order", () => {
  const order = ["score", "name", "city", "team"];

  it("navigates and keeps the active cell on its column", () => {
    render(<Example defaultColumnOrder={order} />);
    fireEvent.mouseDown(cell("12"));
    fireEvent.keyDown(cell("12"), { key: "ArrowRight" });
    expect(cell("Beta").className).toContain("gridly-cell-active");
    drag("Name", 3.9 * COLUMN);
    expect(headers()).toEqual(["Score", "City", "Team", "Name"]);
    expect(cell("Beta").className).toContain("gridly-cell-active");
  });

  it("copies and pastes", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const readText = vi.fn().mockResolvedValue("99\tPasted");
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText, readText } });
    try {
      render(<Example defaultColumnOrder={order} />);
      fireEvent.mouseDown(cell("12"));
      fireEvent.keyDown(cell("12"), { key: "ArrowRight", shiftKey: true });
      fireEvent.keyDown(cell("12"), { key: "c", ctrlKey: true });
      await waitFor(() => expect(writeText).toHaveBeenCalledWith("12\tBeta"));
      fireEvent.keyDown(cell("12"), { key: "v", ctrlKey: true });
      await waitFor(() => expect(rowTexts(0)).toEqual(["99", "Pasted", "Hue", "Red"]));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("fills along the displayed columns", () => {
    render(<Example defaultColumnOrder={order} />);
    fireEvent.mouseDown(cell("Beta"));
    const fill = document.querySelector(".gridly-fill-handle") as HTMLElement;
    fireEvent.pointerDown(fill, { clientX: 195, clientY: ROW + 30, pointerId: 1, button: 0 });
    act(() => {
      for (const type of ["pointermove", "pointerup"]) {
        window.dispatchEvent(
          new PointerEvent(type, { clientX: 250, clientY: ROW + 10, pointerId: 1 }),
        );
      }
    });
    expect(rowTexts(0)).toEqual(["12", "Beta", "Beta", "Red"]);
  });
});
