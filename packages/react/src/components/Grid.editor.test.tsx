// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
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
  { id: "name", accessorKey: "name", header: "Name", editable: true },
  { id: "age", accessorKey: "age", header: "Age", editable: true },
  { id: "fixed", accessorKey: "id", header: "Fixed" },
];

function tdOf(text: string): HTMLElement {
  return screen.getByText(text).closest("td") as HTMLElement;
}

describe("active-cell editor lifecycle", () => {
  it("mounts an editor only for the double-clicked editable cell", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.doubleClick(tdOf("Alpha"));
    const editor = document.querySelector("td.gridly-cell-editing input");
    expect(editor).not.toBeNull();
    expect(document.querySelectorAll("td.gridly-cell-editing")).toHaveLength(1);
    fireEvent.doubleClick(tdOf("Beta"));
    expect(document.querySelectorAll("td.gridly-cell-editing")).toHaveLength(1);
    cleanup();
  });

  it("does not open an editor for non-editable columns", () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    const fixed = screen.getByText("u1").closest("td") as HTMLElement;
    fireEvent.doubleClick(fixed);
    expect(document.querySelector("td.gridly-cell-editing")).toBeNull();
    cleanup();
  });

  it("Enter commits the edited value through onDataChange and closes", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.doubleClick(tdOf("Alpha"));
    const editor = document.querySelector("td.gridly-cell-editing input") as HTMLInputElement;
    fireEvent.change(editor, { target: { value: "ALPHA2" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(committed.length).toBe(1);
    expect(committed[0]?.[0]?.name).toBe("ALPHA2");
    cleanup();
  });

  it("Escape cancels without calling onDataChange", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.doubleClick(tdOf("Alpha"));
    const editor = document.querySelector("td.gridly-cell-editing input") as HTMLInputElement;
    fireEvent.change(editor, { target: { value: "CANCEL" } });
    fireEvent.keyDown(editor, { key: "Escape" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(committed.length).toBe(0);
    cleanup();
  });

  it("number editor commits a numeric value", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.doubleClick(tdOf("30"));
    const editor = document.querySelector("td.gridly-cell-editing input") as HTMLInputElement;
    expect(editor?.getAttribute("type")).toBe("number");
    fireEvent.change(editor, { target: { value: "31" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(committed[0]?.[0]?.age).toBe(31);
    cleanup();
  });

  it("blur cancels the editor", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.doubleClick(tdOf("Alpha"));
    const editor = document.querySelector("td.gridly-cell-editing input") as HTMLInputElement;
    fireEvent.change(editor, { target: { value: "BLUR" } });
    fireEvent.blur(editor);
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(committed.length).toBe(0);
    cleanup();
  });

  it("keeps editing separate from focus and selection", async () => {
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.doubleClick(tdOf("Alpha"));
    const editingTd = document.querySelector("td.gridly-cell-editing") as HTMLElement;
    expect(editingTd.className).not.toContain("gridly-cell-active");
    expect(editingTd.className).not.toContain("gridly-cell-selected");
    cleanup();
  });
});
