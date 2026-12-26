// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement, StrictMode, useEffect, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Grid, type GridProps } from "../components/Grid.js";
import { useGridForm, type UseGridFormOptions } from "../form/useGridForm.js";
import {
  edit,
  latest,
  productColumns,
  products,
  showForm,
  stubClipboard,
  type Product,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

const NAME = "gridly-draft:products";
const persistDraft = { key: "products" };
const getRowId = (row: Product) => row.id;

beforeAll(stubGridLayout);
beforeEach(() => {
  stubClipboard();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const run = (action: () => unknown) => act(() => void action());
const leave = () => run(() => window.dispatchEvent(new Event("pagehide")));
const ids = () => latest.form.data.map((row) => row.id).join(" ");
const stored = () => JSON.parse(localStorage.getItem(NAME) ?? "null");
function show(options: Partial<UseGridFormOptions<Product>> = {}) {
  let next = 0;
  const createRow = () => ({ id: `n${Date.now()}-${++next}`, name: "", qty: 0 });
  return showForm({ persistDraft, createRow, ...options });
}
/** Leaves the page and opens it again. */
function reload(options: Partial<UseGridFormOptions<Product>> = {}) {
  leave();
  cleanup();
  return show(options);
}

describe("persistDraft", () => {
  it("brings changed, added and deleted rows back, and stores only those", async () => {
    show();
    await edit(0, 0, "Apricot");
    run(() => latest.form.insertRow({ after: "p1" }));
    run(() => latest.form.insertRow({ before: "p1" }));
    run(() => latest.form.deleteRows(["p2"]));
    await edit(0, 0, "Fig");
    const before = latest.form.data;
    leave();
    expect(stored()).toMatchObject({
      cells: [["p1", "name", "Apple", "Apricot"]],
      added: [{ row: { name: "Fig" }, created: { name: "" } }, { after: "p1" }],
      deleted: [["p2", expect.any(String)]],
    });
    expect(localStorage.getItem(NAME)).not.toContain("Cherry");
    reload();
    expect(latest.form.data).toEqual(before);
    expect(latest.form.restoredDraft).toMatchObject({
      cells: 1,
      addedRows: 2,
      deletedRows: 1,
      dropped: [],
      savedAt: expect.any(Date),
    });
    expect(latest.form.canUndo).toBe(false);
  });

  it("does not write over data that changed on the server", async () => {
    show();
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    await edit(1, 1, "20");
    run(() => latest.form.deleteRows(["p3"]));
    reload({
      initialData: [
        { id: "p1", name: "Alien", qty: 1 },
        { id: "p2", name: "Blueberry", qty: 2 },
        { id: "p3", name: "Cherry", qty: 33 },
      ],
    });
    // "Blueberry" is saved by now: neither restored nor dropped.
    expect(latest.form.changes).toEqual([{ rowId: "p2", columnId: "qty", previous: 2, next: 20 }]);
    expect(latest.form.restoredDraft).toMatchObject({
      cells: 1,
      deletedRows: 0,
      dropped: [
        { kind: "cell", rowId: "p1", columnId: "name", value: "Apricot", reason: "conflict" },
        { kind: "deleted-row", rowId: "p3", reason: "conflict" },
      ],
    });
  });

  it("reports rows and columns that are gone, and an ID that is in use", async () => {
    show({ createRow: () => ({ id: "x1", name: "Mine", qty: 0 }) });
    await edit(0, 0, "Apricot");
    await edit(1, 1, "20");
    run(() => latest.form.addRows());
    const now = {
      initialData: [products[1]!, { id: "x1", name: "Theirs", qty: 0 }],
      columns: [productColumns[0]!],
    };
    reload(now);
    expect(latest.form.isDirty).toBe(false);
    expect(latest.form.restoredDraft?.dropped.map(({ kind, reason }) => [kind, reason])).toEqual([
      ["cell", "missing"],
      ["cell", "missing"],
      ["added-row", "conflict"],
    ]);
    // Nobody edited, so another reload reports the same.
    reload(now);
    expect(latest.form.restoredDraft?.dropped).toHaveLength(3);
    run(() => latest.form.reset());
    expect(latest.form.restoredDraft).toBeNull();
    expect(stored()).toBeNull();
  });

  it("writes within half a second, and removes the draft once nothing is changed", async () => {
    show();
    await edit(0, 0, "Apricot");
    expect(stored()).toBeNull();
    await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
    expect(stored().cells).toHaveLength(1);
    run(() => latest.form.undo());
    leave();
    expect(stored()).toBeNull();
  });

  it("clears after a save, keeps the rest after a partial one, also when the form is gone", async () => {
    const onSubmit = vi
      .fn()
      .mockResolvedValueOnce({ errors: [{ rowId: "p1", message: "No" }], saved: "others" })
      .mockResolvedValue(undefined);
    show({ onSubmit });
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    leave();
    await act(async () => void (await latest.form.submit()));
    expect(stored().cells).toEqual([["p1", "name", "Apple", "Apricot"]]);
    const { submit } = latest.form;
    const saving = submit();
    cleanup();
    expect(stored()).not.toBeNull();
    await saving;
    expect(stored()).toBeNull();
  });

  it("drops the stored draft on reset, with and without new rows", async () => {
    show();
    for (const next of [undefined, [{ id: "p9", name: "New", qty: 1 }]]) {
      await edit(0, 0, "Apricot");
      leave();
      expect(stored()).not.toBeNull();
      run(() => latest.form.reset(next));
      expect(stored()).toBeNull();
      leave();
      expect(stored()).toBeNull();
    }
  });

  it("waits for rows that are still loading", async () => {
    show();
    await edit(0, 0, "Apricot");
    reload({ initialData: [] });
    expect(latest.form.restoredDraft).toBeNull();
    run(() => latest.form.reset([]));
    run(() => latest.form.reset(products));
    expect(latest.form.data[0]?.name).toBe("Apricot");
    expect(latest.form.restoredDraft?.cells).toBe(1);
    // The rows are there now, so this is a real reset.
    run(() => latest.form.reset([...products]));
    expect(latest.form.isDirty).toBe(false);
    expect(stored()).toBeNull();
  });

  it("restores added rows into an empty table, and again once its rows arrive", () => {
    show({ initialData: [] });
    run(() => latest.form.addRows(2));
    const added = ids();
    reload({ initialData: [] });
    expect(ids()).toBe(added);
    run(() => latest.form.reset(products));
    expect(latest.form.addedRows).toHaveLength(2);
    expect(latest.form.data).toHaveLength(5);
  });

  it.each([
    ["no JSON", "{oops"],
    ["another shape", JSON.stringify({ format: 1, version: null, savedAt: 1, cells: [[1]] })],
    ["another format", JSON.stringify({ format: 99 })],
    [
      "a value it cannot read",
      JSON.stringify({
        format: 1,
        version: null,
        savedAt: 1,
        cells: [["p1", "name", "Apple", { $: "later" }]],
        added: [],
        deleted: [],
        lost: [],
      }),
    ],
  ])("ignores and removes %s", (_, text) => {
    localStorage.setItem(NAME, text);
    show();
    expect(latest.form).toMatchObject({ isDirty: false, restoredDraft: null });
    expect(localStorage.getItem(NAME)).toBeNull();
  });

  it("ignores a draft of another version", async () => {
    show({ persistDraft: { ...persistDraft, version: 1 } });
    await edit(0, 0, "Apricot");
    reload({ persistDraft: { ...persistDraft, version: 2 } });
    expect(latest.form.isDirty).toBe(false);
  });

  it("goes on without a storage that works, and says so", async () => {
    const onError = vi.fn();
    const full = new Error("quota");
    const storage = {
      getItem: () => {
        throw full;
      },
      setItem: () => {
        throw full;
      },
      removeItem: () => {
        throw full;
      },
    };
    show({ persistDraft: { ...persistDraft, storage, onError } });
    await edit(0, 0, "Apricot");
    leave();
    expect(onError).toHaveBeenCalledWith(full);
    expect(latest.form.isDirty).toBe(true);
    run(() => latest.form.reset());
    expect(latest.form.isDirty).toBe(false);
  });

  it("keeps the key of the first render", async () => {
    const { rerender } = render(createElement(Keyed, { name: "products" }));
    rerender(createElement(Keyed, { name: "others" }));
    run(() => latest.form.deleteRows(["p1"]));
    leave();
    expect(stored().deleted).toHaveLength(1);
    expect(localStorage).toHaveLength(1);
  });

  it("restores once in strict mode, and validates what it restored", async () => {
    const columns = [
      { ...productColumns[0]!, validate: (value: unknown) => (value === "Bad" ? "Bad" : null) },
      productColumns[1]!,
    ];
    show();
    await edit(0, 0, "Bad");
    leave();
    cleanup();
    render(createElement(StrictMode, null, createElement(Keyed, { name: "products", columns })));
    expect(latest.form.errors).toMatchObject([{ rowId: "p1", message: "Bad" }]);
    leave();
    expect(stored().cells).toHaveLength(1);
  });
});

function Keyed({ name, ...options }: { name: string } & Partial<UseGridFormOptions<Product>>) {
  latest.form = useGridForm({
    initialData: products,
    columns: productColumns,
    getRowId,
    persistDraft: { key: name },
    ...options,
  });
  return null;
}

describe("Grid with persistDraft", () => {
  const props: GridProps<Product> = {
    data: products,
    columns: productColumns,
    getRowId,
    persistDraft,
  };

  it("hydrates with the original rows, then restores and says so", async () => {
    show();
    await edit(0, 0, "Apricot");
    leave();
    cleanup();
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(createElement(Grid<Product>, props));
    expect(container.textContent).not.toContain("Apricot");
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await act(async () => {
      hydrateRoot(container, createElement(Grid<Product>, props), { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    expect(container.textContent).toContain("Apricot");
    expect(screen.getByText("1 changed cell · Unsaved changes restored")).toBeTruthy();
    fireEvent.click(screen.getByText("Discard changes"));
    expect(screen.getByText("No changes")).toBeTruthy();
    expect(stored()).toBeNull();
    container.remove();
  });

  it("restores after the rows of `data` were loaded", async () => {
    show();
    await edit(0, 0, "Apricot");
    leave();
    cleanup();
    const { rerender } = render(createElement(Grid<Product>, { ...props, data: [] }));
    rerender(createElement(Grid<Product>, props));
    expect(screen.getByText("Apricot")).toBeTruthy();
  });

  it("can discard a draft that could not be restored", async () => {
    show();
    await edit(0, 0, "Apricot");
    leave();
    cleanup();
    const data = [{ id: "p1", name: "Alien", qty: 1 }];
    render(createElement(Grid<Product>, { ...props, data }));
    expect(screen.getByText("No changes · 1 unsaved change could not be restored")).toBeTruthy();
    fireEvent.click(screen.getByText("Discard changes"));
    expect(screen.getByText("No changes")).toBeTruthy();
    expect(stored()).toBeNull();
  });
});

describe("warnOnLeave", () => {
  const asks = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it("asks only while there are unsaved changes, and only when turned on", async () => {
    show({ warnOnLeave: true });
    expect(asks()).toBe(false);
    await edit(0, 0, "Apricot");
    expect(asks()).toBe(true);
    run(() => latest.form.undo());
    expect(asks()).toBe(false);
    cleanup();
    show();
    await edit(0, 0, "Apricot");
    expect(asks()).toBe(false);
  });
});

describe("reset(nextData) with another key", () => {
  it("leaves the draft of the old table and loads the one of the new", async () => {
    let setTable: (table: string) => void = () => undefined;
    const tables: Record<string, Product[]> = { a: products, b: [{ ...products[0]!, qty: 9 }] };
    function Tables({ inEffect }: { inEffect: boolean }) {
      const [table, set] = useState("a");
      const form = useGridForm({
        initialData: tables.a!,
        columns: productColumns,
        getRowId,
        persistDraft: { key: table },
      });
      latest.form = form;
      const shown = useRef("a");
      useEffect(() => {
        if (inEffect && shown.current !== table) form.reset(tables[table]);
        shown.current = table;
      });
      setTable = (next) => {
        set(next);
        if (!inEffect) form.reset(tables[next]);
      };
      return null;
    }
    const keyOf = (name: string) =>
      JSON.parse(localStorage.getItem(`gridly-draft:${name}`) ?? "null");
    for (const inEffect of [true, false]) {
      localStorage.clear();
      render(createElement(Tables, { inEffect }));
      run(() => latest.form.deleteRows(["p1"]));
      run(() => setTable("b"));
      expect(latest.form.deletedRows).toEqual([]);
      run(() => latest.form.deleteRows(["p1"]));
      leave();
      expect(keyOf("b").deleted).toHaveLength(1);
      // In an event handler `reset` still has the old key, and drops that draft as it always does.
      expect(keyOf("a") !== null).toBe(inEffect);
      run(() => setTable("a"));
      expect(latest.form.data).toHaveLength(inEffect ? 2 : 3);
      cleanup();
    }
  });
});
