// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { createElement } from "react";
import type { CellAddress } from "@gridly/core";
import { Grid } from "./Grid.js";
import type {
  GridCellSelectionState,
  GridColumnDef,
  GridColumnFiltersState,
  GridSortingState,
} from "./types.js";

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get() {
      return 400;
    },
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get() {
      return 800;
    },
    configurable: true,
  });
});

type User = { id: string; name: string; age: number };

const users: User[] = [
  { id: "u1", name: "Alpha", age: 30 },
  { id: "u2", name: "Beta", age: 41 },
  { id: "u3", name: "Gamma", age: 25 },
];

const columns: GridColumnDef<User>[] = [
  { id: "name", accessorKey: "name", header: "Name", filterable: true, editable: true },
  { id: "age", accessorKey: "age", header: "Age" },
];

const rowProps = {
  data: users,
  columns,
  getRowId: (row: User) => row.id,
};

function rowNames(): string[] {
  return Array.from(document.querySelectorAll("tr.gridly-row td:first-child")).map(
    (td) => td.textContent ?? "",
  );
}

function tdOf(text: string): HTMLElement {
  return screen.getByText(text).closest("td") as HTMLElement;
}

function sortButton(name: string): HTMLElement {
  return screen.getByRole("button", { name }) as HTMLElement;
}

function filterInput(): HTMLInputElement {
  return screen.getByLabelText(/Filter Name/) as HTMLInputElement;
}

function gridRoot(): HTMLElement {
  return document.querySelector(".gridly-grid") as HTMLElement;
}

const alphaCell: CellAddress = { rowId: "u1", columnId: "name" };
const betaCell: CellAddress = { rowId: "u2", columnId: "name" };

const alphaRange = {
  anchorRowId: "u1",
  anchorColumnId: "name",
  focusRowId: "u1",
  focusColumnId: "name",
};

const betaRange = {
  anchorRowId: "u2",
  anchorColumnId: "name",
  focusRowId: "u2",
  focusColumnId: "name",
};

describe("controlled and uncontrolled sorting", () => {
  afterEach(() => cleanup());

  it("uses uncontrolled internal state and reports proposed sorting changes", () => {
    const changes: GridSortingState[] = [];
    render(
      createElement(Grid<User>, {
        ...rowProps,
        onSortingChange: (next) => changes.push(next),
      }),
    );

    fireEvent.click(sortButton("Name"));
    fireEvent.click(sortButton("Name"));

    expect(rowNames()).toEqual(["Gamma", "Beta", "Alpha"]);
    expect(changes.at(-1)).toEqual([{ id: "name", desc: true }]);
  });

  it("seeds uncontrolled sorting from defaultSorting", () => {
    render(
      createElement(Grid<User>, {
        ...rowProps,
        defaultSorting: [{ id: "name", desc: true }],
      }),
    );
    expect(rowNames()).toEqual(["Gamma", "Beta", "Alpha"]);
  });

  it("keeps controlled sorting consumer-authoritative when the consumer rejects updates", () => {
    const changes: GridSortingState[] = [];
    const onSortingChange = (next: GridSortingState) => changes.push(next);
    const { rerender } = render(
      createElement(Grid<User>, {
        ...rowProps,
        sorting: [{ id: "name", desc: true }],
        defaultSorting: [],
        onSortingChange,
      }),
    );
    expect(rowNames()).toEqual(["Gamma", "Beta", "Alpha"]);

    fireEvent.click(sortButton("Name"));
    expect(changes).toHaveLength(1);
    expect(rowNames()).toEqual(["Gamma", "Beta", "Alpha"]);

    // Consumer accepts the proposal by providing the next controlled value.
    rerender(
      createElement(Grid<User>, {
        ...rowProps,
        sorting: changes[0] ?? [],
        onSortingChange,
      }),
    );
    expect(rowNames()).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("ignores defaultSorting while sorting is controlled", () => {
    render(
      createElement(Grid<User>, {
        ...rowProps,
        sorting: [],
        defaultSorting: [{ id: "name", desc: true }],
      }),
    );
    expect(rowNames()).toEqual(["Alpha", "Beta", "Gamma"]);
  });
});

describe("controlled and uncontrolled column filtering", () => {
  afterEach(() => cleanup());

  it("seeds uncontrolled filters from defaultColumnFilters and reports changes", () => {
    const changes: GridColumnFiltersState[] = [];
    render(
      createElement(Grid<User>, {
        ...rowProps,
        defaultColumnFilters: [{ id: "name", value: "Ga" }],
        onColumnFiltersChange: (next) => changes.push(next),
      }),
    );
    expect(filterInput().value).toBe("Ga");
    expect(rowNames()).toEqual(["Gamma"]);

    fireEvent.change(filterInput(), { target: { value: "Be" } });
    expect(rowNames()).toEqual(["Beta"]);
    expect(changes.at(-1)).toEqual([{ id: "name", value: "Be" }]);
  });

  it("keeps controlled filters consumer-authoritative when the consumer rejects updates", () => {
    const changes: GridColumnFiltersState[] = [];
    const onColumnFiltersChange = (next: GridColumnFiltersState) => changes.push(next);
    const { rerender } = render(
      createElement(Grid<User>, {
        ...rowProps,
        columnFilters: [],
        defaultColumnFilters: [{ id: "name", value: "Ga" }],
        onColumnFiltersChange,
      }),
    );
    expect(rowNames()).toEqual(["Alpha", "Beta", "Gamma"]);

    fireEvent.change(filterInput(), { target: { value: "Be" } });
    expect(changes).toEqual([[{ id: "name", value: "Be" }]]);

    rerender(
      createElement(Grid<User>, {
        ...rowProps,
        columnFilters: [],
        onColumnFiltersChange,
      }),
    );
    expect(filterInput().value).toBe("");
    expect(rowNames()).toEqual(["Alpha", "Beta", "Gamma"]);

    rerender(
      createElement(Grid<User>, {
        ...rowProps,
        columnFilters: changes[0] ?? [],
        onColumnFiltersChange,
      }),
    );
    expect(filterInput().value).toBe("Be");
    expect(rowNames()).toEqual(["Beta"]);
  });
});

describe("controlled and uncontrolled cell selection", () => {
  afterEach(() => cleanup());

  it("uses uncontrolled selection seeded from defaultCellSelection and reports changes", () => {
    const changes: GridCellSelectionState[] = [];
    render(
      createElement(Grid<User>, {
        ...rowProps,
        defaultCellSelection: [betaRange],
        onCellSelectionChange: (next) => changes.push(next),
      }),
    );
    expect(tdOf("Beta").className).toContain("gridly-cell-selected");
    expect(tdOf("Alpha").className).not.toContain("gridly-cell-selected");

    fireEvent.mouseDown(tdOf("Alpha"));
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");
    expect(tdOf("Beta").className).not.toContain("gridly-cell-selected");
    expect(changes.at(-1)).toEqual([alphaRange]);
  });

  it("keeps controlled selection consumer-authoritative when the consumer rejects updates", () => {
    const changes: GridCellSelectionState[] = [];
    const onCellSelectionChange = (next: GridCellSelectionState) => changes.push(next);
    const { rerender } = render(
      createElement(Grid<User>, {
        ...rowProps,
        cellSelection: [],
        defaultCellSelection: [alphaRange],
        onCellSelectionChange,
      }),
    );
    expect(tdOf("Alpha").className).not.toContain("gridly-cell-selected");

    fireEvent.mouseDown(tdOf("Alpha"));
    expect(changes).toEqual([[alphaRange]]);
    expect(tdOf("Alpha").className).not.toContain("gridly-cell-selected");

    rerender(
      createElement(Grid<User>, {
        ...rowProps,
        cellSelection: changes[0] ?? [],
        onCellSelectionChange,
      }),
    );
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");

    fireEvent.mouseDown(tdOf("Beta"));
    expect(changes.at(-1)).toEqual([betaRange]);
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");
    expect(tdOf("Beta").className).not.toContain("gridly-cell-selected");
  });
});

describe("controlled and uncontrolled active cell", () => {
  afterEach(() => cleanup());

  it("uses uncontrolled focus seeded from defaultActiveCell and reports moves", () => {
    const changes: Array<CellAddress | null> = [];
    render(
      createElement(Grid<User>, {
        ...rowProps,
        defaultActiveCell: betaCell,
        onActiveCellChange: (next) => changes.push(next),
      }),
    );
    expect(tdOf("Beta").className).toContain("gridly-cell-active");
    expect(tdOf("Alpha").className).not.toContain("gridly-cell-active");

    fireEvent.click(tdOf("Alpha"));
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    expect(changes.at(-1)).toEqual(alphaCell);

    fireEvent.keyDown(gridRoot(), { key: "ArrowRight" });
    expect(tdOf("30").className).toContain("gridly-cell-active");
    expect(changes.at(-1)).toEqual({ rowId: "u1", columnId: "age" });
  });

  it("reports uncontrolled focus reset when the active row is filtered out", async () => {
    const changes: Array<CellAddress | null> = [];
    render(
      createElement(Grid<User>, {
        ...rowProps,
        onActiveCellChange: (next) => changes.push(next),
      }),
    );
    fireEvent.click(tdOf("Alpha"));
    expect(changes.at(-1)).toEqual(alphaCell);

    fireEvent.change(filterInput(), { target: { value: "Be" } });
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
    expect(changes.at(-1)).toBeNull();
  });

  it("keeps controlled focus consumer-authoritative when the consumer rejects updates", () => {
    const changes: Array<CellAddress | null> = [];
    const onActiveCellChange = (next: CellAddress | null) => changes.push(next);
    const { rerender } = render(
      createElement(Grid<User>, {
        ...rowProps,
        activeCell: null,
        defaultActiveCell: betaCell,
        onActiveCellChange,
      }),
    );
    expect(document.querySelector(".gridly-cell-active")).toBeNull();

    fireEvent.click(tdOf("Alpha"));
    expect(changes).toEqual([alphaCell]);
    expect(document.querySelector(".gridly-cell-active")).toBeNull();

    rerender(
      createElement(Grid<User>, {
        ...rowProps,
        activeCell: alphaCell,
        onActiveCellChange,
      }),
    );
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");

    fireEvent.click(tdOf("Beta"));
    expect(changes.at(-1)).toEqual(betaCell);
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    expect(tdOf("Beta").className).not.toContain("gridly-cell-active");
  });

  it("renders no active cell for a controlled value that is not visible without proposing changes", () => {
    const changes: Array<CellAddress | null> = [];
    const { rerender } = render(
      createElement(Grid<User>, {
        ...rowProps,
        activeCell: alphaCell,
        onActiveCellChange: (next) => changes.push(next),
      }),
    );
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");

    rerender(
      createElement(Grid<User>, {
        ...rowProps,
        data: users.filter((row) => row.id !== "u1"),
        activeCell: alphaCell,
        onActiveCellChange: (next) => changes.push(next),
      }),
    );
    expect(document.querySelector(".gridly-cell-active")).toBeNull();
    expect(changes).toEqual([]);
  });
});

describe("controlled source data", () => {
  afterEach(() => cleanup());

  it("keeps data consumer-authoritative when onDataChange does not update the data prop", async () => {
    const changes: User[][] = [];
    render(
      createElement(Grid<User>, {
        ...rowProps,
        onDataChange: (next) => changes.push(next),
      }),
    );
    fireEvent.doubleClick(tdOf("Alpha"));
    const input = screen.getByLabelText("Cell editor") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Renamed" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(screen.queryByLabelText("Cell editor")).toBeNull());
    expect(changes).toHaveLength(1);
    expect(changes[0]?.[0]?.name).toBe("Renamed");
    expect(tdOf("Alpha")).not.toBeNull();
  });
});
