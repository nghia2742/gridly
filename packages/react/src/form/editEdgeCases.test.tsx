// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  cellAt,
  edit,
  latest,
  products,
  select,
  showForm,
  stubClipboard,
  typeInto,
  undo,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

const names = () =>
  [...document.querySelectorAll("tr[data-index]")].map((tr) => tr.children[0]?.textContent);
const editor = () => document.querySelector(".gridly-editor-input") as HTMLInputElement | null;
const sortByName = () => fireEvent.click(screen.getByRole("button", { name: "Name" }));

describe("sorting while a cell is being edited", () => {
  it("commits to the row that was edited, wherever the sort moved it", async () => {
    showForm();
    const input = typeInto(0, 0, "Zed");
    sortByName();
    sortByName();
    // The edited row shows its editor, so only the other two names are text.
    expect(names().slice(0, 2)).toEqual(["Cherry", "Banana"]);
    fireEvent.keyDown(editor() ?? input, { key: "Enter" });
    await waitFor(() => expect(editor()).toBeNull());
    expect(latest.form.data.map((row) => row.name)).toEqual(["Zed", "Banana", "Cherry"]);
    expect(latest.form.changes).toEqual([
      { rowId: "p1", columnId: "name", previous: "Apple", next: "Zed" },
    ]);
  });

  it("keeps the typed text when the rows move under the open editor", () => {
    showForm();
    typeInto(0, 0, "Zed");
    sortByName();
    sortByName();
    expect(names()[0]).toBe("Cherry");
    expect(editor()?.value).toBe("Zed");
  });

  it("undoes an edit made after a sort in one step", async () => {
    showForm();
    sortByName();
    sortByName();
    expect(names()[0]).toBe("Cherry");
    await edit(0, 1, "50");
    expect(latest.form.changes.map((change) => change.rowId)).toEqual(["p3"]);
    undo();
    expect(latest.form.data).toEqual(products);
  });
});

describe("deleting the focused row", () => {
  const without = (id: string) => products.filter((row) => row.id !== id);

  it("drops the active cell and selection, and keeps the grid usable", async () => {
    showForm();
    select([1, 0]);
    expect(document.querySelector(".gridly-cell-active")).not.toBeNull();
    act(() => latest.form.reset(without("p2")));
    await waitFor(() => expect(names()).toEqual(["Apple", "Cherry"]));
    expect(document.querySelector(".gridly-cell-active")).toBeNull();
    expect(document.querySelectorAll(".gridly-cell-selected")).toHaveLength(0);
    select([1, 0]);
    expect(cellAt(1, 0).className).toContain("gridly-cell-active");
    await edit(1, 0, "Cranberry");
    expect(latest.form.data.map((row) => row.name)).toEqual(["Apple", "Cranberry"]);
  });

  it("closes an editor whose row is gone without writing", async () => {
    showForm();
    typeInto(1, 0, "Blueberry");
    act(() => latest.form.reset(without("p2")));
    await waitFor(() => expect(names()).toEqual(["Apple", "Cherry"]));
    expect(latest.form.data).toEqual(without("p2"));
    expect(latest.form.isDirty).toBe(false);
  });

  it("keeps undo history safe when the row an older step touched is gone", async () => {
    showForm();
    await edit(1, 0, "Blueberry");
    act(() => latest.form.reset(without("p2")));
    await waitFor(() => expect(names()).toEqual(["Apple", "Cherry"]));
    select([0, 0]);
    undo();
    expect(latest.form.data).toEqual(without("p2"));
    expect(screen.getByRole("alert").textContent).toMatch(/Undo unavailable/);
  });
});
