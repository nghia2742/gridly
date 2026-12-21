// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { createElement } from "react";
import { GridCore as Grid } from "./GridCore.js";
import type { GridColumnDef } from "./types.js";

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
];

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "age", accessorKey: "age", header: "Age" },
];

function tdOf(text: string): HTMLElement {
  return screen.getByText(text).closest("td") as HTMLElement;
}

describe("cell selection integration", () => {
  it("selects and activates a cell as soon as it is pressed", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.mouseDown(tdOf("Alpha"));
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    expect(tdOf("Beta").className).not.toContain("gridly-cell-selected");
    cleanup();
  });

  it("extends the range when dragging across cells", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.mouseDown(tdOf("Alpha"));
    fireEvent.mouseEnter(tdOf("Beta"));
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");
    expect(tdOf("Beta").className).toContain("gridly-cell-selected");
    cleanup();
  });

  it("extends the range with Shift+Arrow keyboard", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    const grid = screen.getByText("Alpha").closest("div") as HTMLElement;
    fireEvent.mouseDown(tdOf("Alpha"));
    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");
    expect(tdOf("Beta").className).toContain("gridly-cell-selected");
    cleanup();
  });

  it("keeps selection and focus owners distinct after interactions", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.mouseDown(tdOf("Alpha"));
    fireEvent.click(tdOf("Alpha"));
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    fireEvent.click(tdOf("Beta"));
    expect(tdOf("Beta").className).toContain("gridly-cell-active");
    expect(tdOf("Beta").className).not.toContain("gridly-cell-selected");
    cleanup();
  });
});
