// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GridColumnDef } from "../components/types.js";
import {
  cellAt,
  edit,
  latest,
  paste,
  productColumns,
  products,
  showForm,
  stubClipboard,
  undo,
  type Product,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { useGridForm, type GridSubmission, type UseGridFormOptions } from "./useGridForm.js";

beforeAll(stubGridLayout);
beforeEach(() => {
  stubClipboard();
  localStorage.clear();
});
afterEach(cleanup);

/** Runs a form call inside `act` and returns what it returned. */
function run<T>(call: () => T): T {
  let result: T | undefined;
  act(() => {
    result = call();
  });
  return result as T;
}

let made = 0;
const createRow = () => ({ id: `n${++made}`, name: "", qty: 0 });
beforeEach(() => (made = 0));

const show = (options: Partial<UseGridFormOptions<Product>> = {}) =>
  showForm({ createRow, ...options }, { toolbar: true });
const ids = () => latest.form.data.map((row) => row.id).join(" ");
const counts = () => [
  latest.form.changes.length,
  latest.form.addedRows.length,
  latest.form.deletedRows.length,
];
const pressDiscard = () => fireEvent.click(screen.getByRole("button", { name: "Discard" }));
const button = (name: string) => screen.getByRole("button", { name });

const letters: Product[] = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id, index) => ({
  id,
  name: id.toUpperCase(),
  qty: index,
}));

describe("Discard as one undo step", () => {
  it("brings all changes back with one undo, and redo discards them again", async () => {
    show();
    await edit(0, 0, "Apricot");
    await edit(0, 1, "10");
    await edit(2, 1, "30");
    run(() => latest.form.addRows());
    run(() => latest.form.deleteRows(["p2"]));
    const draft = latest.form.data;
    const before = counts();
    expect(before).toEqual([3, 1, 1]);

    pressDiscard();
    expect(latest.form.data).toBe(products);
    expect(latest.form.isDirty).toBe(false);
    expect(latest.form.canRedo).toBe(false);
    expect(button("Undo").getAttribute("aria-disabled")).toBeNull();

    fireEvent.click(button("Undo"));
    expect(latest.form.data).toEqual(draft);
    expect(counts()).toEqual(before);
    expect(latest.form.errors).toEqual([]);

    fireEvent.click(button("Redo"));
    expect(latest.form.data).toEqual(products);
    expect(latest.form.isDirty).toBe(false);

    // Back again, and then through the older steps one by one.
    run(() => latest.form.undo());
    run(() => latest.form.undo());
    expect(ids()).toBe("p1 p2 p3 n1");
    run(() => latest.form.undo());
    expect(ids()).toBe("p1 p2 p3");
    run(() => latest.form.undo());
    run(() => latest.form.undo());
    run(() => latest.form.undo());
    expect(latest.form.data).toEqual(products);
    expect(latest.form.canUndo).toBe(false);
  });

  it("undoes with Ctrl+Z, also while the focus is still on the toolbar", async () => {
    show();
    await edit(0, 0, "Apricot");
    pressDiscard();
    expect(document.activeElement).toBe(button("Save"));
    undo();
    expect(latest.form.data[0]?.name).toBe("Apricot");
    fireEvent.keyDown(button("Save"), { key: "y", ctrlKey: true });
    expect(latest.form.data).toEqual(products);
    fireEvent.mouseDown(cellAt(0, 0));
    undo();
    expect(latest.form.data[0]?.name).toBe("Apricot");
  });

  it("keeps the exact order of rows added and deleted at the ends and side by side", () => {
    show({ initialData: letters });
    run(() => latest.form.deleteRows(["a", "d", "e", "h"]));
    run(() => latest.form.insertRow({ before: "b" }));
    run(() => latest.form.insertRow({ before: "n1" }));
    run(() => latest.form.insertRow({ after: "c" }));
    run(() => latest.form.insertRow({ after: "n3" }));
    run(() => latest.form.addRows(2));
    run(() => latest.form.insertRow({ after: "f" }));
    const draft = latest.form.data;
    expect(ids()).toBe("n2 n1 b c n3 n4 f n7 g n5 n6");

    for (let round = 0; round < 2; round += 1) {
      run(() => latest.form.reset());
      expect(latest.form.data).toBe(letters);
      run(() => latest.form.undo());
      expect(latest.form.data).toEqual(draft);
      run(() => latest.form.redo());
      expect(latest.form.data).toEqual(letters);
      run(() => latest.form.undo());
    }
  });

  it("keeps the order when every original row was replaced", () => {
    show();
    run(() => latest.form.addRows(2));
    run(() => latest.form.deleteRows(["p1", "p2", "p3"]));
    run(() => latest.form.reset());
    run(() => latest.form.undo());
    expect(ids()).toBe("n1 n2");
    run(() => latest.form.redo());
    expect(ids()).toBe("p1 p2 p3");
  });

  it("records nothing when there is nothing to drop, and keeps redo", async () => {
    show();
    run(() => latest.form.reset());
    expect(latest.form.canUndo).toBe(false);
    await edit(0, 0, "Apricot");
    run(() => latest.form.undo());
    run(() => latest.form.reset());
    expect(latest.form.canUndo).toBe(false);
    expect(latest.form.canRedo).toBe(true);
  });

  it("records no step for new original rows", async () => {
    show();
    await edit(0, 0, "Apricot");
    run(() => latest.form.reset(products.map((row) => ({ ...row }))));
    // Only the edit is there, and it has nothing left to undo.
    expect(run(() => latest.form.undo())).toEqual({ status: "empty" });
  });

  it("records no step while a submit runs", async () => {
    let answer: () => void = () => undefined;
    show({ onSubmit: () => new Promise<void>((resolve) => (answer = resolve)) });
    await edit(0, 0, "Apricot");
    let outcome: Promise<unknown> = Promise.resolve();
    await act(async () => {
      outcome = latest.form.submit();
      await Promise.resolve();
    });
    run(() => latest.form.reset());
    await act(async () => {
      answer();
      await outcome;
    });
    expect(latest.form.data[0]?.name).toBe("Apricot");
    expect(latest.form.isDirty).toBe(false);
    run(() => latest.form.undo());
    expect(latest.form.data[0]?.name).toBe("Apple");
    expect(latest.form.canUndo).toBe(false);
  });

  it("does not mark the untouched cells of an added row that comes back", () => {
    const columns: GridColumnDef<Product>[] = [
      { ...productColumns[0]!, validate: (value) => (value === "" ? "Required" : null) },
      productColumns[1]!,
    ];
    show({ columns });
    run(() => latest.form.addRows());
    run(() => latest.form.reset());
    run(() => latest.form.undo());
    expect(latest.form.addedRows).toHaveLength(1);
    expect(latest.form.errors).toEqual([]);
  });

  it("compares values as the column's type does", async () => {
    type Tagged = Product & { tags: string[] };
    const rows: Tagged[] = [{ id: "t1", name: "One", qty: 1, tags: ["a", "b"] }];
    const columns = [
      ...productColumns,
      { id: "tags", editable: true, editor: "multiselect", options: ["a", "b"] },
    ] as GridColumnDef<Product>[];
    show({ initialData: rows, columns });
    // The same choices in another order are no change, so only the name is one.
    await paste([0, 2], "b, a");
    await edit(0, 0, "Two");
    run(() => latest.form.reset());
    expect(run(() => latest.form.undo())).toEqual({ status: "applied" });
    expect(latest.form.changes).toMatchObject([{ columnId: "name", next: "Two" }]);
    run(() => latest.form.undo());
    expect(latest.form.isDirty).toBe(false);
  });

  it("works with lists, and with a duplicate of a row", async () => {
    type Tagged = { id: string; name: string; tags: string[] };
    const rows: Tagged[] = [{ id: "t1", name: "One", tags: ["a"] }];
    let form!: ReturnType<typeof useGridForm<Tagged>>;
    function Bare() {
      form = useGridForm<Tagged>({
        initialData: rows,
        columns: [
          { id: "name", editable: true },
          { id: "tags", editable: true, editor: "multiselect", options: ["a", "b"] },
        ],
        getRowId: (row) => row.id,
        createRow: () => ({ id: "t2", name: "", tags: [] }),
      });
      return null;
    }
    render(createElement(Bare));
    run(() => form.duplicateRow("t1"));
    // What the grid's editor would do.
    run(() => form.gridProps.onDataChange([{ ...form.data[0]!, tags: ["a", "b"] }, form.data[1]!]));
    const draft = form.data;
    run(() => form.reset());
    expect(form.data).toBe(rows);
    // No grid shows the form, so the step waits.
    expect(form.canUndo).toBe(true);
    expect(run(() => form.undo())).toEqual({ status: "unmounted" });
    expect(draft.map((row) => row.id)).toEqual(["t1", "t2"]);
  });

  it("brings back lists and a duplicated row in the grid", async () => {
    type Tagged = Product & { tags: string[] };
    const rows: Tagged[] = [{ id: "t1", name: "One", qty: 1, tags: ["a"] }];
    const columns = [
      ...productColumns,
      { id: "tags", editable: true, editor: "multiselect", options: ["a", "b"] },
    ] as GridColumnDef<Product>[];
    show({
      initialData: rows,
      columns,
      createRow: () => ({ id: "t2", name: "", qty: 0, tags: [] }) as Product,
    });
    await paste([0, 2], "a, b");
    run(() => latest.form.duplicateRow("t1"));
    const draft = latest.form.data;
    run(() => latest.form.reset());
    expect(latest.form.data).toBe(rows);
    expect(run(() => latest.form.undo())).toEqual({ status: "applied" });
    expect(latest.form.data).toEqual(draft);
    expect(counts()).toEqual([1, 1, 0]);
  });

  it("counts as one step of the history limit", () => {
    show();
    for (let index = 0; index < 100; index += 1) run(() => latest.form.addRows());
    run(() => latest.form.reset());
    run(() => latest.form.undo());
    expect(latest.form.addedRows).toHaveLength(100);
    for (let index = 0; index < 99; index += 1) run(() => latest.form.undo());
    // The oldest step made room for the discard.
    expect(latest.form.canUndo).toBe(false);
    expect(latest.form.addedRows).toHaveLength(1);
  });

  it("goes back through two discards", async () => {
    show();
    await edit(0, 0, "Apricot");
    run(() => latest.form.reset());
    await edit(1, 0, "Berry");
    run(() => latest.form.reset());
    const names = () =>
      latest.form.data
        .map((row) => row.name)
        .slice(0, 2)
        .join(" ");
    const seen = [];
    while (latest.form.canUndo) {
      run(() => latest.form.undo());
      seen.push(names());
    }
    expect(seen).toEqual(["Apple Berry", "Apple Banana", "Apricot Banana", "Apple Banana"]);
  });

  it("submits the right changes after an undo", async () => {
    const onSubmit = vi.fn<(submission: GridSubmission<Product>) => void>();
    show({ onSubmit });
    await edit(0, 0, "Apricot");
    run(() => latest.form.addRows());
    run(() => latest.form.deleteRows(["p2"]));
    run(() => latest.form.reset());
    run(() => latest.form.undo());
    await act(() => latest.form.submit());
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      changes: [{ rowId: "p1", columnId: "name", previous: "Apple", next: "Apricot" }],
      addedRows: [{ id: "n1" }],
      deletedRows: [products[1]],
    });
  });

  it("goes back to the saved rows after a save", async () => {
    show({ onSubmit: () => undefined });
    await edit(0, 0, "Apricot");
    run(() => latest.form.addRows());
    await act(() => latest.form.submit());
    const saved = latest.form.data;
    await edit(1, 0, "Berry");
    run(() => latest.form.deleteRows(["p1"]));
    run(() => latest.form.reset());
    expect(latest.form.data).toBe(saved);
    run(() => latest.form.undo());
    expect(ids()).toBe("p2 p3 n1");
    expect(latest.form.data[0]?.name).toBe("Berry");
    expect(counts()).toEqual([1, 0, 1]);
  });

  it("keeps the sorted place of rows that a redo brings back", async () => {
    showForm({ createRow }, { toolbar: true, defaultSorting: [{ id: "name", desc: false }] });
    run(() => latest.form.deleteRows(["p1"]));
    run(() => latest.form.reset());
    run(() => latest.form.undo());
    run(() => latest.form.redo());
    expect(cellAt(0, 0).textContent).toBe("Apple");
    expect(cellAt(1, 0).textContent).toBe("Banana");
  });
});

describe("Discard with persistDraft", () => {
  const NAME = "gridly-draft:products";
  const options = { persistDraft: { key: "products" } };
  const leave = () => run(() => window.dispatchEvent(new Event("pagehide")));

  it("clears the stored draft, stores it again on undo, and restores it after a reload", async () => {
    show(options);
    await edit(0, 0, "Apricot");
    run(() => latest.form.addRows());
    run(() => latest.form.deleteRows(["p2"]));
    const draft = latest.form.data;
    leave();
    expect(localStorage.getItem(NAME)).not.toBeNull();

    pressDiscard();
    expect(localStorage.getItem(NAME)).toBeNull();
    run(() => latest.form.undo());
    leave();
    expect(localStorage.getItem(NAME)).toContain("Apricot");

    cleanup();
    show(options);
    expect(latest.form.data).toEqual(draft);
    expect(counts()).toEqual([1, 1, 1]);
    // A restored draft has no history of its own, but dropping it can be taken back.
    expect(latest.form.canUndo).toBe(false);
    pressDiscard();
    expect(localStorage.getItem(NAME)).toBeNull();
    run(() => latest.form.undo());
    expect(latest.form.data).toEqual(draft);
  });

  it("can be taken back for rows that were restored into an empty table", () => {
    show({ ...options, initialData: [] });
    run(() => latest.form.addRows(2));
    const draft = latest.form.data;
    leave();
    cleanup();
    show({ ...options, initialData: [] });
    expect(latest.form.data).toEqual(draft);

    pressDiscard();
    expect(latest.form.data).toEqual([]);
    expect(localStorage.getItem(NAME)).toBeNull();
    expect(latest.form.canUndo).toBe(true);
    run(() => latest.form.undo());
    expect(latest.form.data).toEqual(draft);
    expect(counts()).toEqual([0, 2, 0]);
    leave();
    expect(localStorage.getItem(NAME)).not.toBeNull();
  });

  it("records no step while stored changes still wait for their rows", async () => {
    show(options);
    await edit(0, 0, "Apricot");
    leave();
    cleanup();
    show({ ...options, initialData: [] });
    run(() => latest.form.addRows());
    pressDiscard();
    // Only the step of the added row is left, which no longer fits.
    run(() => latest.form.undo());
    expect(latest.form.data).toEqual([]);
  });
});
