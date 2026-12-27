// @vitest-environment jsdom

/**
 * An edit must cost what its rows cost, not what the table holds. Counted here without timing:
 * how often row IDs and row values are read for one edit of a large table.
 */
import { act, cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Grid } from "../components/Grid.js";
import type { GridColumnDef } from "../components/types.js";
import { edit, paste, stubClipboard, latest as productForm } from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { useGridForm, type GridForm } from "./useGridForm.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

const ROWS = 20_000;

type Row = { id: string; name: string; qty: number };

const counts = { ids: 0, reads: 0 };

/** A row whose every read is counted; an edited copy of it is a plain object. */
const counted = (n: number): Row => {
  const values = { id: `r${n}`, name: `name ${n}`, qty: n };
  return Object.defineProperties({} as Row, {
    id: { enumerable: true, get: () => (counts.reads++, values.id) },
    name: { enumerable: true, get: () => (counts.reads++, values.name) },
    qty: { enumerable: true, get: () => (counts.reads++, values.qty) },
  });
};

const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", editable: true },
  { id: "qty", header: "Qty", editable: true, editor: "number" },
];

const getRowId = (row: Row) => {
  counts.ids += 1;
  return row.id;
};

describe("the cost of an edit", () => {
  it(`does not grow with the rows: typing, pasting, undo and redo in ${ROWS} rows`, async () => {
    const rows = Array.from({ length: ROWS }, (_, n) => counted(n));
    const latest = productForm as unknown as { form: GridForm<Row> };
    function Harness() {
      const form = useGridForm<Row>({ initialData: rows, columns, getRowId });
      latest.form = form;
      return createElement(Grid<Row>, form.gridProps);
    }
    render(createElement(Harness));

    const step = async (name: string, run: () => unknown) => {
      counts.ids = 0;
      counts.reads = 0;
      await run();
      expect(counts.ids, `${name}: getRowId calls`).toBeLessThan(20);
      expect(counts.reads, `${name}: row values read`).toBeLessThan(200);
    };
    await step("typing", () => edit(1, 0, "Typed"));
    await step("typing again", () => edit(2, 1, "7"));
    await step("pasting", () => paste([3, 0], "a\t1\nb\t2\nc\t3"));
    await step("undo", () => act(() => void latest.form.undo()));
    await step("redo", () => act(() => void latest.form.redo()));
    expect(latest.form.changes).toHaveLength(8);
    expect(latest.form.data[1]?.name).toBe("Typed");
    expect(latest.form.data[5]?.name).toBe("c");
  }, 60_000);

  it("is the same with a `unique` column, after the one pass of the first edit", async () => {
    let rows: Row[] = [];
    const unique = columns.map((column) =>
      column.id === "name" ? { ...column, unique: true } : column,
    );
    const latest = productForm as unknown as { form: GridForm<Row> };
    const mount = (shown: GridColumnDef<Row>[]) => {
      // New rows: what one mount learned about an array would save the next one the reads.
      rows = Array.from({ length: ROWS }, (_, n) => counted(n));
      function Harness() {
        const form = useGridForm<Row>({ initialData: rows, columns: shown, getRowId });
        latest.form = form;
        return createElement(Grid<Row>, form.gridProps);
      }
      counts.reads = 0;
      render(createElement(Harness));
      return counts.reads;
    };
    // Mounting maps nothing: it reads what it reads without `unique`.
    const plain = mount(columns);
    cleanup();
    expect(mount(unique)).toBe(plain);

    const step = async (name: string, reads: number, run: () => unknown) => {
      counts.ids = 0;
      counts.reads = 0;
      await run();
      expect(counts.ids, `${name}: getRowId calls`).toBeLessThan(20);
      expect(counts.reads, `${name}: row values read`).toBeLessThan(reads);
    };
    await step("first edit", ROWS + 200, () => edit(1, 0, "name 5"));
    expect(latest.form.errors).toHaveLength(2);
    await step("typing", 200, () => edit(2, 0, "name 5"));
    await step("pasting", 200, () => paste([3, 0], "a\t1\nb\t2"));
    await step("undo", 200, () => act(() => void latest.form.undo()));
    await step("redo", 200, () => act(() => void latest.form.redo()));
    expect(latest.form.errors).toHaveLength(3);
  }, 60_000);

  it("is the same when `Grid` runs the form, with its error list", async () => {
    const rows = Array.from({ length: ROWS }, (_, n) => counted(n));
    render(createElement(Grid<Row>, { data: rows, columns, getRowId, onSubmit: () => undefined }));
    counts.ids = 0;
    counts.reads = 0;
    await edit(1, 1, "41");
    await edit(2, 0, "Typed");
    expect(document.querySelector(".gridly-error-list")).not.toBeNull();
    expect(counts.ids, "getRowId calls").toBeLessThan(20);
    expect(counts.reads, "row values read").toBeLessThan(400);
  }, 60_000);
});
