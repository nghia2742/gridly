import { describe, expect, it } from "vitest";
import { applyEdits, type GridEdits } from "../data/rowEdits.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { TransactionHistory } from "./history.js";
import { replayHistory, type HistoryDirection } from "./replay.js";

type Row = { a: unknown; b?: unknown };
const columns: GridColumn[] = [{ id: "a" }, { id: "b" }];
const row = (id: string, a: unknown = 0): GridRow<Row> => ({ id, data: { a } });
const start = [row("r1", 1), row("r2", 2), row("r3", 3)];

function setup(initial = start) {
  const history = new TransactionHistory<Row>();
  const state = { rows: initial };
  const edit = (edits: GridEdits<Row>) => {
    const result = applyEdits(state.rows, edits, columns);
    if (result.status !== "applied") throw new Error(result.reason);
    history.commit(result.transaction);
    state.rows = result.rows;
  };
  const step = (direction: HistoryDirection) => {
    const result = replayHistory(history, direction, state.rows, columns);
    if (result.status === "applied") state.rows = result.rows;
    return result.status;
  };
  const show = () => state.rows.map(({ id, data }) => `${id}:${String(data.a)}`).join(" ");
  return { history, state, edit, step, show };
}
const set = (rowId: string, value: unknown, columnId = "a") => ({ rowId, columnId, value });

describe("replayHistory with rows", () => {
  it("undoes and redoes a mixed transaction as one step", () => {
    const grid = setup();
    grid.edit({
      cells: [set("r1", 10)],
      insert: { rows: [row("n1", "new")], at: { after: "r1" } },
      remove: ["r2"],
    });
    expect(grid.show()).toBe("r1:10 n1:new r3:3");
    expect(grid.step("undo")).toBe("applied");
    expect(grid.state.rows).toEqual(start);
    expect(grid.step("redo")).toBe("applied");
    expect(grid.show()).toBe("r1:10 n1:new r3:3");
    expect(grid.step("undo")).toBe("applied");
    expect(grid.step("undo")).toBe("empty");
  });

  it("walks through edits of a row that was added and then deleted", () => {
    const grid = setup();
    grid.edit({ insert: { rows: [row("n1")] } });
    grid.edit({ cells: [set("n1", 5), set("n1", "x", "b")] });
    grid.edit({ remove: ["n1", "r3"] });
    expect(grid.show()).toBe("r1:1 r2:2");
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 r2:2 r3:3 n1:5"]);
    // Undoing "b" leaves the field undefined, which still is the row as it was added.
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 r2:2 r3:3 n1:0"]);
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 r2:2 r3:3"]);
    expect(grid.step("undo")).toBe("empty");
    for (let count = 0; count < 3; count += 1) expect(grid.step("redo")).toBe("applied");
    expect(grid.show()).toBe("r1:1 r2:2");
  });

  it("does not remove an added row that was changed from outside", () => {
    const grid = setup();
    grid.edit({ cells: [set("r1", 10)] });
    grid.edit({ insert: { rows: [row("n1")] } });
    grid.state.rows = grid.state.rows.map((entry) => (entry.id === "n1" ? row("n1", 99) : entry));
    expect([grid.step("undo"), grid.show()]).toEqual(["conflict", "r1:10 r2:2 r3:3 n1:99"]);
    // Only that entry is dropped.
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 r2:2 r3:3 n1:99"]);
  });

  it("does not overwrite a row that took the ID of a deleted one", () => {
    const grid = setup();
    grid.edit({ remove: ["r2"] });
    grid.state.rows = [...grid.state.rows, row("r2", "other")];
    expect([grid.step("undo"), grid.show()]).toEqual(["conflict", "r1:1 r3:3 r2:other"]);
  });

  it("skips insertions and deletions the consumer rejected", () => {
    const grid = setup();
    grid.edit({ cells: [set("r1", 10)] });
    const accepted = grid.state.rows;
    grid.edit({ insert: { rows: [row("n1")] }, remove: ["r2"] });
    grid.state.rows = accepted;
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 r2:2 r3:3"]);
  });

  it("treats rows of which only some are left as a conflict", () => {
    const grid = setup();
    grid.edit({ insert: { rows: [row("n1"), row("n2")] } });
    grid.state.rows = grid.state.rows.filter((entry) => entry.id !== "n1");
    expect([grid.step("undo"), grid.show()]).toEqual(["conflict", "r1:1 r2:2 r3:3 n2:0"]);
    const pasted = setup();
    pasted.edit({ cells: [set("r1", 10)], insert: { rows: [row("n1")] } });
    pasted.state.rows = pasted.state.rows.filter((entry) => entry.id !== "n1");
    // Undoing only the cell would let redo bring the row back.
    expect(pasted.step("undo")).toBe("conflict");
  });

  it("reports a conflict on redo when the row to delete changed", () => {
    const grid = setup();
    grid.edit({ remove: ["r2"] });
    expect(grid.step("undo")).toBe("applied");
    grid.state.rows = grid.state.rows.map((entry) => (entry.id === "r2" ? row("r2", 7) : entry));
    expect([grid.step("redo"), grid.show()]).toEqual(["conflict", "r1:1 r2:7 r3:3"]);
  });

  it("restores rows in place when their neighbours have gone", () => {
    const grid = setup([row("r1"), row("r2"), row("r3"), row("r4")]);
    grid.edit({ remove: ["r2", "r3"] });
    grid.state.rows = [row("x"), row("r4")];
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "x:0 r2:0 r3:0 r4:0"]);
  });

  it("still finds rows after they got new IDs", () => {
    const grid = setup();
    grid.edit({ insert: { rows: [row("tmp")], at: { after: "r1" } } });
    grid.edit({ cells: [set("tmp", 5)] });
    grid.edit({ remove: ["r2", "tmp"] });
    grid.edit({ remove: ["r3"] });
    grid.history.renameRows(new Map([["tmp", "42"]]), (data, rowId) => ({ ...data, b: rowId }));
    expect(grid.step("undo")).toBe("applied");
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 42:5 r2:2 r3:3"]);
    expect(grid.state.rows[1]?.data.b).toBe("42");
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 42:0 r2:2 r3:3"]);
    expect([grid.step("undo"), grid.show()]).toEqual(["applied", "r1:1 r2:2 r3:3"]);
  });

  it("deletes and restores half of a 10,000-row table quickly", () => {
    const rows = Array.from({ length: 10_000 }, (_, index) => row(`r${index}`, index));
    const grid = setup(rows);
    const started = performance.now();
    grid.edit({ remove: rows.filter((_, index) => index % 2 === 0).map((entry) => entry.id) });
    expect(grid.step("undo")).toBe("applied");
    expect(performance.now() - started).toBeLessThan(1500);
    expect(grid.state.rows).toEqual(rows);
  });
});
