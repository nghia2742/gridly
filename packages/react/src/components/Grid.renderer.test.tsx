// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { renderToString } from "react-dom/server";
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

type User = { id: string; name: string; status: "active" | "pending" };

const users: User[] = [
  { id: "u1", name: "Alpha", status: "active" },
  { id: "u2", name: "Beta", status: "pending" },
];

const columns: GridColumnDef<User>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: ({ value, row, rowId, columnId, column, isActive, isSelected }) =>
      createElement(
        "span",
        {
          "data-testid": `status-${rowId}`,
          "data-active": String(isActive),
          "data-selected": String(isSelected),
          "data-column": column.id,
          "data-column-id": columnId,
        },
        `${row.name}:${String(value)}`,
      ),
  },
];

describe("custom cell renderers", () => {
  it("renders custom cell content with typed context and updates focus flags", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    try {
      const cell = screen.getByTestId("status-u1");
      expect(cell.textContent).toBe("Alpha:active");
      expect(cell.getAttribute("data-column")).toBe("status");
      expect(cell.getAttribute("data-column-id")).toBe("status");
      expect(cell.getAttribute("data-active")).toBe("false");
      expect(cell.getAttribute("data-selected")).toBe("false");

      fireEvent.click(cell);

      expect(screen.getByTestId("status-u1").getAttribute("data-active")).toBe("true");
      expect(screen.getByTestId("status-u2").getAttribute("data-active")).toBe("false");
    } finally {
      cleanup();
    }
  });

  it("falls back to the raw cell value when no renderer is provided", () => {
    const plainColumns: GridColumnDef<User>[] = [
      { id: "name", accessorKey: "name", header: "Name" },
    ];
    render(
      createElement(Grid<User>, {
        data: users,
        columns: plainColumns,
        getRowId: (row) => row.id,
      }),
    );
    try {
      expect(screen.getByText("Alpha")).not.toBeNull();
      expect(screen.getByText("Beta")).not.toBeNull();
    } finally {
      cleanup();
    }
  });

  it("renders custom cell content during SSR", () => {
    const markup = renderToString(
      createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }),
    );
    expect(markup).toContain('data-testid="status-u1"');
    expect(markup).toContain("Alpha:active");
    expect(markup).toContain("Beta:pending");
  });

  it("infers row data types in cell and editor contexts", () => {
    const typedColumns: GridColumnDef<User>[] = [
      {
        id: "name",
        accessorKey: "name",
        cell: ({ row }) => row.name.toUpperCase(),
      },
      {
        id: "status",
        accessorKey: "status",
        editable: true,
        renderEditor: ({ row, commit }) => {
          const status: User["status"] = row.status;
          return createElement("button", { type: "button", onClick: () => commit(status) }, row.id);
        },
      },
    ];
    const invalidColumns: GridColumnDef<User>[] = [
      // @ts-expect-error row data is typed as User; unknown properties must fail typecheck
      { id: "bad", cell: ({ row }) => row.nonexistent },
    ];
    void typedColumns;
    void invalidColumns;
  });
});
