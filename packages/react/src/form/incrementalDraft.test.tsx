// @vitest-environment jsdom

/**
 * The form works out its draft from the previous one and the rows an edit touched. Here the
 * same random session runs twice, once with that shortcut taken away, and both must say the same.
 */
import { act, cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Grid } from "../components/Grid.js";
import type { GridColumnDef } from "../components/types.js";
import { cellAt, edit, select, stubClipboard } from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { useGridForm, type GridForm, type GridSubmission } from "./useGridForm.js";

const lineage = vi.hoisted(() => ({ off: false, used: 0 }));

vi.mock("../data/rowIndex.js", async (original) => {
  const actual = await original<typeof import("../data/rowIndex.js")>();
  return {
    ...actual,
    changedBetween: (prev: object, next: object) => {
      if (lineage.off) return null;
      const touched = actual.changedBetween(prev, next);
      if (touched !== null && touched.length > 0) lineage.used += 1;
      return touched;
    },
  };
});

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

type Row = { id: string; name: string; start: number; end: number };

const columns: GridColumnDef<Row>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    validate: (value) => (value === "bad" ? "No" : null),
  },
  { id: "start", header: "Start", editable: true, editor: "number" },
  {
    id: "end",
    header: "End",
    editable: true,
    editor: "number",
    validate: (value, row) => (Number(value) < Number((row as Row).start) ? "Too early" : null),
  },
];

const rowsFrom = (prefix: string, count: number): Row[] =>
  Array.from({ length: count }, (_, n) => ({
    id: `${prefix}${n}`,
    name: `name ${n}`,
    start: n,
    end: n + 5,
  }));

const latest: { form: GridForm<Row> } = { form: undefined as never };

function random(seed: number) {
  let state = seed;
  return (below: number) => {
    state = (state * 48271) % 2147483647;
    return state % below;
  };
}

async function session(seed: number, steps: number) {
  const pick = random(seed);
  let created = 0;
  let resets = 0;
  /** The original rows, as far as the test can follow them; null after a partial save. */
  let base: Row[] | null = rowsFrom("r", 12);
  const initialData = base;
  const onSubmit = (submission: GridSubmission<Row>) => {
    const changed = submission.changes[0];
    const verdict = pick(4);
    if (verdict === 0 || changed === undefined) return undefined;
    const errors = [
      { rowId: changed.rowId, columnId: changed.columnId, message: "Server says no" },
    ];
    if (verdict === 1) return { errors };
    if (verdict === 2) return { errors: [{ rowId: changed.rowId, message: "Row refused" }] };
    return { errors, saved: "others" as const };
  };
  function Harness() {
    const form = useGridForm<Row>({
      initialData,
      columns,
      getRowId: (row) => row.id,
      createRow: () => ({ id: `new${created++}`, name: "", start: 0, end: 0 }),
      pasteOverflow: "addRows",
      onSubmit,
    });
    latest.form = form;
    return createElement(Grid<Row>, { ...form.gridProps, height: 900 });
  }
  render(createElement(Harness));

  const snapshots: string[] = [];
  const value = (column: number) =>
    column === 0
      ? ["x", "bad", `name ${pick(12)}`, ""][pick(4)]!
      : [String(pick(12)), String(pick(12) + 5), "abc", ""][pick(4)]!;
  const anyId = () => latest.form.data[pick(latest.form.data.length)]!.id;

  for (let step = 0; step < steps; step += 1) {
    const count = latest.form.data.length;
    const action = count === 0 ? 8 : pick(16);
    let outcome: unknown;
    if (action < 5) {
      const column = pick(3);
      const width = 1 + pick(3 - column);
      const block = Array.from({ length: 1 + pick(3) }, () =>
        Array.from({ length: width }, (_, at) => value(column + at)).join("\t"),
      ).join("\n");
      select([pick(Math.min(count, 15)), column]);
      act(() => {
        cellAt(0, 0)
          .closest(".gridly-grid")!
          .dispatchEvent(
            Object.assign(new Event("paste", { bubbles: true, cancelable: true }), {
              clipboardData: { getData: () => block },
            }),
          );
      });
    } else if (action === 5) {
      const column = pick(3);
      await edit(pick(Math.min(count, 15)), column, column === 0 ? "typed" : String(pick(20)));
    } else if (action === 6 || action === 7) {
      act(() => {
        outcome = action === 6 ? latest.form.undo() : latest.form.redo();
      });
    } else if (action === 8) {
      act(() => {
        outcome = latest.form.addRows(1 + pick(2));
      });
    } else if (action === 9) {
      const id = anyId();
      act(() => {
        outcome =
          pick(2) === 0 ? latest.form.duplicateRow(id) : latest.form.insertRow({ before: id });
      });
    } else if (action === 10) {
      const ids = [anyId(), anyId()];
      act(() => {
        outcome = latest.form.deleteRows(ids);
      });
    } else if (action === 11 && pick(3) === 0) {
      const next = pick(2) === 0 ? undefined : rowsFrom(`s${resets++}-`, 8 + pick(5));
      if (next !== undefined) base = next;
      act(() => latest.form.reset(next));
    } else if (action === 12) {
      const sent = latest.form.data;
      await act(async () => {
        outcome = await latest.form.submit();
      });
      const { status } = outcome as { status: string };
      if (status === "submitted") base = sent;
      else if (status === "partial") base = null;
    } else {
      // Two edits in one event, so that the next draft is two edits away.
      const data = latest.form.data;
      act(() => {
        latest.form.undo();
        latest.form.undo();
        if (data.length > 0 && pick(2) === 0) latest.form.redo();
      });
    }

    const { form } = latest;
    if (base !== null) check(base, form);
    snapshots.push(
      JSON.stringify({
        step,
        action,
        outcome,
        data: form.data,
        changes: form.changes,
        errors: form.errors,
        rowErrors: form.rowErrors,
        addedRows: form.addedRows,
        deletedRows: form.deletedRows,
        isDirty: form.isDirty,
      }),
    );
  }
  cleanup();
  return snapshots;
}

/** Changes and added and deleted rows worked out the plain way. */
function check(base: Row[], form: GridForm<Row>) {
  const originals = new Map(base.map((row) => [row.id, row]));
  const ids = new Set(form.data.map((row) => row.id));
  const changes = form.data.flatMap((row) => {
    const original = originals.get(row.id);
    if (original === undefined) return [];
    return (["name", "start", "end"] as const)
      .filter((field) => !Object.is(original[field], row[field]))
      .map((field) => ({
        rowId: row.id,
        columnId: field,
        previous: original[field],
        next: row[field],
      }));
  });
  expect(form.changes).toEqual(changes);
  expect(form.addedRows).toEqual(form.data.filter((row) => !originals.has(row.id)));
  expect(form.deletedRows).toEqual(base.filter((row) => !ids.has(row.id)));
}

describe("the draft of a form", () => {
  it.each([3, 11, 29, 71])(
    "is the same read from the previous one as read from all rows (seed %i)",
    async (seed) => {
      lineage.off = false;
      lineage.used = 0;
      const shortcut = await session(seed, 70);
      expect(lineage.used).toBeGreaterThan(10);
      lineage.off = true;
      const full = await session(seed, 70);
      expect(shortcut).toEqual(full);
    },
    60_000,
  );
});
