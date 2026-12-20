// @vitest-environment jsdom

import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { useGridForm } from "./useGridForm.js";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { filterInput } from "../testing/columnMenu.js";
import {
  cellAt,
  cut,
  edit,
  fillTo,
  latest,
  paste,
  productColumns,
  products,
  select,
  showForm,
  stubClipboard,
  undo,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

const changes = () => latest.form.changes;

describe("useGridForm changes", () => {
  it("starts clean and records an editor commit", async () => {
    showForm();
    expect(changes()).toEqual([]);
    expect(latest.form.isDirty).toBe(false);
    await edit(1, 0, "Blueberry");
    expect(changes()).toEqual([
      { rowId: "p2", columnId: "name", previous: "Banana", next: "Blueberry" },
    ]);
    expect(latest.form.isDirty).toBe(true);
  });

  it("records pastes, cuts and fills", async () => {
    showForm();
    await paste([0, 0], "Avocado\t7");
    expect(changes()).toEqual([
      { rowId: "p1", columnId: "name", previous: "Apple", next: "Avocado" },
      { rowId: "p1", columnId: "qty", previous: 1, next: 7 },
    ]);
    await cut([2, 0]);
    expect(changes()).toContainEqual({
      rowId: "p3",
      columnId: "name",
      previous: "Cherry",
      next: "",
    });
    select([0, 1]);
    fillTo(1, 1);
    expect(changes()).toContainEqual({ rowId: "p2", columnId: "qty", previous: 2, next: 7 });
  });

  it("forgets a change that is undone or typed back", async () => {
    showForm();
    await edit(0, 0, "Apricot");
    undo();
    expect(changes()).toEqual([]);
    await edit(0, 0, "Apricot");
    await edit(0, 0, "Apple");
    expect(changes()).toEqual([]);
    expect(latest.form.isDirty).toBe(false);
  });

  it("keeps the same changes through sorting and filtering", async () => {
    showForm({}, { defaultSorting: [{ id: "name", desc: true }] });
    // Sorted descending: Cherry, Banana, Apple.
    await edit(2, 0, "Aardvark");
    const before = changes();
    expect(before).toEqual([
      { rowId: "p1", columnId: "name", previous: "Apple", next: "Aardvark" },
    ]);
    fireEvent.change(filterInput(), { target: { value: "Ch" } });
    expect(cellAt(1, 0)).toBeUndefined();
    expect(changes()).toEqual(before);
  });

  it("resets to the original data, or to new original data", async () => {
    showForm();
    await edit(0, 0, "Apricot");
    act(() => latest.form.reset());
    expect(latest.form.data).toBe(products);
    expect(changes()).toEqual([]);
    const next = [{ id: "p9", name: "Fig", qty: 9 }];
    act(() => latest.form.reset(next));
    expect(latest.form.data).toBe(next);
    await edit(0, 0, "Grape");
    expect(changes()).toEqual([{ rowId: "p9", columnId: "name", previous: "Fig", next: "Grape" }]);
  });

  it("ignores later initialData until reset", () => {
    const { result, rerender } = renderHook(
      ({ initialData }) =>
        useGridForm({ initialData, columns: productColumns, getRowId: (row) => row.id }),
      { initialProps: { initialData: products } },
    );
    rerender({ initialData: [] });
    expect(result.current.data).toBe(products);
  });
});
