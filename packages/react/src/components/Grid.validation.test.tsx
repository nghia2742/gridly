// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { createElement } from "react";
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

type User = { id: string; name: string; age: number };

const users: User[] = [{ id: "u1", name: "Alpha", age: 30 }];

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true },
  { id: "age", accessorKey: "age", header: "Age", editable: true },
];

function openEditor(label: string) {
  const cell = screen.getByText(label).closest("td") as HTMLElement;
  fireEvent.doubleClick(cell);
  return document.querySelector("td.gridly-cell-editing input") as HTMLInputElement;
}

describe("editor validation", () => {
  it("does not commit an invalid number and shows an accessible error", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    const editor = openEditor("30");
    fireEvent.change(editor, { target: { value: "abc" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("[role=alert]")).not.toBeNull());
    expect(document.querySelector("td.gridly-cell-editing")).not.toBeNull();
    expect(committed.length).toBe(0);
    fireEvent.change(editor, { target: { value: "31" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(committed[0]?.[0]?.age).toBe(31);
    cleanup();
  });

  it("respects a column Zod schema and rejects invalid values", async () => {
    const localColumns: GridColumnDef[] = [
      {
        id: "name",
        accessorKey: "name",
        header: "Name",
        editable: true,
        schema: z.string().min(5),
      },
    ];
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns: localColumns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    const editor = openEditor("Alpha");
    fireEvent.change(editor, { target: { value: "AB" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("[role=alert]")).not.toBeNull());
    expect(committed.length).toBe(0);
    fireEvent.change(editor, { target: { value: "ABCDEF" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(committed[0]?.[0]?.name).toBe("ABCDEF");
    cleanup();
  });

  it("respects a plain column validate function", async () => {
    const localColumns: GridColumnDef[] = [
      {
        id: "name",
        accessorKey: "name",
        header: "Name",
        editable: true,
        validate: (value) => (value === "forbidden" ? "Forbidden value" : null),
      },
    ];
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns: localColumns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    const editor = openEditor("Alpha");
    fireEvent.change(editor, { target: { value: "forbidden" } });
    fireEvent.keyDown(editor, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("[role=alert]")).not.toBeNull());
    expect(committed.length).toBe(0);
    cleanup();
  });
});
