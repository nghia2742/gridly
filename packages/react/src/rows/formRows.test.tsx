// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Grid } from "../components/Grid.js";
import type { GridColumnDef } from "../components/types.js";
import {
  useGridForm,
  type GridSubmission,
  type GridSubmitOutcome,
  type GridSubmitResult,
  type UseGridFormOptions,
} from "../form/useGridForm.js";
import {
  cellAt,
  edit,
  latest,
  paste,
  productColumns,
  products,
  redo,
  showForm,
  stubClipboard,
  typeInto,
  undo,
  type Product,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

type Send = (submission: GridSubmission<Product>) => Promise<void | GridSubmitResult>;

/** A `createRow` that counts its IDs: n1, n2, … */
function counter() {
  let next = 0;
  return () => ({ id: `n${++next}`, name: "", qty: 0 });
}
const required: GridColumnDef<Product>[] = [
  { ...productColumns[0]!, validate: (value) => (value === "" ? "Required" : null) },
  productColumns[1]!,
];
const ids = () => latest.form.data.map((row) => row.id).join(" ");
const run = <T,>(action: () => T): T => {
  let result: T | undefined;
  act(() => {
    result = action();
  });
  return result as T;
};
async function submit(): Promise<GridSubmitOutcome> {
  let outcome: GridSubmitOutcome | undefined;
  await act(async () => {
    outcome = await latest.form.submit();
  });
  return outcome as GridSubmitOutcome;
}
const show = (options: Partial<UseGridFormOptions<Product>> = {}) =>
  showForm({ createRow: counter(), ...options });
const applied = (...rowIds: string[]) => ({ status: "applied", rowIds });

describe("adding and deleting rows", () => {
  it("adds at the end, inserts next to a row and duplicates, each as one undo step", () => {
    show();
    expect(run(() => latest.form.addRows(2))).toEqual(applied("n1", "n2"));
    expect(run(() => latest.form.insertRow({ before: "p1" }))).toEqual(applied("n3"));
    expect(run(() => latest.form.insertRow({ after: "p1" }))).toEqual(applied("n4"));
    expect(run(() => latest.form.duplicateRow("p2"))).toEqual(applied("n5"));
    expect(ids()).toBe("n3 p1 n4 p2 n5 p3 n1 n2");
    expect(latest.form.data[4]).toEqual({ id: "n5", name: "Banana", qty: 2 });
    expect(latest.form.addedRows.map((row) => row.id)).toEqual(["n3", "n4", "n5", "n1", "n2"]);
    expect(latest.form.changes).toEqual([]);
    expect(latest.form.isDirty).toBe(true);
    for (let count = 0; count < 4; count += 1) undo();
    expect(ids()).toBe("p1 p2 p3");
    expect(latest.form.isDirty).toBe(false);
    for (let count = 0; count < 4; count += 1) redo();
    expect(ids()).toBe("n3 p1 n4 p2 n5 p3 n1 n2");
  });

  it("builds calls in one event on each other, also without a grid", async () => {
    const onSubmit = vi.fn<Send>(() => Promise.resolve());
    const createRow = counter();
    function Bare() {
      latest.form = useGridForm({
        initialData: products,
        columns: productColumns,
        getRowId: (row) => row.id,
        createRow,
        onSubmit,
      });
      return null;
    }
    render(createElement(Bare));
    await act(async () => {
      latest.form.addRows();
      latest.form.addRows();
      latest.form.deleteRows(["p1", "n1"]);
      await latest.form.submit();
    });
    expect(ids()).toBe("p2 p3 n2");
    expect(onSubmit.mock.calls[0]?.[0].addedRows.map((row) => row.id)).toEqual(["n2"]);
  });

  it("leaves no trace of a row that was added and deleted", async () => {
    const onSubmit = vi.fn<Send>();
    show({ onSubmit, columns: required });
    run(() => latest.form.addRows());
    expect(latest.form.addedRows).toHaveLength(1);
    run(() => latest.form.deleteRows(["n1"]));
    expect(latest.form).toMatchObject({ isDirty: false, errors: [], addedRows: [] });
    expect(latest.form.deletedRows).toEqual([]);
    expect(await submit()).toEqual({ status: "unchanged" });
  });

  it("deletes without createRow, but adds nothing then", () => {
    showForm();
    expect(run(() => latest.form.deleteRows(["p2", "p2", "gone"]))).toEqual(applied("p2"));
    expect(ids()).toBe("p1 p3");
    expect(latest.form.deletedRows).toEqual([products[1]]);
    const refused = { status: "rejected", reason: "no-create-row" };
    expect(run(() => latest.form.addRows())).toEqual(refused);
    expect(run(() => latest.form.insertRow({ before: "p1" }))).toEqual(refused);
    expect(run(() => latest.form.duplicateRow("p1"))).toEqual(refused);
    expect(ids()).toBe("p1 p3");
  });

  it("stops the errors of a deleted row from blocking, until undo brings them back", async () => {
    const onSubmit = vi.fn<Send>(() => Promise.resolve());
    show({ onSubmit });
    await paste([1, 1], "abc");
    expect((await submit()).status).toBe("blocked");
    run(() => latest.form.deleteRows(["p2"]));
    expect(latest.form.errors).toEqual([]);
    undo();
    expect(ids()).toBe("p1 p2 p3");
    expect(latest.form.errors).toMatchObject([{ rowId: "p2", columnId: "qty" }]);
    run(() => latest.form.deleteRows(["p2"]));
    expect(await submit()).toEqual({ status: "submitted" });
    // The row as it was in the original data, not as edited.
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      changes: [],
      changedRows: [],
      deletedRows: [products[1]],
    });
  });

  it("refuses unusable IDs and changes nothing", () => {
    const reject = (createRow: () => Product) => {
      const view = show({ createRow });
      const outcome = run(() => latest.form.addRows(2));
      expect(ids()).toBe("p1 p2 p3");
      expect(latest.form.canUndo).toBe(false);
      view.unmount();
      return outcome;
    };
    expect(reject(() => ({ id: "p1", name: "", qty: 0 }))).toMatchObject({
      reason: "duplicate-id",
    });
    expect(reject(() => ({ id: "same", name: "", qty: 0 }))).toMatchObject({
      reason: "duplicate-id",
    });
    expect(reject(() => ({ id: "", name: "", qty: 0 }))).toMatchObject({ reason: "invalid-id" });
    show();
    expect(run(() => latest.form.insertRow({ after: "gone" }))).toMatchObject({
      reason: "unknown-row",
    });
    expect(run(() => latest.form.duplicateRow("gone"))).toMatchObject({ reason: "unknown-row" });
    expect(run(() => latest.form.deleteRows(["gone"]))).toMatchObject({ reason: "unknown-row" });
    expect(run(() => latest.form.addRows(0))).toEqual(applied());
  });

  it("does not reuse the ID of a deleted row", () => {
    show({ createRow: () => ({ id: "p1", name: "", qty: 0 }) });
    run(() => latest.form.deleteRows(["p1"]));
    expect(run(() => latest.form.addRows())).toMatchObject({ reason: "duplicate-id" });
  });

  it("refuses to move rows whose ID is their position", () => {
    showForm({ getRowId: (_, index) => String(index) });
    expect(run(() => latest.form.deleteRows(["0"]))).toMatchObject({ reason: "unstable-id" });
    expect(latest.form.data).toBe(products);
  });

  it("writes the ID of a copy to the field that holds it, or through setRowId", () => {
    type Part = { sku: number; name: string; key: { id: string } };
    const parts: Part[] = [{ sku: 1, name: "Bolt", key: { id: "a" } }];
    let form!: ReturnType<typeof useGridForm<Part>>;
    const mount = (options: Pick<UseGridFormOptions<Part>, "getRowId" | "setRowId">) => {
      function Bare() {
        form = useGridForm<Part>({
          initialData: parts,
          columns: [{ id: "name", editable: true }],
          createRow: () => ({ sku: 2, name: "", key: { id: "b" } }),
          ...options,
        });
        return null;
      }
      render(createElement(Bare));
    };
    mount({ getRowId: (row) => `S${row.sku}` });
    run(() => form.duplicateRow("S1"));
    expect(form.data[1]).toEqual({ sku: 2, name: "Bolt", key: { id: "a" } });
    mount({
      getRowId: (row) => row.key.id,
      setRowId: (row, id) => ({ ...row, key: { id } }),
    });
    run(() => form.duplicateRow("a"));
    expect(form.data[1]).toEqual({ sku: 1, name: "Bolt", key: { id: "b" } });
  });
});

describe("validation of added rows", () => {
  it("shows no error in a new row until a submit, and none by default rules", async () => {
    const columns: GridColumnDef<Product>[] = [...required, { id: "note", editor: "number" }];
    show({ columns, onSubmit: vi.fn<Send>() });
    run(() => latest.form.addRows());
    expect(latest.form.errors).toEqual([]);
    const missing = { rowId: "n1", columnId: "name", message: "Required", source: "validation" };
    expect(await submit()).toEqual({ status: "blocked", errors: [missing] });
    expect(latest.form.errors).toEqual([missing]);
    // A row added after that submit starts without errors again.
    run(() => latest.form.addRows());
    expect(latest.form.errors).toEqual([missing]);
    run(() => latest.form.reset());
    run(() => latest.form.addRows());
    expect(latest.form.errors).toEqual([]);
  });

  it("knows the kind of a cell from the created row, also in a copy", async () => {
    show();
    run(() => latest.form.addRows());
    await paste([3, 1], "abc");
    expect(latest.form.errors).toMatchObject([{ rowId: "n1", message: "Invalid number" }]);
    run(() => latest.form.duplicateRow("n1"));
    expect(latest.form.errors.map((error) => error.rowId)).toEqual(["n1", "n2"]);
  });

  it("runs validateAsync on added rows", async () => {
    const validateAsync = vi.fn((cells: { rowId: string }[]) =>
      Promise.resolve(cells.map((cell) => (cell.rowId === "n1" ? "Taken" : null))),
    );
    show({ columns: [{ ...productColumns[0]!, validateAsync }], onSubmit: vi.fn<Send>() });
    run(() => latest.form.addRows());
    expect(await submit()).toMatchObject({
      status: "blocked",
      errors: [{ rowId: "n1", message: "Taken", source: "async" }],
    });
  });

  it("puts server errors on added rows", async () => {
    show({
      onSubmit: () =>
        Promise.resolve({ errors: [{ rowId: "n1", columnId: "name", message: "Exists" }] }),
    });
    run(() => latest.form.addRows());
    expect((await submit()).status).toBe("rejected");
    expect(cellAt(3, 0).getAttribute("aria-invalid")).toBe("true");
    await edit(3, 0, "Other");
    expect(latest.form.errors).toEqual([]);
  });
});

describe("submitting rows", () => {
  it("gives added rows their real IDs, keeping edits, focus and undo", async () => {
    let answer: (result: GridSubmitResult) => void = () => undefined;
    const onSubmit = vi.fn<Send>(() => new Promise((resolve) => (answer = resolve)));
    show({ onSubmit });
    run(() => latest.form.addRows(2));
    await edit(3, 0, "Fig");
    let outcome: Promise<GridSubmitOutcome> | undefined;
    await act(async () => {
      outcome = latest.form.submit();
      await Promise.resolve();
    });
    // Meanwhile: one new row is edited, and an editor is open in the other.
    await edit(3, 1, "7");
    const input = typeInto(4, 0, "Gra");
    await act(async () => {
      answer({ ids: { n1: "101", n2: "102" } });
      await outcome;
    });
    expect(ids()).toBe("p1 p2 p3 101 102");
    expect(document.querySelector(".gridly-editor-input")).toBe(input);
    expect(input.value).toBe("Gra");
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(document.querySelector(".gridly-editor-input")).toBeNull());
    expect(latest.form.addedRows).toEqual([]);
    expect(latest.form.changes).toEqual([
      { rowId: "101", columnId: "qty", previous: 0, next: 7 },
      { rowId: "102", columnId: "name", previous: "", next: "Gra" },
    ]);
    undo();
    undo();
    expect(latest.form.isDirty).toBe(false);
    undo();
    expect(latest.form.data[3]).toEqual({ id: "101", name: "", qty: 0 });
    undo();
    // The rows are saved now, so taking them back deletes them.
    expect(latest.form.deletedRows.map((row) => row.id)).toEqual(["101", "102"]);
  });

  it("reports an ID it cannot use and keeps the row", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    show({ onSubmit: () => Promise.resolve({ ids: { n1: "p1", gone: "5" } }) });
    run(() => latest.form.addRows());
    expect(await submit()).toEqual({ status: "submitted" });
    expect(ids()).toBe("p1 p2 p3 n1");
    expect(error).toHaveBeenCalledTimes(2);
    error.mockRestore();
  });

  it("can undo a deletion that was submitted: the row counts as added", async () => {
    show({ onSubmit: () => Promise.resolve() });
    run(() => latest.form.deleteRows(["p2"]));
    await submit();
    expect(latest.form.isDirty).toBe(false);
    // Nothing in the grid has the focus, and undo leaves it so.
    expect(run(() => latest.form.undo())).toEqual({ status: "applied" });
    expect(document.activeElement).toBe(document.body);
    expect(ids()).toBe("p1 p2 p3");
    expect(latest.form.addedRows).toEqual([products[1]]);
    await paste([1, 1], "abc");
    expect(latest.form.errors).toHaveLength(1);
  });

  it("runs the exit journey", async () => {
    const onSubmit = vi.fn<Send>(() => Promise.resolve());
    show({ onSubmit, columns: required });
    run(() => latest.form.insertRow({ before: "p2" }));
    run(() => latest.form.insertRow({ after: "n1" }));
    expect(ids()).toBe("p1 n1 n2 p2 p3");
    await paste([1, 0], "Fig\t5\nGrape\tabc\nBlueberry\t20");
    expect(latest.form.errors).toMatchObject([{ rowId: "n2", columnId: "qty" }]);
    expect((await submit()).status).toBe("blocked");
    await edit(2, 1, "6");
    expect(latest.form.errors).toEqual([]);
    run(() => latest.form.deleteRows(["n1", "p3"]));
    expect(ids()).toBe("p1 n2 p2");
    undo();
    expect(ids()).toBe("p1 n1 n2 p2 p3");
    run(() => latest.form.deleteRows(["p1"]));
    expect(await submit()).toEqual({ status: "submitted" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({
      data: latest.form.data,
      changes: [
        { rowId: "p2", columnId: "name", previous: "Banana", next: "Blueberry" },
        { rowId: "p2", columnId: "qty", previous: 2, next: 20 },
      ],
      changedRows: [{ id: "p2", name: "Blueberry", qty: 20 }],
      addedRows: [
        { id: "n1", name: "Fig", qty: 5 },
        { id: "n2", name: "Grape", qty: 6 },
      ],
      deletedRows: [products[0]],
    });
    expect(latest.form.isDirty).toBe(false);
  });
});

describe("focus", () => {
  const focused = () => {
    const row = document.activeElement?.closest("tr");
    return [Number(row?.dataset.index), (document.activeElement as HTMLTableCellElement).cellIndex];
  };

  it("goes to the first cell of a new row, also far below the view", () => {
    const many = Array.from({ length: 1000 }, (_, i) => ({
      id: `r${i}`,
      name: `Row ${i}`,
      qty: i,
    }));
    show({ initialData: many });
    run(() => latest.form.addRows(2));
    expect(focused()).toEqual([1000, 0]);
    expect(cellAt(1000, 0).getAttribute("aria-current")).toBe("true");
    expect(cellAt(1000, 0).getAttribute("aria-selected")).toBe("true");
    expect((document.querySelector(".gridly-grid") as HTMLElement).scrollTop).toBeGreaterThan(
      30000,
    );
  });

  it("goes to the neighbouring row after a delete, and back with undo", () => {
    show();
    fireEvent.mouseDown(cellAt(1, 1));
    run(() => latest.form.deleteRows(["p2"]));
    expect(focused()).toEqual([1, 1]);
    expect(cellAt(1, 0).textContent).toBe("Cherry");
    run(() => latest.form.deleteRows(["p3"]));
    expect(focused()).toEqual([0, 1]);
    undo();
    expect(focused()).toEqual([1, 1]);
  });

  it("stays where it is when another row is deleted", () => {
    show();
    fireEvent.mouseDown(cellAt(0, 1));
    run(() => latest.form.deleteRows(["p3"]));
    expect(focused()).toEqual([0, 1]);
  });
});

describe("Grid with createRow", () => {
  it("takes createRow and pasteOverflow, and counts rows in the summary", () => {
    let form: (typeof latest)["form"] | undefined;
    render(
      createElement(Grid<Product>, {
        data: products,
        columns: [
          ...productColumns,
          {
            id: "actions",
            cell: ({ rowId }) =>
              createElement("button", { onClick: () => form?.deleteRows([rowId]) }, "Remove"),
          },
        ],
        getRowId: (row) => row.id,
        createRow: counter(),
        renderActions: (current) => {
          form = current;
          return null;
        },
      }),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Remove" })[1]!);
    expect(form?.data).toHaveLength(2);
    cleanup();

    render(
      createElement(Grid<Product>, {
        data: products,
        columns: productColumns,
        getRowId: (row) => row.id,
        createRow: counter(),
        pasteOverflow: "addRows",
        labels: { rows: { deleted: (count) => `${count} weg` } },
      }),
    );
    fireEvent.mouseDown(cellAt(2, 0));
    fireEvent.paste(cellAt(2, 0), { clipboardData: { getData: () => "A\nB\nC" } });
    fireEvent.contextMenu(cellAt(0, 0));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete row" }));
    expect(document.querySelector(".gridly-form-summary")?.textContent).toBe(
      "1 changed cell · 2 added rows · 1 weg",
    );
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(document.querySelector(".gridly-form-summary")?.textContent).toBe("No changes");
  });
});
