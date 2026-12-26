// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GridDraftOptions } from "../draft/draftStore.js";
import type { GridForm, GridSubmitOutcome, GridSubmitResult } from "../form/useGridForm.js";
import {
  cellAt,
  edit,
  productColumns,
  products,
  stubClipboard,
  type Product,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { Grid, type GridProps } from "./Grid.js";
import type { GridColumnDef } from "./types.js";

const getRowId = (row: Product) => row.id;
beforeAll(stubGridLayout);
beforeEach(() => {
  stubClipboard();
  localStorage.clear();
});
afterEach(cleanup);

let form!: GridForm<Product>;
let next = 0;
interface Props {
  data?: Product[];
  columns?: GridColumnDef<Product>[];
  onSubmit?: () => GridSubmitResult | Promise<GridSubmitResult | void>;
  persistDraft?: GridDraftOptions;
  /** Undefined shows the default bar. */
  renderActions?: undefined;
}
function grid(props: Props = {}) {
  return createElement(Grid<Product>, {
    data: products,
    columns: productColumns,
    getRowId,
    createRow: () => ({ id: `n${++next}`, name: "", qty: 0 }),
    renderActions: (current: GridForm<Product>) => {
      form = current;
      return null;
    },
    ...props,
  } as GridProps<Product>);
}
const run = (action: () => unknown) => act(() => void action());
const leave = () => run(() => window.dispatchEvent(new Event("pagehide")));
const stored = (key = "products") =>
  JSON.parse(localStorage.getItem(`gridly-draft:${key}`) ?? "null");
const copy = (change: (row: Product) => Partial<Product> = () => ({})) =>
  products.map((row) => ({ ...row, ...change(row) }));
const taken = { rowId: "p1", columnId: "name", message: "Name taken" };
const persistDraft = { key: "products" };

/** An `onSubmit` that answers when told to. */
function slowServer() {
  let answer!: (result?: GridSubmitResult) => void;
  const onSubmit = vi.fn(
    () => new Promise<GridSubmitResult | void>((resolve) => (answer = resolve)),
  );
  let outcome!: Promise<GridSubmitOutcome>;
  return {
    onSubmit,
    start: () =>
      act(async () => {
        outcome = form.submit();
        await Promise.resolve();
      }),
    end: (result?: GridSubmitResult) =>
      act(async () => {
        answer(result);
        await outcome;
      }),
  };
}

describe("new `data` around a submit", () => {
  it.each(["during", "after"])("keeps the refused edits when it comes %s", async (when) => {
    const { onSubmit, start, end } = slowServer();
    const view = render(grid({ onSubmit }));
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    run(() => form.insertRow({ after: "p1" }));
    run(() => form.deleteRows(["p3"]));
    const added = form.addedRows[0]!.id;
    await start();
    const fresh = copy((row) => (row.id === "p2" ? { name: "Blueberry", qty: 22 } : { qty: 9 }));
    const inUse = { rowId: "p3", message: "In use" };
    const answer = {
      errors: [taken, inUse, { rowId: added, message: "No" }],
      saved: "others" as const,
    };
    if (when === "during") view.rerender(grid({ onSubmit, data: fresh }));
    await end(answer);
    if (when === "after") view.rerender(grid({ onSubmit, data: fresh }));
    expect(form.changes).toEqual([
      { rowId: "p1", columnId: "name", previous: "Apple", next: "Apricot" },
    ]);
    expect(form.data.map((row) => [row.id, row.qty])).toEqual([
      ["p1", 9],
      [added, 0],
      ["p2", 22],
      ["p3", 9],
    ]);
    expect(form.errors).toMatchObject([taken]);
    // The deletion was made on a row that is another one now.
    expect(form.deletedRows).toEqual([]);
    expect(form.rowErrors).toEqual([{ rowId: added, message: "No" }]);
    expect(form.restoredDraft?.dropped).toEqual([
      { kind: "deleted-row", rowId: "p3", reason: "conflict" },
    ]);
  });

  it("keeps a refused deletion with its error", async () => {
    const onSubmit = () => ({ errors: [{ rowId: "p3", message: "In use" }] });
    const view = render(grid({ onSubmit }));
    run(() => form.deleteRows(["p3"]));
    await act(async () => void (await form.submit()));
    view.rerender(grid({ onSubmit, data: copy() }));
    expect(form.deletedRows).toHaveLength(1);
    expect(form.rowErrors).toEqual([{ rowId: "p3", message: "In use" }]);
    view.rerender(grid({ onSubmit, data: products.slice(0, 2) }));
    expect(form).toMatchObject({ isDirty: false, rowErrors: [], restoredDraft: null });
  });

  it("keeps edits made while everything was saved, and is clean without any", async () => {
    const { onSubmit, start, end } = slowServer();
    const view = render(grid({ onSubmit }));
    await edit(0, 0, "Apricot");
    await start();
    await edit(1, 1, "20");
    const saved = copy((row) => (row.id === "p1" ? { name: "Apricot" } : {}));
    view.rerender(grid({ onSubmit, data: saved }));
    await end();
    expect(form.changes).toEqual([{ rowId: "p2", columnId: "qty", previous: 2, next: 20 }]);
    await start();
    await end();
    expect(form.isDirty).toBe(false);
    // Nothing is left of that submit, so new rows start the form again.
    await edit(0, 0, "Fig");
    view.rerender(grid({ onSubmit, data: copy() }));
    expect(form.isDirty).toBe(false);
  });

  it("reports an edit whose original value changed, and keeps the save message", async () => {
    const onSubmit = () => ({ errors: [taken], saved: "others" as const });
    const view = render(grid({ onSubmit, renderActions: undefined }));
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    await act(async () => void fireEvent.click(screen.getByText("Save changes")));
    await screen.findByText("1 changed cell · 1 row saved, 1 not saved");
    const saved = (name: string) =>
      copy((row) => (row.id === "p2" ? { name: "Blueberry" } : row.id === "p1" ? { name } : {}));
    view.rerender(grid({ onSubmit, renderActions: undefined, data: saved("Apple") }));
    expect(screen.getByText("1 changed cell · 1 row saved, 1 not saved")).toBeTruthy();
    view.rerender(grid({ onSubmit, renderActions: undefined, data: saved("Alien") }));
    expect(screen.getByText(/1 unsaved change could not be restored/)).toBeTruthy();
    expect(cellAt(0, 0).textContent).toBe("Alien");
    view.rerender(grid({ onSubmit, renderActions: undefined, data: saved("Alien") }));
    expect(screen.getByText(/1 unsaved change could not be restored/)).toBeTruthy();
    fireEvent.click(screen.getByText("Discard changes"));
    expect(screen.getByText("No changes")).toBeTruthy();
  });

  it("starts again from new rows without a submit", async () => {
    const view = render(grid());
    await edit(0, 0, "Apricot");
    view.rerender(grid({ data: copy() }));
    expect(form.isDirty).toBe(false);
  });
});

describe("discarding during a submit", () => {
  it("disables the button", async () => {
    const { onSubmit, end } = slowServer();
    render(grid({ onSubmit, renderActions: undefined }));
    await edit(0, 0, "Apricot");
    const discard = screen.getByText<HTMLButtonElement>("Discard changes");
    await act(async () => void fireEvent.click(screen.getByText("Save changes")));
    expect(discard.disabled).toBe(true);
    await end({ errors: [taken] });
    expect(discard.disabled).toBe(false);
  });

  it("makes what was saved the original, and drops what was refused", async () => {
    const { onSubmit, start, end } = slowServer();
    render(grid({ onSubmit }));
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    run(() => form.addRows());
    const added = form.addedRows[0]!.id;
    run(() => form.deleteRows(["p3"]));
    await start();
    run(() => form.reset());
    expect(form.data).toEqual(products);
    await edit(1, 1, "20");
    await end({ errors: [taken], saved: "others", ids: { [added]: "101" } });
    expect(form.data).toEqual([
      products[0],
      { id: "p2", name: "Blueberry", qty: 20 },
      { id: "101", name: "", qty: 0 },
    ]);
    expect(form.changes).toEqual([{ rowId: "p2", columnId: "qty", previous: 2, next: 20 }]);
    expect(form).toMatchObject({ addedRows: [], deletedRows: [], errors: [], rowErrors: [] });
  });

  it("leaves nothing to save after a whole save, and no error after a refused one", async () => {
    const { onSubmit, start, end } = slowServer();
    render(grid({ onSubmit, persistDraft }));
    await edit(0, 0, "Apricot");
    await start();
    run(() => form.reset());
    await end();
    expect(form.isDirty).toBe(false);
    expect(form.data[0]?.name).toBe("Apricot");
    await edit(0, 0, "Fig");
    await start();
    run(() => form.reset());
    await end({ errors: [taken] });
    expect(form).toMatchObject({ isDirty: false, errors: [] });
    expect(form.data[0]?.name).toBe("Apricot");
    leave();
    expect(stored()).toBeNull();
  });

  it("keeps rows of `reset(nextData)`, whatever IDs come back", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { onSubmit, start, end } = slowServer();
    render(grid({ onSubmit }));
    run(() => form.addRows());
    const added = form.addedRows[0]!.id;
    await start();
    const fresh = [{ id: "101", name: "Saved", qty: 1 }];
    run(() => form.reset(fresh));
    await end({ ids: { [added]: "101" } });
    expect(form.data).toEqual(fresh);
    expect(form.isDirty).toBe(false);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("new `data` with persistDraft", () => {
  const show = (props: Props = {}) => render(grid({ persistDraft, ...props }));
  /** Leaves a draft with one changed cell in the storage. */
  async function storeDraft() {
    show();
    await edit(0, 0, "Apricot");
    leave();
    cleanup();
  }

  it("keeps a restored draft when the rows are fetched again", async () => {
    await storeDraft();
    const view = show();
    const savedAt = form.restoredDraft?.savedAt;
    for (const qty of [1, 1, 50])
      view.rerender(grid({ persistDraft, data: copy(() => ({ qty })) }));
    expect(form.changes).toHaveLength(1);
    expect(form.data[0]).toEqual({ id: "p1", name: "Apricot", qty: 50 });
    expect(form.restoredDraft).toMatchObject({ savedAt, cells: 1, dropped: [] });
    expect(stored().cells).toHaveLength(1);
  });

  it("reports a conflict and keeps it in storage until the next edit", async () => {
    await storeDraft();
    const view = show();
    const data = copy(() => ({ name: "Alien" }));
    view.rerender(grid({ persistDraft, data }));
    const dropped = [
      { kind: "cell", rowId: "p1", columnId: "name", value: "Apricot", reason: "conflict" },
    ];
    expect(form.isDirty).toBe(false);
    expect(form.restoredDraft?.dropped).toEqual(dropped);
    leave();
    cleanup();
    show({ data });
    expect(form.restoredDraft?.dropped).toEqual(dropped);
  });

  it("removes the draft once the new rows have all of it", async () => {
    await storeDraft();
    const view = show();
    view.rerender(
      grid({ persistDraft, data: copy((row) => (row.id === "p1" ? { name: "Apricot" } : {})) }),
    );
    expect(form).toMatchObject({ isDirty: false, restoredDraft: null });
    expect(stored()).toBeNull();
  });

  it("keeps an edit that was not written yet, also while the table is empty", async () => {
    const view = show();
    await edit(0, 0, "Apricot");
    view.rerender(grid({ persistDraft, data: [] }));
    expect(form.data).toEqual([]);
    expect(stored().cells).toHaveLength(1);
    view.rerender(grid({ persistDraft, data: copy() }));
    expect(form.changes).toHaveLength(1);
    leave();
    expect(stored().cells).toHaveLength(1);
  });

  it("keeps a waiting draft and a row added meanwhile", async () => {
    await storeDraft();
    let view = show({ data: [] });
    run(() => form.addRows());
    leave();
    expect(stored()).toMatchObject({ cells: [["p1", "name", "Apple", "Apricot"]], added: [{}] });
    view.rerender(grid({ persistDraft, data: copy() }));
    expect(form.changes).toHaveLength(1);
    expect(form.addedRows).toHaveLength(1);
    leave();
    cleanup();
    // The same after a reload in between.
    view = show({ data: [] });
    view.rerender(grid({ persistDraft, data: copy() }));
    expect(form.changes).toHaveLength(1);
    expect(form.addedRows).toHaveLength(1);
  });

  it("does not touch the draft of the form that came after it", async () => {
    const { onSubmit, start, end } = slowServer();
    const first = show({ onSubmit });
    await edit(0, 0, "Apricot");
    await start();
    first.unmount();
    render(createElement(StrictMode, null, grid({ persistDraft })));
    await edit(1, 0, "Later");
    leave();
    expect(stored().cells).toHaveLength(2);
    await end({ errors: [taken], saved: "others" });
    expect(stored().cells).toHaveLength(2);
  });

  it("keeps the drafts of two tables apart when the key changes", async () => {
    const a = { key: "a" };
    const b = { key: "b" };
    const other = [{ id: "p1", name: "Apple", qty: 9 }];
    const view = show({ persistDraft: a });
    await edit(0, 0, "For A");
    view.rerender(grid({ persistDraft: b, data: other }));
    expect(form).toMatchObject({ isDirty: false, canUndo: false });
    await edit(0, 0, "For B");
    // The key alone: these rows are still those of B.
    view.rerender(grid({ persistDraft: a, data: other }));
    await edit(0, 1, "99");
    view.rerender(grid({ persistDraft: a, data: products }));
    expect(form.changes.map((change) => change.next)).toEqual(["For A"]);
    leave();
    expect(stored("a").cells).toEqual([["p1", "name", "Apple", "For A"]]);
    expect(stored("b").cells).toEqual([
      ["p1", "name", "Apple", "For B"],
      ["p1", "qty", 9, 99],
    ]);
  });
});

describe("a stored value the column cannot show", () => {
  it("is dropped, and the rest comes back", () => {
    const columns: GridColumnDef<Product>[] = [
      ...productColumns,
      { id: "note", editable: true, cell: ({ value }) => JSON.stringify(value) },
    ];
    localStorage.setItem(
      "gridly-draft:products",
      JSON.stringify({
        format: 1,
        version: null,
        savedAt: 1,
        cells: [
          ["p1", "name", "Apple", { a: 1 }],
          ["p2", "name", "Banana", [{ a: 1 }]],
          ["p2", "note", { $: "undefined" }, { a: 1 }],
          ["p3", "name", "Cherry", { $: "date", v: 1 }],
          ["p3", "qty", 3, "many"],
        ],
        added: [
          { id: "x", after: null, row: { id: "x", name: { a: 1 }, qty: 1 } },
          { id: "y", after: null, row: { id: "y", name: "Fig", qty: 1 } },
        ],
        deleted: [],
        lost: [],
      }),
    );
    render(grid({ persistDraft, columns }));
    expect(form.changes.map((change) => change.next)).toEqual([{ a: 1 }, "many"]);
    expect(form.addedRows).toHaveLength(1);
    expect(form.restoredDraft?.dropped.map(({ rowId, reason }) => `${rowId} ${reason}`)).toEqual([
      "p1 unreadable",
      "p2 unreadable",
      "p3 unreadable",
      "x unreadable",
    ]);
  });
});
