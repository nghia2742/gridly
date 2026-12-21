// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { createElement } from "react";
import { GridCore as Grid } from "./GridCore.js";
import type { GridColumnDef } from "./types.js";

// jsdom has no layout: the scroll container must report its CSS size so the
// virtualizer measures a non-zero outer size like a real browser would.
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

describe("active-cell focus integration", () => {
  it("marks the clicked cell active with accessible indicators", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    const active = screen.getByText("Alpha").closest("td");
    expect(active?.className).toContain("gridly-cell-active");
    expect(active?.getAttribute("tabindex")).toBe("0");
    expect(active?.getAttribute("aria-current")).toBe("true");
    cleanup();
  });

  it("moves the indicator when another cell is clicked", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(screen.getByText("Beta").closest("td") as HTMLElement);
    const beta = screen.getByText("Beta").closest("td");
    expect(beta?.className).toContain("gridly-cell-active");
    const alpha = screen.getByText("Alpha").closest("td");
    expect(alpha?.className).not.toContain("gridly-cell-active");
    cleanup();
  });

  it("loses focus when the active row is removed from data", () => {
    const { rerender } = render(
      createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }),
    );
    fireEvent.click(screen.getByText("Beta").closest("td") as HTMLElement);
    expect(screen.getByText("Beta").closest("td")?.className).toContain("gridly-cell-active");
    const kept = users.filter((row) => row.id !== "u2");
    rerender(createElement(Grid<User>, { data: kept, columns, getRowId: (row) => row.id }));
    expect(screen.queryByText("Beta")).toBeNull();
    const alpha = screen.getByText("Alpha").closest("td");
    expect(alpha?.className).not.toContain("gridly-cell-active");
    cleanup();
  });

  it("keeps focus pinned to identity when rows reorder", () => {
    const { rerender } = render(
      createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }),
    );
    fireEvent.click(screen.getByText("Beta").closest("td") as HTMLElement);
    const reordered = [users[1] as User, users[0] as User];
    rerender(createElement(Grid<User>, { data: reordered, columns, getRowId: (row) => row.id }));
    const beta = screen.getByText("Beta").closest("td");
    expect(beta?.className).toContain("gridly-cell-active");
    cleanup();
  });
});
