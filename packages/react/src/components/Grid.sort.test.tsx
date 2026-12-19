// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { Grid } from "./Grid.js";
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
  { id: "u3", name: "Gamma", age: 25 },
];

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name", filterable: true },
  { id: "age", accessorKey: "age", header: "Age" },
];

function sortButton(name: string): HTMLElement {
  return screen.getByRole("button", { name }) as HTMLElement;
}

describe("sorting and filtering", () => {
  afterEach(() => cleanup());

  it("sorts rows by clicking the header control", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(sortButton("Name"));
    fireEvent.click(sortButton("Name"));
    const desc = screen.getAllByText(/Alpha|Beta|Gamma/).map((el) => el.textContent);
    expect(desc[0]).toBe("Gamma");
    cleanup();
  });

  it("filters rows through the header filter input", async () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    const filter = screen.getByLabelText(/Filter Name/) as HTMLInputElement;
    fireEvent.change(filter, { target: { value: "Be" } });
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
    expect(screen.getByText("Beta")).not.toBeNull();
    cleanup();
  });

  it("clears focus when the active row is filtered out", async () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    expect(screen.getByText("Alpha").closest("td")?.className).toContain("gridly-cell-active");
    const filter = screen.getByLabelText(/Filter Name/) as HTMLInputElement;
    fireEvent.change(filter, { target: { value: "Be" } });
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
    expect(screen.getByText("Beta").closest("td")?.className).not.toContain("gridly-cell-active");
    cleanup();
  });

  it("keeps selection corners pinned across a sort", async () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.mouseDown(screen.getByText("Alpha").closest("td") as HTMLElement);
    expect(screen.getByText("Alpha").closest("td")?.className).toContain("gridly-cell-selected");
    fireEvent.click(sortButton("Name"));
    fireEvent.click(sortButton("Name"));
    expect(screen.getByText("Alpha").closest("td")?.className).toContain("gridly-cell-selected");
    cleanup();
  });

  it("sorts the 10,000-row sample without rendering all rows", () => {
    const many: User[] = Array.from({ length: 10000 }, (_, i) => ({
      id: `u${i}`,
      name: `User ${i}`,
      age: i,
    }));
    render(createElement(Grid<User>, { data: many, columns, getRowId: (row) => row.id }));
    fireEvent.click(sortButton("Name"));
    fireEvent.click(sortButton("Name"));
    expect(screen.getByText("User 9999")).not.toBeNull();
    expect(screen.queryByText("User 0")).toBeNull();
    const rowTags = document.querySelectorAll("tbody tr").length;
    expect(rowTags).toBeLessThan(200);
    cleanup();
  });
});
