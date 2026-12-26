import { describe, expect, it } from "vitest";
import { buildRowWindow } from "./rowWindow.js";
import type { ServerView } from "./types.js";

const view = (positions: number[], rowCount: number | null): ServerView => ({
  version: 0,
  rowCount,
  positions,
  ids: positions.map((position) => `r${position}`),
  rows: [],
  totals: undefined,
  filtered: false,
  loading: false,
  failure: null,
});

describe("buildRowWindow", () => {
  it("maps loaded rows to positions, and finds the gaps", () => {
    const rows = buildRowWindow(
      view([0, 1, 2, 7, 8], 10),
      ["r0", "r1", "r2", "r7", "r8"],
      undefined,
    );
    expect(rows).toMatchObject({ count: 10, known: true, complete: false });
    expect([0, 2, 3, 6, 7, 9].map(rows.indexAt)).toEqual([
      0,
      2,
      undefined,
      undefined,
      3,
      undefined,
    ]);
    expect(rows.positionOf(3)).toBe(7);
    expect([rows.isWhole(0, 2), rows.isWhole(2, 3), rows.isWhole(4, 3)]).toEqual([
      true,
      false,
      true,
    ]);
    expect(rows.runOf(1)).toEqual({ first: 0, last: 2 });
    expect(rows.runOf(4)).toEqual({ first: 3, last: 4 });
  });

  it("takes deleted rows out, puts added rows last, and shows rows the form lacks as not loaded", () => {
    const originals = new Set(["r0", "r1", "r2", "r5"]);
    const rows = buildRowWindow(view([0, 1, 2, 3], 6), ["r0", "r2", "r5", "new"], (id) =>
      originals.has(id),
    );
    // r1 is deleted, r3 has not reached the form, r5 is an edited row out of view.
    expect(rows.rowIds).toEqual(["r0", "r2", "new"]);
    expect(rows.count).toBe(6);
    expect([0, 1, 2, 5].map(rows.indexAt)).toEqual([0, 1, undefined, 2]);
    expect([0, 1, 4].map(rows.serverPosition)).toEqual([0, 2, 5]);
    expect([0, 2, 5, 99].map(rows.positionAt)).toEqual([0, 1, 4, 5]);
  });

  it("shows nothing before the first answer", () => {
    expect(buildRowWindow(view([], null), ["r9"], () => true)).toMatchObject({
      rowIds: [],
      count: 0,
      known: false,
      complete: false,
    });
  });
});
