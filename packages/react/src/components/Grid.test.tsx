import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { GridCore as Grid } from "./GridCore.js";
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

  it("puts no text between the parts of the table, which would break hydration", () => {
    const markup = renderToString(createElement(Grid<User>, { data: users, columns }));
    expect(markup).not.toMatch(/<\/(colgroup|thead|tbody|tfoot|tr|th|td)>[^<]/);
  });

  it("renders without a getRowId using the documented default ids", () => {
    const markup = renderToString(createElement(Grid<User>, { data: users, columns }));
    expect(markup).toContain("Alpha");
  });

  it("applies the className root hook alongside the semantic root class", () => {
    const markup = renderToString(
      createElement(Grid<User>, { data: users, columns, className: "demo-grid" }),
    );
    expect(markup).toContain('class="gridly-grid demo-grid"');
  });

  it("renders semantic styling classes across header, rows and cells", () => {
    const filterableColumns: GridColumnDef[] = [
      { id: "name", accessorKey: "name", header: "Name", filterable: true },
      { id: "age", accessorKey: "age", header: "Age" },
    ];
    const markup = renderToString(
      createElement(Grid<User>, {
        data: users,
        columns: filterableColumns,
        getRowId: (row) => row.id,
      }),
    );
    expect(markup).toContain('class="gridly-grid"');
    expect(markup).toContain('class="gridly-table"');
    expect(markup).toContain('class="gridly-header"');
    expect(markup).toContain('class="gridly-header-row"');
    expect(markup).toContain('class="gridly-header-cell"');
    expect(markup).toContain('class="gridly-header-sort"');
    expect(markup).toContain('class="gridly-column-menu-button"');
    expect(markup).toContain('class="gridly-row"');
    expect(markup).toContain('class="gridly-cell"');
    expect(markup).toContain('class="gridly-spacer"');
  });
});

describe("row virtualization", () => {
  const manyUsers: User[] = Array.from({ length: 10000 }, (_, i) => ({
    id: `u${i}`,
    name: `Name${i}`,
    age: i,
  }));

  it("renders visible rows plus overscan, not all 10000 rows", () => {
    const markup = renderToString(
      createElement(Grid<User>, { data: manyUsers, columns, getRowId: (row) => row.id }),
    );
    const rowTags = (markup.match(/<tr/g) ?? []).length;
    expect(rowTags).toBeGreaterThan(0);
    expect(rowTags).toBeLessThan(200);
    expect(markup).toContain("Name0");
    expect(markup).not.toContain("Name9999");
  });

  it("overscan is configurable with a sensible default", () => {
    const count = (markup: string) => (markup.match(/<tr/g) ?? []).length;
    const none = renderToString(
      createElement(Grid<User>, {
        data: manyUsers,
        columns,
        getRowId: (row) => row.id,
        overscan: 0,
      }),
    );
    const wide = renderToString(
      createElement(Grid<User>, {
        data: manyUsers,
        columns,
        getRowId: (row) => row.id,
        overscan: 50,
      }),
    );
    expect(count(wide)).toBeGreaterThan(count(none));
    const def = renderToString(
      createElement(Grid<User>, { data: manyUsers, columns, getRowId: (row) => row.id }),
    );
    expect(count(def)).toBeGreaterThan(count(none));
    expect(count(def)).toBeLessThan(count(wide));
  });

  it("virtual range follows the displayed row model when rows reorder", () => {
    const reversed = [...manyUsers].reverse();
    const markup = renderToString(
      createElement(Grid<User>, { data: reversed, columns, getRowId: (row) => row.id }),
    );
    expect(markup).toContain("Name9999");
    expect(markup).not.toContain("Name0");
  });

  it("virtualizes a filtered-down dataset by reconnecting the range", () => {
    const subset = manyUsers.slice(0, 3);
    const markup = renderToString(
      createElement(Grid<User>, { data: subset, columns, getRowId: (row) => row.id }),
    );
    expect(markup).toContain("Name0");
    expect(markup).toContain("Name2");
    expect(markup).not.toContain("Name3");
  });
});
