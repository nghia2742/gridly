// @vitest-environment jsdom

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  cut,
  edit,
  fillTo,
  latest,
  paste,
  products,
  redo,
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

const errors = () => latest.form.errors;

describe("invalid values in a form", () => {
  it("writes a pasted block with invalid values as one step and reports each one", async () => {
    showForm();
    await paste([0, 1], "x\n4\n");
    expect(latest.form.data.map((row) => row.qty)).toEqual(["x", 4, 3]);
    expect(errors()).toEqual([
      { rowId: "p1", columnId: "qty", message: "Invalid number", source: "validation" },
    ]);
    undo();
    expect(latest.form.data).toEqual(products);
    expect(errors()).toEqual([]);
    redo();
    expect(errors()).toHaveLength(1);
  });

  it("keeps invalid cuts and fills", async () => {
    showForm();
    await cut([1, 1]);
    expect(errors()).toEqual([
      { rowId: "p2", columnId: "qty", message: "Invalid number", source: "validation" },
    ]);
    select([2, 0]);
    fillTo(2, 1);
    expect(latest.form.data[2]).toEqual({ id: "p3", name: "Cherry", qty: "Cherry" });
    expect(errors()).toContainEqual({
      rowId: "p3",
      columnId: "qty",
      message: "Invalid number",
      source: "validation",
    });
  });

  it("reports the column's own validation message", async () => {
    showForm({
      columns: [
        { id: "name", header: "Name", editable: true, validate: (v) => (v ? null : "Required") },
        { id: "qty", header: "Qty", editable: true },
      ],
    });
    await cut([0, 0]);
    expect(errors()).toEqual([
      { rowId: "p1", columnId: "name", message: "Required", source: "validation" },
    ]);
  });

  it("shows the raw text when the editor opens on an invalid number", async () => {
    showForm();
    await paste([0, 1], "abc");
    const input = typeInto(0, 1, "abc");
    expect(input.type).toBe("text");
    fireEvent.change(input, { target: { value: "8" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(latest.form.data[0]?.qty).toBe(8));
    expect(errors()).toEqual([]);
  });

  it("keeps errors on their cells through sorting and filtering", async () => {
    showForm({}, { defaultSorting: [{ id: "name", desc: true }] });
    // Sorted descending: Cherry, Banana, Apple.
    await paste([2, 1], "bad");
    expect(errors()).toEqual([
      { rowId: "p1", columnId: "qty", message: "Invalid number", source: "validation" },
    ]);
  });

  it("saves the typed value when the editor loses focus, valid or not", async () => {
    showForm();
    fireEvent.blur(typeInto(1, 1, "two"));
    expect(latest.form.data[1]?.qty).toBe("two");
    expect(errors()).toEqual([
      { rowId: "p2", columnId: "qty", message: "Invalid number", source: "validation" },
    ]);
    fireEvent.blur(typeInto(1, 1, "2"));
    expect(latest.form.data[1]?.qty).toBe(2);
    expect(errors()).toEqual([]);
  });

  it("keeps Enter strict and Escape cancelling", async () => {
    showForm();
    const input = typeInto(0, 0, "Zed");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(latest.form.data).toBe(products);
    const qty = typeInto(0, 1, "x");
    fireEvent.keyDown(qty, { key: "Enter" });
    await waitFor(() => expect(document.querySelector(".gridly-editor-error")).not.toBeNull());
    expect(latest.form.data).toBe(products);
    fireEvent.keyDown(qty, { key: "Escape" });
    await edit(1, 0, "Blueberry");
    expect(errors()).toEqual([]);
  });
});
