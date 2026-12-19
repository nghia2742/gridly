import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { Grid } from "./Grid.js";
import type { GridColumnDef } from "./types.js";

type User = { id: string; name: string; age: number };

const users: User[] = [
  { id: "u1", name: "Alpha", age: 30 },
  { id: "u2", name: "Beta", age: 41 },
];

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "age", accessorKey: "age", header: "Age" },
];

describe("Grid SSR smoke", () => {
  it("renders headers and rows server-side", () => {
    const markup = renderToString(
      createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }),
    );
    expect(markup).toContain("<th");
    expect(markup).toContain("Name");
    expect(markup).toContain("Age");
    expect(markup).toContain("Alpha");
    expect(markup).toContain("Beta");
    expect(markup).toContain("30");
    expect(markup).toContain("41");
  });

  it("renders without a getRowId using the documented default ids", () => {
    const markup = renderToString(createElement(Grid<User>, { data: users, columns }));
    expect(markup).toContain("Alpha");
  });

  it("applies the className root hook", () => {
    const markup = renderToString(
      createElement(Grid<User>, { data: users, columns, className: "demo-grid" }),
    );
    expect(markup).toContain('class="demo-grid"');
  });
});
