// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { createElement } from "react";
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

const users: User[] = [
  { id: "u1", name: "Alpha", age: 30 },
  { id: "u2", name: "Beta", age: 41 },
];

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true },
  { id: "age", accessorKey: "age", header: "Age", editable: true, validate: () => null },
];

function tdOf(text: string): HTMLElement {
  return screen.getByText(text).closest("td") as HTMLElement;
}

function rootDiv(): HTMLElement {
  return tdOf("Alpha").closest("div") as HTMLElement;
}

function selectRange() {
  fireEvent.mouseDown(tdOf("Alpha"));
  fireEvent.mouseEnter(tdOf("41"));
}

describe("clipboard copy and cut", () => {
  afterEach(() => cleanup());

  it("copies the selection as TSV on Ctrl+C", async () => {
    const writes: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) => {
          writes.push(text);
          return Promise.resolve();
        },
      },
      configurable: true,
    });
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    selectRange();
    fireEvent.keyDown(rootDiv(), { key: "c", ctrlKey: true });
    await waitFor(() => expect(writes.length).toBeGreaterThan(0));
    expect(writes[0]).toContain("Alpha");
    expect(writes[0]).toContain("Beta");
    cleanup();
  });

  it("cuts the selection: copies TSV then clears selected cells", async () => {
    const writes: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) => {
          writes.push(text);
          return Promise.resolve();
        },
      },
      configurable: true,
    });
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    selectRange();
    fireEvent.keyDown(rootDiv(), { key: "x", ctrlKey: true });
    await waitFor(() => expect(committed.length).toBeGreaterThan(0));
    expect(writes.length).toBeGreaterThan(0);
    const next = committed[0] as User[];
    expect(next[0]?.name).toBe("");
    expect(next[0]?.age).toBe("");
    cleanup();
  });

  it("shows an accessible error when clipboard fails and does not cut", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    selectRange();
    fireEvent.keyDown(rootDiv(), { key: "x", ctrlKey: true });
    await waitFor(() => expect(document.querySelector("[role=alert]")).not.toBeNull());
    expect(committed.length).toBe(0);
    cleanup();
  });

  it("ignores Ctrl+C with no selection", async () => {
    const writes: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) => {
          writes.push(text);
          return Promise.resolve();
        },
      },
      configurable: true,
    });
    render(createElement(Grid<User>, { data: users, columns, getRowId: (row) => row.id }));
    fireEvent.keyDown(rootDiv(), { key: "c", ctrlKey: true });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(writes.length).toBe(0);
    cleanup();
  });
});
