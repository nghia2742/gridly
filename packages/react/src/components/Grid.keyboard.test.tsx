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

function gridRoot(): HTMLElement {
  return screen.getByText("Alpha").closest("div") as HTMLElement;
}

function key(target: HTMLElement, keyName: string, extra: Record<string, unknown> = {}) {
  fireEvent.keyDown(target, { key: keyName, ...extra });
}

describe("keyboard navigation", () => {
  it("arrows move active-cell focus by visible positions", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(tdOf("Alpha"));
    key(gridRoot(), "ArrowDown");
    expect(tdOf("Beta").className).toContain("gridly-cell-active");
    expect(tdOf("Alpha").className).not.toContain("gridly-cell-active");
    key(gridRoot(), "ArrowUp");
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    cleanup();
  });

  it("arrows clamp at first and last row without wrapping", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(tdOf("Alpha"));
    key(gridRoot(), "ArrowUp");
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    fireEvent.click(tdOf("Beta"));
    key(gridRoot(), "ArrowDown");
    expect(tdOf("Beta").className).toContain("gridly-cell-active");
    cleanup();
  });

  it("arrows with no active cell focus the first cell", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    key(gridRoot(), "ArrowDown");
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    cleanup();
  });

  it("Enter moves focus down one row", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(tdOf("Alpha"));
    key(gridRoot(), "Enter");
    expect(tdOf("Beta").className).toContain("gridly-cell-active");
    cleanup();
  });

  it("ignores arrows during IME composition", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(tdOf("Alpha"));
    gridRoot().dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "ArrowDown", isComposing: true, bubbles: true }),
    );
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    expect(tdOf("Beta").className).not.toContain("gridly-cell-active");
    cleanup();
  });

  it("Escape clears focus and selection", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(tdOf("Alpha"));
    fireEvent.mouseDown(tdOf("Alpha"));
    expect(tdOf("Alpha").className).toContain("gridly-cell-active");
    expect(tdOf("Alpha").className).toContain("gridly-cell-selected");
    key(gridRoot(), "Escape");
    expect(tdOf("Alpha").className).not.toContain("gridly-cell-active");
    expect(tdOf("Alpha").className).not.toContain("gridly-cell-selected");
    cleanup();
  });
});
