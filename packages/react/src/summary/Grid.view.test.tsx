// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { stubGridLayout } from "../testing/gridLayout.js";
import { chooseInMenu, filterInput } from "../testing/columnMenu.js";
import { EditGrid } from "../testing/editGrid.js";
import { GridCore } from "../components/GridCore.js";
import type { GridColumnDef } from "../components/types.js";

beforeAll(stubGridLayout);
afterEach(cleanup);

type Row = { id: string; name: string; a: number; b: number };
const rows: Row[] = Array.from({ length: 4 }, (_, i) => ({
  id: `r${i}`,
  name: `n${i}`,
  a: i + 1,
  b: (i + 1) / 10,
}));
const getRowId = (row: Row) => row.id;

describe("totals row", () => {
  const columns: GridColumnDef<Row>[] = [
    { id: "name", header: "Name", filterable: true },
    { id: "a", header: "A", editable: true, summary: "sum" },
    { id: "b", header: "B", summary: (shown) => shown.map((row) => row.name).join("+") },
  ];
  const totals = () => within(document.querySelector("tfoot")!).getByRole("row");
  const texts = () =>
    within(totals())
      .getAllByRole("gridcell")
      .map((cell) => cell.textContent);

  it("is absent without a summary, and is the last row with one", () => {
    const { rerender } = render(<GridCore<Row> data={rows} columns={[{ id: "a" }]} />);
    expect(document.querySelector("tfoot")).toBeNull();
    rerender(<GridCore<Row> data={rows} columns={columns} />);
    expect(texts()).toEqual(["", "Sum 10", "n0+n1+n2+n3"]);
    expect(totals().getAttribute("aria-label")).toBe("Totals");
    expect(totals().getAttribute("aria-rowindex")).toBe("6");
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("6");
  });

  it("follows filters and edits, and ignores text in a number column", () => {
    render(<EditGrid<Row> data={rows} columns={columns} getRowId={getRowId} />);
    // The form keeps text that is no number and reports it as an error.
    const paste = (text: string) => {
      const cell = document.querySelector("tr[data-index='0']")?.children[1] as HTMLElement;
      fireEvent.mouseDown(cell);
      fireEvent.mouseUp(cell);
      fireEvent.paste(cell, { clipboardData: { getData: () => text } });
    };
    paste("100");
    expect(texts()[1]).toBe("Sum 109");
    paste("abc");
    expect(texts()[1]).toBe("Sum 9");
    fireEvent.change(filterInput(), { target: { value: "n3" } });
    expect(texts()).toEqual(["", "Sum 4", "n3"]);
  });

  it("does not add up again when only the active cell moves", () => {
    const summary = vi.fn(() => "x");
    render(<GridCore<Row> data={rows} columns={[{ id: "a", summary }]} />);
    const before = summary.mock.calls.length;
    fireEvent.mouseDown(document.querySelector("td.gridly-cell")!);
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(summary).toHaveBeenCalledTimes(before);
  });

  it("keeps the columns in line when they are virtualized and pinned", () => {
    const wide = Array.from({ length: 40 }, (_, i) => ({
      id: `c${i}`,
      width: 100,
      summary: "count" as const,
    }));
    render(
      <GridCore<Row>
        data={rows}
        columns={wide}
        defaultColumnPinning={{ left: ["c1"], right: ["c2"] }}
      />,
    );
    const shape = (row: Element | null | undefined) =>
      Array.from(row?.children ?? []).map((cell) => [
        cell.getAttribute("data-column-index"),
        (cell as HTMLElement).style.left,
        (cell as HTMLElement).style.right,
      ]);
    expect(shape(totals())).toEqual(shape(document.querySelector("tr[data-index='0']")));
  });
});

describe("header groups", () => {
  const columns: GridColumnDef<Row>[] = [
    { id: "id", header: "ID" },
    { id: "name", header: "Name", group: "Who" },
    { id: "a", header: "A", group: "Numbers" },
    { id: "b", header: "B", group: "Numbers" },
  ];
  /** Text and width of every cell above the headers. */
  const groups = () =>
    Array.from(document.querySelectorAll<HTMLTableCellElement>(".gridly-header-group-row > *")).map(
      (cell) => [cell.textContent, cell.colSpan],
    );

  it("adds no row without groups", () => {
    render(<GridCore<Row> data={rows} columns={[{ id: "a" }]} />);
    expect(document.querySelectorAll("thead tr")).toHaveLength(1);
  });

  it("spans adjacent columns and counts in the row numbers", () => {
    render(<GridCore<Row> data={rows} columns={columns} />);
    expect(groups()).toEqual([
      ["", 1],
      ["Who", 1],
      ["Numbers", 2],
    ]);
    expect(screen.getByRole("columnheader", { name: "Numbers" }).getAttribute("scope")).toBe(
      "colgroup",
    );
    const indexes = screen.getAllByRole("row").map((row) => row.getAttribute("aria-rowindex"));
    expect(indexes).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("6");
  });

  it("splits when columns move, pin or hide", () => {
    render(<GridCore<Row> data={rows} columns={columns} />);
    chooseInMenu("A", "Move left");
    expect(groups().map(([text]) => text)).toEqual(["", "Numbers", "Who", "Numbers"]);
    cleanup();
    render(<GridCore<Row> data={rows} columns={columns} />);
    chooseInMenu("B", "Pin left");
    expect(groups().map(([text]) => text)).toEqual(["Numbers", "", "Who", "Numbers"]);
    cleanup();
    render(<GridCore<Row> data={rows} columns={columns} />);
    chooseInMenu("B", "Hide column");
    expect(groups()).toEqual([
      ["", 1],
      ["Who", 1],
      ["Numbers", 1],
    ]);
    cleanup();
    render(
      <GridCore<Row>
        data={rows}
        columns={columns}
        defaultColumnPinning={{ left: [], right: ["a", "b"] }}
      />,
    );
    const cell = document.querySelector<HTMLElement>(".gridly-header-group-row > :last-child")!;
    expect([cell.textContent, cell.style.right]).toEqual(["Numbers", "0px"]);
  });

  it("covers exactly the mounted columns when they are virtualized", () => {
    const wide = Array.from({ length: 40 }, (_, i) => ({
      id: `c${i}`,
      width: 100,
      group: `G${Math.floor(i / 4)}`,
    }));
    render(<GridCore<Row> data={rows} columns={wide} selectableRows />);
    const total = groups().reduce((sum, [, span]) => sum + Number(span), 0);
    expect(total).toBe(document.querySelectorAll("colgroup col").length);
    expect(groups().slice(1, 3)).toEqual([
      ["G0", 4],
      ["G1", 4],
    ]);
    // The checkbox covers both header rows.
    expect(document.querySelectorAll(".gridly-select-header")).toHaveLength(1);
    expect(document.querySelector<HTMLTableCellElement>(".gridly-select-header")?.rowSpan).toBe(2);
  });
});

describe("loading and empty states", () => {
  const columns: GridColumnDef<Row>[] = [{ id: "name", header: "Name", filterable: true }];
  const grid = () => screen.getByRole("grid");
  const skeletons = () => document.querySelectorAll(".gridly-skeleton-row").length;

  it("changes nothing without the props", () => {
    render(<GridCore<Row> data={[]} columns={columns} />);
    expect(grid().hasAttribute("aria-busy")).toBe(false);
    expect(document.querySelector("tbody")?.children).toHaveLength(0);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows placeholder rows only while there is no data", () => {
    const props = { columns, emptyState: "Nothing here", getRowId };
    const { rerender } = render(<GridCore<Row> {...props} data={[]} loading />);
    expect(skeletons()).toBeGreaterThan(3);
    expect(grid().getAttribute("aria-busy")).toBe("true");
    expect(grid().getAttribute("aria-rowcount")).toBe("-1");
    expect(screen.getByRole("status").textContent).toBe("Loading…");
    expect(screen.queryByText("Nothing here")).toBeNull();
    rerender(<GridCore<Row> {...props} data={rows} loading />);
    expect(skeletons()).toBe(0);
    expect(screen.getByText("n0")).toBeTruthy();
    expect(grid().getAttribute("aria-busy")).toBe("true");
    rerender(<GridCore<Row> {...props} data={rows} loading={false} />);
    expect(grid().hasAttribute("aria-busy")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("shows the empty state for no data, and still the filter text for no matches", () => {
    const add = vi.fn();
    const emptyState = <button onClick={add}>Add a row</button>;
    const { rerender } = render(
      <GridCore<Row> data={[]} columns={columns} emptyState={emptyState} />,
    );
    const button = screen.getByRole("button", { name: "Add a row" });
    act(() => button.focus());
    // The grid leaves Enter to the button.
    expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(true);
    fireEvent.click(button);
    expect(add).toHaveBeenCalledTimes(1);
    expect(grid().getAttribute("aria-rowcount")).toBe("2");
    rerender(<GridCore<Row> data={rows} columns={columns} emptyState={emptyState} />);
    fireEvent.change(filterInput(), { target: { value: "zzz" } });
    expect(screen.getByText("No matching rows")).toBeTruthy();
    expect(screen.queryByText("Add a row")).toBeNull();
  });
});

describe("fit to content", () => {
  /** Lays out the hidden copy of a column: 7 pixels for each character of the widest cell. */
  function stubText(): () => string[] {
    let seen: string[] = [];
    const original = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (!(this instanceof HTMLTableElement) || this.style.visibility !== "hidden") {
        return original.call(this);
      }
      seen = Array.from(this.rows).map((row) => row.textContent ?? "");
      return new DOMRect(0, 0, Math.max(...seen.map((text) => text.length)) * 7, 100);
    });
    return () => seen;
  }
  afterEach(() => vi.restoreAllMocks());
  const many = Array.from({ length: 10_000 }, (_, i) => ({
    id: `r${i}`,
    name: i === 9000 ? "x".repeat(40) : `n${i}`,
    a: i,
    b: i,
  }));
  const handle = (id: string) =>
    document.querySelector(`th[data-column-id="${id}"] .gridly-resize-handle`)!;
  const width = () => document.querySelector("col")?.style.width;

  it("fits a column with its own width on double-click, and goes back on the next", () => {
    const seen = stubText();
    render(
      <GridCore<Row>
        data={many}
        columns={[{ id: "name", header: "Name", width: 90 }, { id: "a" }]}
      />,
    );
    fireEvent.doubleClick(handle("name"));
    // Row 9000 is not mounted.
    expect(width()).toBe("281px");
    expect(seen().length).toBeLessThan(120);
    expect(document.querySelectorAll("table")).toHaveLength(1);
    fireEvent.doubleClick(handle("name"));
    expect(width()).toBe("90px");
  });

  it("fits from the menu within the limits, also with a renderer and options", () => {
    stubText();
    const columns: GridColumnDef<Row>[] = [
      { id: "name", header: "Name", maxWidth: 200 },
      {
        id: "a",
        header: "A",
        cell: ({ value }) => (value === 9000 ? <b>{"y".repeat(20)}</b> : "1"),
      },
      { id: "b", header: "B", minWidth: 80, resizable: true },
    ];
    const onColumnSizingChange = vi.fn();
    render(
      <GridCore<Row>
        data={many}
        columns={columns}
        onColumnSizingChange={onColumnSizingChange}
        defaultColumnSizing={{ name: 70 }}
      />,
    );
    chooseInMenu("Name", "Fit to content");
    expect(onColumnSizingChange).toHaveBeenLastCalledWith({ name: 200 });
    chooseInMenu("A", "Fit to content");
    expect(onColumnSizingChange).toHaveBeenLastCalledWith({ name: 200, a: 141 });
    chooseInMenu("B", "Fit to content");
    expect(onColumnSizingChange).toHaveBeenLastCalledWith({ name: 200, a: 141, b: 80 });
  });
});
