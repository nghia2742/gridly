// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { createPortal } from "react-dom";
import { z } from "zod";
import { EditGrid as Grid } from "../testing/editGrid.js";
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

type User = { id: string; name: string; status: string };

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
    editable: true,
    validate: (value) => (value === "invalid" ? "Invalid status" : null),
    renderEditor: ({ value, row, rowId, columnId, column, error, commit, cancel }) =>
      createElement(
        "div",
        {
          "data-testid": "custom-editor",
          "data-row-id": rowId,
          "data-column-id": columnId,
          "data-column": column.id,
        },
        createElement("span", { "data-testid": "editor-original" }, String(value)),
        createElement("span", { "data-testid": "editor-row-name" }, row.name),
        createElement("span", { "data-testid": "editor-error" }, error ?? ""),
        createElement("button", { type: "button", onClick: () => commit("paused") }, "Set paused"),
        createElement(
          "button",
          { type: "button", onClick: () => commit("invalid") },
          "Set invalid",
        ),
        createElement("button", { type: "button", onClick: cancel }, "Cancel editor"),
      ),
  },
  { id: "fixed", accessorKey: "id", header: "Fixed" },
];

function statusCell(text: string): HTMLElement {
  return screen.getByText(text).closest("td") as HTMLElement;
}

describe("custom cell editors", () => {
  it("mounts the custom editor only for the double-clicked editable cell", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    try {
      fireEvent.doubleClick(statusCell("u1"));
      expect(screen.queryByTestId("custom-editor")).toBeNull();

      fireEvent.doubleClick(statusCell("active"));
      const editor = screen.getByTestId("custom-editor");
      expect(editor.getAttribute("data-row-id")).toBe("u1");
      expect(editor.getAttribute("data-column-id")).toBe("status");
      expect(editor.getAttribute("data-column")).toBe("status");
      expect(screen.getByTestId("editor-original").textContent).toBe("active");
      expect(screen.getByTestId("editor-row-name").textContent).toBe("Alpha");
      expect(document.querySelectorAll("td.gridly-cell-editing")).toHaveLength(1);
      expect(document.querySelector("td.gridly-cell-editing input")).toBeNull();
    } finally {
      cleanup();
    }
  });

  it("commits a valid value through onDataChange and closes the editor", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    try {
      fireEvent.doubleClick(statusCell("active"));
      fireEvent.click(screen.getByRole("button", { name: "Set paused" }));

      await waitFor(() => expect(screen.queryByTestId("custom-editor")).toBeNull());
      expect(committed).toHaveLength(1);
      expect(committed[0]?.[0]?.status).toBe("paused");
      expect(users[0]?.status).toBe("active");
    } finally {
      cleanup();
    }
  });

  it("keeps the editor open with an accessible error when validation fails", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    try {
      fireEvent.doubleClick(statusCell("active"));
      fireEvent.click(screen.getByRole("button", { name: "Set invalid" }));

      expect(committed).toHaveLength(0);
      expect(screen.getByTestId("custom-editor")).not.toBeNull();
      expect(screen.getByTestId("editor-error").textContent).toBe("Invalid status");
      expect(screen.getByRole("alert").textContent).toBe("Invalid status");

      fireEvent.click(screen.getByRole("button", { name: "Set paused" }));
      await waitFor(() => expect(screen.queryByTestId("custom-editor")).toBeNull());
      expect(committed).toHaveLength(1);
      expect(committed[0]?.[0]?.status).toBe("paused");
    } finally {
      cleanup();
    }
  });

  it("cancels without calling onDataChange", () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    try {
      fireEvent.doubleClick(statusCell("active"));
      fireEvent.click(screen.getByRole("button", { name: "Cancel editor" }));

      expect(screen.queryByTestId("custom-editor")).toBeNull();
      expect(committed).toHaveLength(0);
    } finally {
      cleanup();
    }
  });

  it("does not let grid keyboard shortcuts hijack keys inside a custom editor", () => {
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
      }),
    );
    try {
      const activeName = screen.getByText("Alpha").closest("td") as HTMLElement;
      fireEvent.click(activeName);
      expect(activeName.className).toContain("gridly-cell-active");

      fireEvent.doubleClick(statusCell("active"));
      const editorButton = screen.getByRole("button", { name: "Set paused" });

      fireEvent.keyDown(editorButton, { key: "ArrowDown" });
      fireEvent.keyDown(editorButton, { key: "Escape" });

      expect(activeName.className).toContain("gridly-cell-active");
      expect(screen.getByTestId("custom-editor")).not.toBeNull();
    } finally {
      cleanup();
    }
  });

  it("does not let grid keyboard shortcuts hijack keys inside a portal rendered by a custom editor", () => {
    const portalColumns: GridColumnDef<User>[] = [
      { id: "name", accessorKey: "name", header: "Name" },
      {
        id: "status",
        accessorKey: "status",
        editable: true,
        renderEditor: () =>
          createPortal(
            createElement(
              "div",
              { "data-testid": "portal-editor" },
              createElement("button", { type: "button" }, "Portal action"),
            ),
            document.body,
          ),
      },
    ];
    render(
      createElement(Grid<User>, {
        data: users,
        columns: portalColumns,
        getRowId: (row) => row.id,
      }),
    );
    try {
      const activeName = screen.getByText("Alpha").closest("td") as HTMLElement;
      fireEvent.click(activeName);
      fireEvent.doubleClick(statusCell("active"));

      const portalButton = screen.getByRole("button", { name: "Portal action" });
      fireEvent.keyDown(portalButton, { key: "ArrowDown" });
      fireEvent.keyDown(portalButton, { key: "Escape" });

      expect(activeName.className).toContain("gridly-cell-active");
      expect(screen.getByTestId("portal-editor")).not.toBeNull();
    } finally {
      cleanup();
    }
  });

  it("applies column schema validation and clears errors on cancel", () => {
    const committed: User[][] = [];
    const schemaColumns: GridColumnDef<User>[] = [
      { id: "name", accessorKey: "name", header: "Name" },
      {
        id: "status",
        accessorKey: "status",
        editable: true,
        schema: z.enum(["active", "pending"]),
        renderEditor: ({ commit, cancel }) =>
          createElement(
            "div",
            null,
            createElement(
              "button",
              { type: "button", onClick: () => commit("paused") },
              "Invalid schema value",
            ),
            createElement("button", { type: "button", onClick: cancel }, "Cancel schema editor"),
          ),
      },
    ];
    render(
      createElement(Grid<User>, {
        data: users,
        columns: schemaColumns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    try {
      fireEvent.doubleClick(statusCell("active"));
      fireEvent.click(screen.getByRole("button", { name: "Invalid schema value" }));

      expect(committed).toHaveLength(0);
      expect(screen.getByRole("alert").textContent).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Cancel schema editor" }));
      expect(screen.queryByRole("alert")).toBeNull();
      expect(document.querySelector("td.gridly-cell-editing")).toBeNull();
      expect(committed).toHaveLength(0);
    } finally {
      cleanup();
    }
  });
});
