// @vitest-environment jsdom

/** `unique` and `validateRows`: the checks across the rows of a draft. */
import { act, cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Grid } from "../components/Grid.js";
import type { GridColumnDef } from "../components/types.js";
import { rowIndexOf } from "../data/rowIndex.js";
import { writeCells } from "../data/writeCells.js";
import { defaultLabels } from "../labels.js";
import { cellAt, edit, paste, stubClipboard, latest as shared } from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { readDraft, type Draft } from "./draft.js";
import { RowChecks, uniqueRules } from "./rowChecks.js";
import { useGridForm, type GridForm, type UseGridFormOptions } from "./useGridForm.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

type Line = { id: string; order: string; sku: string; lineId: string; qty: number };

const line = (id: string, sku: string, lineId: string, qty = 1): Line => ({
  id,
  order: "o1",
  sku,
  lineId,
  qty,
});

const rows = [line("a", "mug", "L7"), line("b", "mug", "L8"), line("c", "cup", "L1")];

const columns: GridColumnDef<Line>[] = [
  { id: "order", header: "Order", editable: true },
  { id: "sku", header: "SKU", editable: true },
  { id: "lineId", header: "Line", editable: true, unique: { within: ["order", "sku"] } },
  { id: "qty", header: "Qty", editable: true, editor: "number" },
];

const DUPLICATE = defaultLabels.cells.duplicate;

const latest = shared as unknown as { form: GridForm<Line> };

function show(options: Partial<UseGridFormOptions<Line>> = {}) {
  function Harness() {
    const form = useGridForm<Line>({
      initialData: rows,
      columns,
      getRowId: (row) => row.id,
      ...options,
    });
    latest.form = form;
    return createElement(Grid<Line>, form.gridProps);
  }
  return render(createElement(Harness));
}

const flagged = () => latest.form.errors.map((error) => `${error.rowId}.${error.columnId}`);
const submit = async () => {
  let outcome: unknown;
  await act(async () => {
    outcome = await latest.form.submit();
  });
  return outcome as { status: string };
};

describe("unique", () => {
  it("reads all rows only for the columns that were edited", async () => {
    let reads = 0;
    const counted = rows.map((row) => ({ ...row }));
    // Row "c" is never edited, so only a look at every row reads its SKU.
    Object.defineProperty(counted[2]!, "sku", { get: () => ((reads += 1), "cup") });
    const two: GridColumnDef<Line>[] = [...columns.slice(0, 3), { ...columns[3]!, unique: true }];
    const checks = new RowChecks<Line>();
    const readsAfter = (change: Partial<Line>) => {
      const data = counted.map((row, at) => (at === 1 ? { ...row, ...change } : row));
      const draft = readDraft(
        { base: counted, data, created: new Map() },
        two,
        (row) => row.id,
        defaultLabels.cells,
      );
      reads = 0;
      checks.read({
        draft,
        columns: two,
        rules: uniqueRules(two),
        getRowId: (row) => row.id,
        duplicate: DUPLICATE,
        validateRows: undefined,
      });
      return reads;
    };
    // Qty has a map of its own, which the SKU is no part of.
    expect(readsAfter({ qty: 2 })).toBe(0);
    expect(readsAfter({ lineId: "L9" })).toBeGreaterThan(0);
  });

  it("flags both cells of a pasted duplicate, blocks the save, and undo clears them", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    await paste([1, 2], "L7");
    expect(flagged()).toEqual(["a.lineId", "b.lineId"]);
    expect(latest.form.errors[0]).toMatchObject({ message: DUPLICATE, source: "validation" });
    expect(cellAt(0, 2).getAttribute("aria-invalid")).toBe("true");
    expect(cellAt(1, 2).getAttribute("aria-invalid")).toBe("true");
    expect((await submit()).status).toBe("blocked");
    expect(onSubmit).not.toHaveBeenCalled();
    act(() => void latest.form.undo());
    expect(flagged()).toEqual([]);
    expect(cellAt(0, 2).getAttribute("aria-invalid")).toBeNull();
    act(() => void latest.form.redo());
    expect(flagged()).toEqual(["a.lineId", "b.lineId"]);
    await edit(1, 2, "L8");
    expect(flagged()).toEqual([]);
  });

  it("allows two IDs under one order and SKU, and one ID under two SKUs", async () => {
    show();
    await edit(1, 3, "5");
    await paste([2, 2], "L7");
    expect(flagged()).toEqual([]);
    // Moving the row to the other SKU makes it a duplicate, through a `within` column.
    await edit(2, 1, "mug");
    expect(flagged()).toEqual(["a.lineId", "c.lineId"]);
    act(() => void latest.form.deleteRows(["a"]));
    expect(flagged()).toEqual([]);
    act(() => void latest.form.undo());
    expect(flagged()).toEqual(["a.lineId", "c.lineId"]);
    act(() => latest.form.reset());
    expect(flagged()).toEqual([]);
  });

  it("leaves duplicates of the original data alone until one of them is touched", async () => {
    const onSubmit = vi.fn();
    const initialData = [...rows, line("d", "cup", "L1")];
    show({ initialData, onSubmit });
    expect(flagged()).toEqual([]);
    await edit(0, 3, "9");
    expect(flagged()).toEqual([]);
    expect((await submit()).status).toBe("submitted");
    // Another cell of a duplicate row is not the unique value.
    await edit(2, 3, "4");
    expect(flagged()).toEqual([]);
    await edit(1, 2, "L7");
    expect(flagged()).toEqual(["a.lineId", "b.lineId"]);
  });

  it("flags an added copy at once, and not empty cells", () => {
    let made = 0;
    show({ createRow: () => line(`new${made++}`, "", "") });
    act(() => void latest.form.addRows(2));
    expect(flagged()).toEqual([]);
    act(() => void latest.form.duplicateRow("a"));
    expect(flagged()).toEqual(["a.lineId", "new2.lineId"]);
  });

  it("compares stored values, takes a message and keeps a cell's own error first", async () => {
    const own: GridColumnDef<Line>[] = [
      {
        id: "sku",
        header: "SKU",
        editable: true,
        unique: { message: "Taken" },
        validate: (value) => (value === "x" ? "Own rule" : null),
      },
    ];
    show({ columns: own });
    await edit(0, 0, "Cup");
    await edit(1, 0, "cup ");
    expect(flagged()).toEqual([]);
    await edit(1, 0, "cup");
    expect(latest.form.errors.map((error) => error.message)).toEqual(["Taken", "Taken"]);
    await paste([0, 0], "x\nx\nx");
    expect(latest.form.errors.map((error) => error.message)).toEqual(Array(3).fill("Own rule"));
  });

  it("stays right over a partial save and new rows", async () => {
    const onSubmit = () => ({
      errors: [{ rowId: "b", columnId: "qty", message: "No" }],
      saved: "others" as const,
    });
    show({ onSubmit });
    await edit(0, 2, "L5");
    await edit(1, 3, "2");
    expect((await submit()).status).toBe("partial");
    await edit(1, 2, "L5");
    expect(flagged()).toEqual(["a.lineId", "b.lineId", "b.qty"]);
    act(() => latest.form.reset([line("x", "mug", "L1"), line("y", "mug", "L2")]));
    expect(flagged()).toEqual([]);
    await edit(1, 2, "L1");
    expect(flagged()).toEqual(["x.lineId", "y.lineId"]);
  });

  it("works as a column of `Grid`, listing each error", async () => {
    render(
      createElement(Grid<Line>, {
        data: rows,
        columns,
        getRowId: (row) => row.id,
        onSubmit: () => undefined,
      }),
    );
    await edit(1, 2, "L7");
    expect(document.querySelectorAll(".gridly-error-list-item")).toHaveLength(2);
  });

  it("names an unknown `within` column", () => {
    expect(() => uniqueRules([{ id: "a", unique: { within: ["nope"] } }])).toThrow(
      'column "a" has unique.within "nope", but no column has that ID',
    );
  });
});

describe("validateRows", () => {
  it("gets the draft rows when the draft differs, and its errors block the save", async () => {
    const validateRows = vi.fn<NonNullable<UseGridFormOptions<Line>["validateRows"]>>(
      (draft, { getRowId, changedRowIds }) =>
        draft.reduce((sum, row) => sum + row.qty, 0) > 5
          ? [
              ...draft.map((row) => ({
                rowId: getRowId(row),
                columnId: "qty",
                message: changedRowIds.has(row.id) ? "Too many (yours)" : "Too many",
              })),
              { rowId: "nobody", columnId: "qty", message: "Ignored" },
              { rowId: "a", columnId: "nothing", message: "Ignored" },
            ]
          : [],
    );
    show({ validateRows });
    expect(validateRows).not.toHaveBeenCalled();
    await edit(0, 3, "9");
    expect(validateRows).toHaveBeenLastCalledWith(latest.form.data, expect.anything());
    expect(latest.form.errors.map((error) => error.message)).toEqual([
      "Too many (yours)",
      "Too many",
      "Too many",
    ]);
    expect((await submit()).status).toBe("blocked");
    act(() => void latest.form.deleteRows(["a"]));
    expect(validateRows.mock.lastCall![0]).toHaveLength(2);
    expect(flagged()).toEqual([]);
  });

  it("does not run again while the rows stay the same", async () => {
    const validateRows = vi.fn(() => []);
    show({ validateRows });
    await edit(0, 3, "2");
    const calls = validateRows.mock.calls.length;
    await submit();
    expect(validateRows.mock.calls.length).toBe(calls);
  });
});

describe("the maps of `unique`", () => {
  type Row = { id: string; a: unknown; b: unknown; c: unknown };
  const cols: GridColumnDef<Row>[] = [
    { id: "a", unique: true },
    { id: "b" },
    { id: "c", unique: { within: ["b"] } },
  ];
  const getRowId = (row: Row) => row.id;
  const VALUES = ["", "x", "y", 1, "1", 2, null, "x;", true];

  /** The flagged cells the plain way: group all rows, keep groups with an edited row. */
  function bruteForce(base: Row[], data: Row[]) {
    const originals = new Map(base.map((row) => [row.id, row]));
    const found: string[] = [];
    for (const [columnId, fields] of [
      ["a", ["a"]],
      ["c", ["b", "c"]],
    ] as const) {
      const groups = new Map<string, Row[]>();
      for (const row of data) {
        const values = fields.map((field) => row[field]);
        if (values.some((value) => value === "" || value === null)) continue;
        const key = JSON.stringify(values);
        groups.set(key, [...(groups.get(key) ?? []), row]);
      }
      for (const group of groups.values()) {
        const edited = group.some((row) => {
          const original = originals.get(row.id);
          return original === undefined || fields.some((field) => original[field] !== row[field]);
        });
        if (group.length > 1 && edited) {
          found.push(...group.map((row) => `${row.id}.${columnId}`));
        }
      }
    }
    return found.sort();
  }

  it.each([1, 5, 23, 41, 97])("agree with brute force (seed %i)", (seed) => {
    let state = seed;
    const pick = (below: number) => {
      state = (state * 48271) % 2147483647;
      return state % below;
    };
    let made = 0;
    const row = (): Row => ({
      id: `r${made++}`,
      a: VALUES[pick(VALUES.length)],
      b: VALUES[pick(3)],
      c: VALUES[pick(VALUES.length)],
    });
    let base = Array.from({ length: 30 }, row);
    let data = base;
    const history: Row[][] = [];
    const checks = new RowChecks<Row>();
    const rules = uniqueRules(cols);
    let draft: Draft<Row> | undefined;
    let seenErrors = 0;

    for (let step = 0; step < 600; step += 1) {
      const action = pick(20);
      if (action < 13 && data.length > 0) {
        // One to three edits before the next look, as several events before a render.
        for (let edits = 1 + pick(action < 2 ? 3 : 1); edits > 0; edits -= 1) {
          history.push(data);
          const cells = Array.from({ length: 1 + pick(4) }, () => ({
            rowId: data[pick(data.length)]!.id,
            columnId: ["a", "b", "c"][pick(3)]!,
            value: VALUES[pick(VALUES.length)],
          }));
          const edited = [
            ...new Map(cells.map((cell) => [`${cell.rowId}.${cell.columnId}`, cell])),
          ];
          data = writeCells(
            rowIndexOf(data, getRowId),
            cols,
            edited.map(([, cell]) => cell),
          )!.nextData;
        }
      } else if (action < 16) data = history.pop() ?? data;
      else if (action === 16) data = [...data, row()];
      else if (action === 17) data = data.filter((_, at) => at !== pick(data.length));
      else if (action === 18) base = data;
      else if (pick(2) === 0) data = base;
      draft = readDraft(
        { base, data, created: new Map() },
        cols,
        getRowId,
        defaultLabels.cells,
        draft,
      );
      const errors = checks.read({
        draft,
        columns: cols,
        rules,
        getRowId,
        duplicate: "dup",
        validateRows: undefined,
      });
      const found = errors.map((error) => `${error.rowId}.${error.columnId}`).sort();
      expect(found, `step ${step}`).toEqual(bruteForce(base, data));
      seenErrors += found.length;
    }
    expect(seenErrors).toBeGreaterThan(100);
  });
});
