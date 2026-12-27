import { describe, expect, it } from "vitest";
import { TransactionHistory } from "../history/history.js";
import { replayData, replayHistory } from "../history/replay.js";
import type { GridColumn } from "../types/column.js";
import type { GridRow } from "../types/row.js";
import { applyDataEdits, type RowLookup } from "./dataEdits.js";
import { applyEdits, type GridEdits } from "./rowEdits.js";

type Data = { name: string; qty: number };

const columns: GridColumn[] = [{ id: "name" }, { id: "qty" }];

function lookup(rows: GridRow<Data>[]): RowLookup<Data> {
  return {
    data: rows.map((row) => row.data),
    idAt: (index) => rows[index]!.id,
    indexOf: (id) => rows.findIndex((row) => row.id === id),
  };
}

const zip = (data: readonly Data[], ids: readonly string[]) =>
  data.map((row, index) => ({ id: ids[index]!, data: row }));

/** A small seeded generator, so a failure can be run again. */
function random(seed: number) {
  let state = seed;
  return (below: number) => {
    state = (state * 48271) % 2147483647;
    return state % below;
  };
}

function randomEdits(rows: GridRow<Data>[], next: () => string, pick: (n: number) => number) {
  const ids = [...rows.map((row) => row.id), "missing"];
  const some = () => ids[pick(ids.length + 2) % ids.length]!;
  const edits: GridEdits<Data> = {
    cells: Array.from({ length: pick(4) }, () => ({
      rowId: some(),
      columnId: ["name", "qty", "qty", "name", "none"][pick(9) % 5]!,
      value: pick(5),
    })),
  };
  if (pick(3) === 0) {
    edits.insert = {
      rows: Array.from({ length: 1 + pick(3) }, () => ({
        id: pick(8) === 0 ? some() : next(),
        data: { name: "new", qty: 0 },
      })),
      at: [undefined, { before: some() }, { after: some() }][pick(3)],
    };
  }
  if (pick(3) === 0) edits.remove = [some(), some()];
  return edits;
}

describe("applyDataEdits and replayData", () => {
  it("do what applyEdits and replayHistory do on the same rows", () => {
    let applied = 0;
    let replayed = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const pick = random(seed);
      let id = 0;
      const next = () => `n${id++}`;
      let rows: GridRow<Data>[] = Array.from({ length: pick(6) }, (_, n) => ({
        id: `r${n}`,
        data: { name: `name ${n}`, qty: n },
      }));
      const old = new TransactionHistory<Data>();
      const plain = new TransactionHistory<Data>();
      for (let step = 0; step < 30; step += 1) {
        if (pick(3) > 0) {
          const edits = randomEdits(rows, next, pick);
          const expected = applyEdits(rows, edits, columns);
          const result = applyDataEdits(lookup(rows), edits, columns);
          expect(result.status).toBe(expected.status);
          if (expected.status === "rejected" || result.status === "rejected") {
            expect(result).toEqual(expected);
            continue;
          }
          applied += 1;
          const ids = result.ids ?? rows.map((row) => row.id);
          expect(zip(result.data, ids)).toEqual(expected.rows);
          expect(result.transaction).toEqual(expected.transaction);
          if (result.touched !== null) {
            const touched = result.data.flatMap((row, i) => (row === rows[i]!.data ? [] : [i]));
            expect(result.touched).toEqual(touched);
          }
          old.commit(expected.transaction);
          plain.commit(result.transaction);
          rows = expected.rows;
        } else {
          const direction = pick(2) === 0 ? "undo" : "redo";
          // Now and then somebody else changed a row in between.
          if (pick(6) === 0 && rows.length > 0) {
            const at = pick(rows.length);
            rows = rows.map((row, i) =>
              i === at ? { id: row.id, data: { ...row.data, qty: 100 } } : row,
            );
          }
          const expected = replayHistory(old, direction, rows, columns);
          const result = replayData(plain, direction, lookup(rows), columns);
          expect(result.status).toBe(expected.status);
          if (expected.status !== "applied" || result.status !== "applied") continue;
          replayed += 1;
          expect(zip(result.data, result.ids ?? rows.map((row) => row.id))).toEqual(expected.rows);
          rows = expected.rows;
        }
        expect(plain.undoDepth()).toBe(old.undoDepth());
        expect(plain.redoDepth()).toBe(old.redoDepth());
      }
    }
    expect(applied).toBeGreaterThan(1000);
    expect(replayed).toBeGreaterThan(300);
  });
});
