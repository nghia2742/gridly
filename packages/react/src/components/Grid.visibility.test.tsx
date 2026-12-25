// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, useState, type ComponentProps } from "react";
import { menuButton, showAllColumns } from "../testing/columnMenu.js";
import { cellAt, select, stubClipboard } from "../testing/formGrid.js";
import { COLUMN, stubGridLayout } from "../testing/gridLayout.js";
import { EditGrid as Grid } from "../testing/editGrid.js";
import { GridCore } from "./GridCore.js";
import { useGridForm, type GridForm } from "../form/useGridForm.js";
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
const root = () => document.querySelector(".gridly-grid") as HTMLElement;
const key = (name: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? root(), { key: name, ...init });
const checkbox = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;
const openColumns = (column: string) => {
  fireEvent.click(menuButton(column));
  showAllColumns();
};
/** Opens the menu of a column and toggles one box of its column list. */
const toggle = (column: string, target: string) => {
  if (screen.queryByRole("dialog") === null) openColumns(column);
  fireEvent.click(checkbox(target));
};
let clipboard = "";

beforeEach(() => {
  stubGridLayout();
  stubClipboard();
  clipboard = "";
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: (text: string) => {
        clipboard = text;
        return Promise.resolve();
      },
      readText: () => Promise.resolve(clipboard),
    },
    configurable: true,
  });
});
afterEach(cleanup);

describe("column visibility state", () => {
  it("starts from the default state and ignores unknown columns", () => {
    render(<Example defaultColumnVisibility={{ team: false, gone: false }} />);
    expect(headers()).toEqual(["Name", "Score", "City"]);
    expect(rowTexts(0)).toEqual(["Beta", "12", "Hue"]);
  });

  it("proposes the whole state and owns it when uncontrolled", () => {
    const onColumnVisibilityChange = vi.fn();
    render(
      <Example
        defaultColumnVisibility={{ city: false }}
        onColumnVisibilityChange={onColumnVisibilityChange}
      />,
    );
    toggle("Name", "Team");
    expect(onColumnVisibilityChange).toHaveBeenLastCalledWith({ city: false, team: false });
    expect(headers()).toEqual(["Name", "Score"]);
    toggle("Name", "City");
    expect(onColumnVisibilityChange).toHaveBeenLastCalledWith({ city: true, team: false });
    expect(headers()).toEqual(["Name", "Score", "City"]);
  });

  it("leaves a controlled state alone and follows its changes", () => {
    const onColumnVisibilityChange = vi.fn();
    const { rerender } = render(
      <Example
        columnVisibility={{ team: false }}
        onColumnVisibilityChange={onColumnVisibilityChange}
      />,
    );
    toggle("Name", "Team");
    expect(onColumnVisibilityChange).toHaveBeenCalledExactlyOnceWith({ team: true });
    expect(headers()).toEqual(["Name", "Score", "City"]);
    rerender(
      <Example
        columnVisibility={{ team: true, city: false }}
        onColumnVisibilityChange={onColumnVisibilityChange}
      />,
    );
    expect(headers()).toEqual(["Name", "Team", "Score"]);
  });

  it("always keeps one column: a state that hides all shows the first", () => {
    render(<Example columnVisibility={{ name: false, team: false, score: false, city: false }} />);
    expect(headers()).toEqual(["Name"]);
  });
});

describe("column menu", () => {
  it("hides the column of the menu and moves focus to its neighbor", () => {
    render(<Example />);
    fireEvent.click(menuButton("Team"));
    fireEvent.click(screen.getByRole("button", { name: "Hide column" }));
    expect(headers()).toEqual(["Name", "Score", "City"]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(menuButton("Score"));
  });

  it("shows a hidden column again from the menu of another one", () => {
    render(<Example defaultColumnVisibility={{ team: false, score: false }} />);
    openColumns("Name");
    expect(checkbox("Team").checked).toBe(false);
    fireEvent.click(checkbox("Team"));
    expect(headers()).toEqual(["Name", "Team", "City"]);
    // The menu stays open for the next column.
    expect(screen.getByRole("dialog")).not.toBeNull();
  });

  it("does not hide the last column", () => {
    const onColumnVisibilityChange = vi.fn();
    render(
      <Example
        defaultColumnVisibility={{ team: false, score: false, city: false }}
        onColumnVisibilityChange={onColumnVisibilityChange}
      />,
    );
    fireEvent.click(menuButton("Name"));
    const hide = screen.getByRole("button", { name: "Hide column" });
    expect(hide.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(hide);
    showAllColumns();
    fireEvent.click(checkbox("Name"));
    expect(onColumnVisibilityChange).not.toHaveBeenCalled();
    expect(headers()).toEqual(["Name"]);
  });

  it("keeps a column with hideable false", () => {
    const fixed = columns.map((column) =>
      column.id === "name" ? { ...column, hideable: false } : column,
    );
    render(<Example columns={fixed} />);
    openColumns("Team");
    fireEvent.click(checkbox("Name"));
    expect(headers()).toContain("Name");
    expect(checkbox("Name").getAttribute("aria-disabled")).toBe("true");
  });

  it("shows a hideable false column again when the state starts it hidden", () => {
    const fixed = columns.map((column) =>
      column.id === "team" ? { ...column, hideable: false } : column,
    );
    render(<Example columns={fixed} defaultColumnVisibility={{ team: false }} />);
    expect(headers()).toEqual(["Name", "Score", "City"]);
    toggle("Name", "Team");
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
  });

  it("hides the pinned and reordered columns correctly", () => {
    render(
      <Example
        defaultColumnOrder={["city", "score"]}
        defaultColumnPinning={{ left: ["score"], right: [] }}
      />,
    );
    expect(headers()).toEqual(["Score", "City", "Name", "Team"]);
    toggle("Score", "City");
    expect(headers()).toEqual(["Score", "Name", "Team"]);
    toggle("Name", "Score");
    expect(headers()).toEqual(["Name", "Team"]);
    expect(document.querySelectorAll("col")).toHaveLength(2);
    toggle("Name", "City");
    expect(headers()).toEqual(["City", "Name", "Team"]);
  });
});

describe("all columns view", () => {
  const button = (name: string | RegExp) => screen.getByRole("button", { name });

  it("swaps views, moving focus in and back, one Escape at a time", () => {
    render(<Example />);
    openColumns("Team");
    expect(document.activeElement).toBe(button("Back from all columns"));
    expect(screen.queryByRole("button", { name: "Hide column" })).toBeNull();

    fireEvent.click(button("Back from all columns"));
    expect(document.activeElement).toBe(button("All columns 4 of 4"));

    showAllColumns();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(document.activeElement).toBe(button("All columns 4 of 4"));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(menuButton("Team"));
  });

  it("finds a column by part of its name", () => {
    render(<Example />);
    openColumns("Name");
    const search = screen.getByRole("searchbox", { name: "Find a column" });
    fireEvent.change(search, { target: { value: " TE " } });
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(checkbox("Team").checked).toBe(true);
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("No column matches.");
  });

  it("shows every column in one change, also when the state is controlled", () => {
    const onColumnVisibilityChange = vi.fn();
    render(
      <Example
        columnVisibility={{ team: false, city: false }}
        onColumnVisibilityChange={onColumnVisibilityChange}
      />,
    );
    openColumns("Name");
    fireEvent.click(button("Show all"));
    expect(onColumnVisibilityChange).toHaveBeenCalledExactlyOnceWith({ team: true, city: true });
  });

  it("has nothing to show when every column is shown", () => {
    const onColumnVisibilityChange = vi.fn();
    render(<Example onColumnVisibilityChange={onColumnVisibilityChange} />);
    openColumns("Name");
    expect(button("Show all").getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(button("Show all"));
    expect(onColumnVisibilityChange).not.toHaveBeenCalled();
  });
});

describe("hidden columns and cells", () => {
  it("moves the keyboard across the shown columns only", () => {
    render(<Example defaultColumnVisibility={{ team: false }} />);
    select([0, 0]);
    key("ArrowRight");
    expect(document.activeElement).toBe(cellAt(0, 1));
    expect(document.activeElement?.textContent).toBe("12");
    key("ArrowLeft");
    key("ArrowLeft");
    expect(document.activeElement?.textContent).toBe("Beta");
  });

  it("copies the shown columns of a range", async () => {
    render(<Example defaultColumnVisibility={{ team: false }} />);
    select([0, 0], [1, 2]);
    fireEvent.keyDown(root(), { key: "c", ctrlKey: true });
    await waitFor(() => expect(clipboard).not.toBe(""));
    expect(clipboard).toBe("Beta\t12\tHue\nAlpha\t25\tVinh");
  });

  it("keeps a range valid when a column inside it hides", async () => {
    render(<Example />);
    select([0, 0], [1, 2]);
    toggle("Name", "Team");
    expect(headers()).toEqual(["Name", "Score", "City"]);
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(4);
    fireEvent.keyDown(root(), { key: "c", ctrlKey: true });
    await waitFor(() => expect(clipboard).not.toBe(""));
    expect(clipboard).toBe("Beta\t12\nAlpha\t25");
  });

  it("moves a corner of the range off a column that hides, and drops an empty range", () => {
    render(<Example />);
    select([0, 1], [1, 2]);
    toggle("Name", "Team");
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(2);
    select([0, 0]);
    toggle("Name", "Name");
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(0);
  });

  it("cuts the shown columns of a range and keeps the hidden ones", async () => {
    const onDataChange = vi.fn();
    render(<Example defaultColumnVisibility={{ team: false }} onDataChange={onDataChange} />);
    select([0, 0], [0, 2]);
    fireEvent.keyDown(root(), { key: "x", ctrlKey: true });
    await waitFor(() => expect(onDataChange).toHaveBeenCalled());
    expect(clipboard).toBe("Beta\t12\tHue");
    expect(onDataChange.mock.calls[0]?.[0][0]).toMatchObject({
      name: "",
      team: "Red",
      score: "",
      city: "",
    });
  });

  it("pastes over the shown columns, skipping hidden ones", async () => {
    const onDataChange = vi.fn();
    render(<Example defaultColumnVisibility={{ team: false }} onDataChange={onDataChange} />);
    select([0, 0]);
    // Paste arrives as the browser's paste event, not as a keydown.
    fireEvent.paste(root(), { clipboardData: { getData: () => "X\tY" } });
    await waitFor(() => expect(onDataChange).toHaveBeenCalled());
    expect(onDataChange.mock.calls[0]?.[0][0]).toMatchObject({
      name: "X",
      team: "Red",
      score: "Y",
    });
  });
});

const latest: { form: GridForm<Item> } = { form: undefined as never };

describe("going to a hidden cell", () => {
  function FormExample() {
    const form = useGridForm<Item>({ initialData: items, columns, getRowId: (row) => row.id });
    latest.form = form;
    const [visibility, setVisibility] = useState<Record<string, boolean>>({ team: false });
    return createElement(GridCore<Item>, {
      ...(form.gridProps as unknown as ComponentProps<typeof GridCore<Item>>),
      columnVisibility: visibility,
      onColumnVisibilityChange: setVisibility,
    });
  }

  it("shows the column again, then selects and focuses the cell", () => {
    render(<FormExample />);
    expect(headers()).toEqual(["Name", "Score", "City"]);
    let reached = false;
    act(() => {
      reached = latest.form.goToCell({ rowId: "r1", columnId: "team" });
    });
    expect(reached).toBe(true);
    expect(headers()).toEqual(["Name", "Team", "Score", "City"]);
    expect(document.activeElement?.textContent).toBe("Blue");
  });

  it("still reports cells that are not in the grid", () => {
    render(<FormExample />);
    expect(latest.form.goToCell({ rowId: "r1", columnId: "nope" })).toBe(false);
    expect(latest.form.goToCell({ rowId: "nope", columnId: "team" })).toBe(false);
  });
});
