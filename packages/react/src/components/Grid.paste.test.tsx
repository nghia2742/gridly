// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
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
  { id: "age", accessorKey: "age", header: "Age", editable: true, editor: "number" },
];

function rootDiv(): HTMLElement {
  return screen.getByText("Alpha").closest("div") as HTMLElement;
}

function pasteText(text: string) {
  fireEvent.paste(rootDiv(), { clipboardData: { getData: () => text } });
}

describe("multi-cell paste", () => {
  afterEach(() => cleanup());

  it("pastes the TSV matrix onto target cells from the anchor", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    pasteText("X\t7\nZ\t8");
    await waitFor(() => expect(committed.length).toBeGreaterThan(0));
    const next = committed[0] as User[];
    expect(next[0]?.name).toBe("X");
    expect(next[0]?.age).toBe(7);
    expect(next[1]?.name).toBe("Z");
    expect(next[1]?.age).toBe(8);
  });

  it("clips pasted data at grid edges without extending rows", async () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    pasteText("A1\t1\nA2\t2\nA3\t3\nA4\t4\nA5\t5");
    await waitFor(() => expect(committed.length).toBeGreaterThan(0));
    const next = committed[0] as User[];
    expect(next[0]?.name).toBe("A1");
    expect(next[1]?.name).toBe("A2");
    expect(next.length).toBe(2);
  });

  it("leaves the Ctrl+V keydown to the browser so it can fire paste", () => {
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: () => {},
      }),
    );
    const td = screen.getByText("Alpha").closest("td") as HTMLElement;
    fireEvent.click(td);
    expect(fireEvent.keyDown(td, { key: "v", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(td, { key: "v", metaKey: true })).toBe(true);
  });

  it("does not use the async clipboard API", () => {
    const readText = vi.fn();
    Object.defineProperty(navigator, "clipboard", { value: { readText }, configurable: true });
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    fireEvent.keyDown(rootDiv(), { key: "v", ctrlKey: true });
    pasteText("Q");
    expect(readText).not.toHaveBeenCalled();
    expect(committed[0]?.[0]?.name).toBe("Q");
  });

  it("lets a paste into the open editor stay native", () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    const td = screen.getByText("Alpha").closest("td") as HTMLElement;
    fireEvent.click(td);
    fireEvent.keyDown(td, { key: "F2" });
    const input = document.querySelector(".gridly-editor-input") as HTMLElement;
    expect(input).not.toBeNull();
    const proceeded = fireEvent.paste(input, { clipboardData: { getData: () => "Zed\t9" } });
    expect(proceeded).toBe(true);
    expect(committed).toHaveLength(0);
  });

  it("ignores a paste aimed at a text input inside the grid", () => {
    const committed: User[][] = [];
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: (next) => committed.push(next),
      }),
    );
    const input = document.createElement("input");
    rootDiv().appendChild(input);
    const proceeded = fireEvent.paste(input, { clipboardData: { getData: () => "Zed" } });
    expect(proceeded).toBe(true);
    expect(committed).toHaveLength(0);
  });

  it("reports an alert when the paste carries no text", () => {
    render(
      createElement(Grid<User>, {
        data: users,
        columns,
        getRowId: (row) => row.id,
        onDataChange: () => {},
      }),
    );
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    pasteText("");
    expect(screen.getByRole("alert").textContent).toMatch(/paste failed/i);
  });
});
