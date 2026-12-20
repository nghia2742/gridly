// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { invertTransaction, applyTransaction } from "@gridly/core";
import { Grid } from "./Grid.js";
import { pasteTsv } from "../clipboard/paste.js";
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

describe("multi-cell paste", () => {
  afterEach(() => cleanup());

  it("pastes the TSV matrix onto target cells from the anchor", async () => {
    const reads: string[] = ["X\t7\nZ\t8"];
    Object.defineProperty(navigator, "clipboard", {
      value: { readText: () => Promise.resolve(reads[0]) },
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
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    fireEvent.keyDown(rootDiv(), { key: "v", ctrlKey: true });
    await waitFor(() => expect(committed.length).toBeGreaterThan(0));
    const next = committed[0] as User[];
    expect(next[0]?.name).toBe("X");
    expect(next[0]?.age).toBe(7);
    expect(next[1]?.name).toBe("Z");
    expect(next[1]?.age).toBe(8);
  });

  it("rejects the whole paste when a value is invalid (all-or-nothing)", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { readText: () => Promise.resolve("X\tabc") },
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
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    fireEvent.keyDown(rootDiv(), { key: "v", ctrlKey: true });
    await waitFor(() => expect(document.querySelector("[role=alert]")).not.toBeNull());
    expect(committed.length).toBe(0);
    expect(screen.getByText("Alpha")).not.toBeNull();
  });

  it("clips pasted data at grid edges without extending rows", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { readText: () => Promise.resolve("A1\t1\nA2\t2\nA3\t3\nA4\t4\nA5\t5") },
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
    fireEvent.click(screen.getByText("Alpha").closest("td") as HTMLElement);
    fireEvent.keyDown(rootDiv(), { key: "v", ctrlKey: true });
    await waitFor(() => expect(committed.length).toBeGreaterThan(0));
    const next = committed[0] as User[];
    expect(next[0]?.name).toBe("A1");
    expect(next[1]?.name).toBe("A2");
    expect(next.length).toBe(2);
  });

  it("records the whole paste as one reversible transaction", () => {
    const committed: User[][] = [];
    const result = pasteTsv({
      tsv: "X\t7\nZ\t8",
      anchor: { rowId: "u1", columnId: "name" },
      orders: { rowIds: ["u1", "u2"], columnIds: ["name", "age"] },
      columns,
      data: users,
      displayedRows: [
        { id: "u1", original: users[0] as User },
        { id: "u2", original: users[1] as User },
      ],
      onDataChange: (next) => committed.push(next),
    });
    expect(result.ok).toBe(true);
    const transaction = result.transaction;
    expect(transaction?.changes.length).toBeGreaterThan(0);
    const wrapperRows = users.map((user, index) => ({
      id: `u${index + 1}`,
      data: { ...user },
    }));
    const coreColumns = columns.map((column) => ({
      id: column.id,
      accessorKey: column.accessorKey,
    })) as never;
    const applied = applyTransaction(wrapperRows as never, transaction as never, coreColumns);
    expect(applied.status).toBe("updated");
    if (applied.status !== "updated") throw new Error("unreachable");
    const appliedRow = applied.rows[0] as { data: { name: string; age: number } };
    expect(appliedRow?.data.name).toBe("X");
    const undone = applyTransaction(
      applied.rows as never,
      invertTransaction(transaction as never) as never,
      coreColumns,
    );
    expect(undone.status).toBe("updated");
    if (undone.status !== "updated") throw new Error("unreachable");
    const undoneRow = undone.rows[0] as { data: { name: string; age: number } };
    expect(undoneRow?.data.name).toBe("Alpha");
    expect(undoneRow?.data.age).toBe(30);
  });
});
