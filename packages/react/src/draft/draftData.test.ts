import { describe, expect, it } from "vitest";
import type { GridColumnDef } from "../components/types.js";
import { parseDraft, restoreDraft, toStoredDraft, type DraftSource } from "./draftData.js";
import { decodeValue, encodeValue } from "./encodeValue.js";

const roundTrip = (value: unknown) =>
  decodeValue(JSON.parse(JSON.stringify(encodeValue(value))) as unknown);

describe("encodeValue", () => {
  it("brings values back that JSON alone would change", () => {
    const values = [
      undefined,
      null,
      "",
      0,
      -0,
      1.1,
      NaN,
      Infinity,
      -Infinity,
      12345678901234567890n,
      new Date(0),
      ["a", undefined, new Date(5)],
      { a: { b: undefined } },
      { $: "date", v: 1 },
      JSON.parse('{"__proto__":{"x":1}}'),
    ];
    for (const value of values) expect(roundTrip(value)).toStrictEqual(value);
    expect((roundTrip(new Date(NaN)) as Date).getTime()).toBeNaN();
  });

  it("refuses what it could not bring back", () => {
    const circular: Record<string, unknown> = {};
    circular.a = circular;
    circular.b = circular;
    for (const value of [() => 1, Symbol("s"), new Map(), new URL("https://a.b"), circular]) {
      expect(encodeValue(value)).toBeUndefined();
      expect(encodeValue([value])).toBeUndefined();
    }
  });
});

type Row = { id: string; when: Date | null; tags: unknown };
const columns: GridColumnDef<Row>[] = [
  { id: "date", accessorKey: "when", header: "When", editor: "date" },
  { id: "tags", header: "Tags", editor: "multiselect" },
];
const getRowId = (row: Row) => row.id;
const source = (base: Row[], changes: DraftSource<Row>["changes"]): DraftSource<Row> => ({
  base,
  data: base,
  created: new Map(),
  changes,
  deletedRows: [],
  deletedIds: [],
});

describe("restoreDraft", () => {
  const rows = (): Row[] => [{ id: "a", when: new Date(1000), tags: ["x"] }];
  const change = (columnId: string, previous: unknown, next: unknown) => ({
    rowId: "a",
    columnId,
    previous,
    next,
  });

  it("compares dates and lists by content, and writes the column's field", () => {
    const draft = toStoredDraft(
      source(rows(), [change("date", new Date(1000), null), change("tags", ["x"], ["x", "y"])]),
      columns,
      getRowId,
      1,
    );
    const read = parseDraft(JSON.stringify(draft), 1)!;
    const { data, report } = restoreDraft(read, rows(), columns, getRowId);
    expect(data).toEqual([{ id: "a", when: null, tags: ["x", "y"] }]);
    expect(report).toMatchObject({ cells: 2, dropped: [] });
  });

  it("reports a value that could not be stored instead of losing it quietly", () => {
    const draft = toStoredDraft(
      source(rows(), [change("tags", ["x"], new Map())]),
      columns,
      getRowId,
      undefined,
    );
    expect(draft.cells).toEqual([]);
    expect(restoreDraft(draft, rows(), columns, getRowId).report.dropped).toEqual([
      { kind: "cell", rowId: "a", columnId: "tags", reason: "not-stored" },
    ]);
  });
});

describe("large drafts", () => {
  it("writes and restores 5,000 changed cells of 10,000 rows quickly", () => {
    const rows = Array.from({ length: 10_000 }, (_, index) => ({
      id: `r${index}`,
      when: new Date(index),
      tags: "x",
    }));
    const changes = rows.slice(0, 5000).map((row) => ({
      rowId: row.id,
      columnId: "tags",
      previous: "x",
      next: `edited ${row.id}`,
    }));
    const start = performance.now();
    const text = JSON.stringify(toStoredDraft(source(rows, changes), columns, getRowId, 1));
    const { report } = restoreDraft(parseDraft(text, 1)!, rows, columns, getRowId);
    expect(report.cells).toBe(5000);
    // About 10 ms and 25 ms in Node; the limit only catches a quadratic step.
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
