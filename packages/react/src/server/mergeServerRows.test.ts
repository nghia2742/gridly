import { describe, expect, it } from "vitest";
import { mergeServerRows, type ServerDraft } from "./mergeServerRows.js";

type Row = { id: string; name: string; qty: number };
const columns = [{ id: "name" }, { id: "qty" }];
const row = (id: string, name = id, qty = 1): Row => ({ id, name, qty });
const a = row("a");
const b = row("b");
const merge = (draft: ServerDraft<Row>, rows: Row[]) =>
  mergeServerRows(draft, rows, columns, ({ id }) => id);

describe("mergeServerRows", () => {
  it("takes rows without edits as they are, and lets them go", () => {
    const first = merge({ base: [], data: [] }, [a, b])!;
    expect(first).toEqual({ base: [a, b], data: [a, b] });
    expect(first.base).toBe(first.data);
    expect(merge(first, [a, b])).toBeNull();
    expect(merge(first, [b])).toEqual({ base: [b], data: [b] });
  });

  it("keeps an edited row that is not loaded any more", () => {
    const edited = { ...a, name: "x" };
    expect(merge({ base: [a, b], data: [edited, b] }, [])).toEqual({ base: [a], data: [edited] });
  });

  it("updates the other cells of an edited row, and keeps both values of the edited one", () => {
    const draft = { base: [a], data: [{ ...a, name: "mine" }] };
    const next = merge(draft, [row("a", "theirs", 9)])!;
    expect(next).toEqual({ base: [row("a", "a", 9)], data: [row("a", "mine", 9)] });
    expect(merge(next, [row("a", "theirs", 9)])).toBeNull();
    // The server got the same value: nothing left to save.
    expect(merge(next, [row("a", "mine", 9)])).toEqual({
      base: [row("a", "mine", 9)],
      data: [row("a", "mine", 9)],
    });
  });

  it("keeps added rows at the end and deleted rows deleted, as the user saw them", () => {
    const added = row("new");
    const next = merge({ base: [a, b], data: [added, b] }, [row("a", "theirs"), b, row("c")])!;
    expect(next.data.map(({ id }) => id)).toEqual(["b", "c", "new"]);
    expect(next.base).toEqual([a, b, row("c")]);
    expect(merge(next, [])).toEqual({ base: [a], data: [added] });
  });
});
