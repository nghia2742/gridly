// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Grid } from "../components/Grid.js";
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
import { GridErrorList } from "./GridErrorList.js";
import type {
  GridSubmission,
  GridSubmitOutcome,
  GridSubmitResult,
  UseGridFormOptions,
} from "./useGridForm.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

type Answer = GridSubmitResult | void;
/** Answers one submit after the other, and keeps what was sent. */
function server(...answers: (Answer | (() => Promise<Answer>))[]) {
  return vi.fn<(sent: GridSubmission<Product>) => Promise<Answer>>(() => {
    const answer = answers.shift();
    return typeof answer === "function" ? answer() : Promise.resolve(answer);
  });
}
async function submit(): Promise<GridSubmitOutcome> {
  let outcome: GridSubmitOutcome | undefined;
  await act(async () => {
    outcome = await latest.form.submit();
  });
  return outcome as GridSubmitOutcome;
}
const run = (action: () => unknown) => act(() => void action());
const ids = () => latest.form.data.map((row) => row.id).join(" ");
function show(options: Partial<UseGridFormOptions<Product>>) {
  let next = 0;
  const createRow = () => ({ id: `n${++next}`, name: "", qty: 0 });
  return showForm({ createRow, ...options }, {}, (form) =>
    createElement(GridErrorList<Product>, { form }),
  );
}
const taken = { rowId: "p1", columnId: "name", message: "Name taken" };
const inUse = (rowId: string) => ({ rowId, message: "In use" });

describe("a partial save", () => {
  it("makes the other rows original and sends only the rest again", async () => {
    const onSubmit = server({ errors: [taken], saved: "others" });
    show({ onSubmit });
    await edit(0, 0, "Apricot");
    await edit(0, 1, "9");
    await edit(1, 0, "Blueberry");
    expect(await submit()).toEqual({
      status: "partial",
      savedRowIds: ["p2"],
      unsavedRowIds: ["p1"],
      errors: [{ ...taken, source: "server" }],
      rowErrors: [],
    });
    // The whole row stays, also its cell without an error.
    const left = [
      { rowId: "p1", columnId: "name", previous: "Apple", next: "Apricot" },
      { rowId: "p1", columnId: "qty", previous: 1, next: 9 },
    ];
    expect(latest.form.changes).toEqual(left);
    expect(latest.form.errors).toHaveLength(1);
    expect((await submit()).status).toBe("blocked");
    await edit(0, 0, "Avocado");
    expect(await submit()).toEqual({ status: "submitted" });
    expect(onSubmit.mock.calls[1]?.[0].changes).toEqual([{ ...left[0], next: "Avocado" }, left[1]]);
    expect(latest.form.isDirty).toBe(false);
  });

  it("handles added and deleted rows, with real IDs for the saved ones", async () => {
    const onSubmit = server({
      errors: [inUse("p1"), { rowId: "n2", columnId: "name", message: "Required" }],
      saved: "others",
      ids: { n1: "101" },
    });
    show({ onSubmit });
    run(() => latest.form.insertRow({ after: "p2" }));
    run(() => latest.form.insertRow({ after: "n1" }));
    run(() => latest.form.deleteRows(["p1", "p3"]));
    expect(ids()).toBe("p2 n1 n2");
    expect(await submit()).toMatchObject({
      status: "partial",
      savedRowIds: ["101", "p3"],
      unsavedRowIds: ["n2", "p1"],
      rowErrors: [inUse("p1")],
    });
    expect(ids()).toBe("p2 101 n2");
    expect(latest.form.addedRows.map((row) => row.id)).toEqual(["n2"]);
    expect(latest.form.deletedRows).toEqual([products[0]]);
    expect(screen.getByText("Deleted row p1: In use")).toBeTruthy();
    // A row error does not block: the server may take the deletion now.
    await edit(2, 0, "Nut");
    expect(await submit()).toEqual({ status: "submitted" });
    const sent = onSubmit.mock.calls[1]?.[0];
    expect(sent?.addedRows).toEqual([{ id: "n2", name: "Nut", qty: 0 }]);
    expect(sent?.deletedRows).toEqual([products[0]]);
    expect(latest.form).toMatchObject({ isDirty: false, rowErrors: [] });
  });

  it("puts saved added rows in their places, and discards only the rest", async () => {
    show({ onSubmit: server({ errors: [taken], saved: "others" }) });
    run(() => latest.form.insertRow({ before: "p1" }));
    run(() => latest.form.insertRow({ after: "p2" }));
    run(() => latest.form.addRows());
    await edit(1, 0, "Apricot");
    await submit();
    expect(ids()).toBe("n1 p1 p2 n2 p3 n3");
    run(() => latest.form.reset());
    expect(ids()).toBe("n1 p1 p2 n2 p3 n3");
    expect(latest.form.data[1]).toBe(products[0]);
  });

  it("takes a list of row IDs, and an error wins over it", async () => {
    show({ onSubmit: server({ saved: ["p1", "p2"], errors: [taken] }) });
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    await edit(2, 0, "Citrus");
    expect(await submit()).toMatchObject({
      savedRowIds: ["p2"],
      unsavedRowIds: ["p1", "p3"],
      errors: [{ rowId: "p1" }],
    });
    expect(latest.form.changes.map((change) => change.rowId)).toEqual(["p1", "p3"]);
  });

  it("is a whole save when all rows are saved, and rejected when none is", async () => {
    show({
      onSubmit: server({ errors: [inUse("p1")], saved: "others" }, { saved: ["p1"], errors: [] }),
    });
    await edit(0, 0, "Apricot");
    expect(await submit()).toEqual({
      status: "rejected",
      errors: [],
      rowErrors: [inUse("p1")],
    });
    expect(latest.form.rowErrors).toEqual([inUse("p1")]);
    expect(screen.getByRole("button", { name: "Row 1: In use" })).toBeTruthy();
    expect(await submit()).toEqual({ status: "submitted" });
  });

  it("drops a row error once the row is edited or the deletion undone", async () => {
    show({ onSubmit: server({ errors: [inUse("p1"), inUse("p3")] }) });
    await edit(0, 0, "Apricot");
    run(() => latest.form.deleteRows(["p3"]));
    await submit();
    expect(latest.form.rowErrors).toHaveLength(2);
    run(() => latest.form.undo());
    expect(latest.form.rowErrors).toEqual([inUse("p1")]);
    await edit(0, 1, "4");
    expect(latest.form.rowErrors).toEqual([]);
  });

  it("keeps edits made while it ran", async () => {
    let answer: (result: Answer) => void = () => undefined;
    show({ onSubmit: server(() => new Promise((resolve) => (answer = resolve))) });
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    let outcome: Promise<GridSubmitOutcome> | undefined;
    await act(async () => {
      outcome = latest.form.submit();
      await Promise.resolve();
    });
    await edit(0, 0, "Avocado");
    await edit(1, 1, "20");
    run(() => latest.form.deleteRows(["p3"]));
    await act(async () => {
      answer({ errors: [taken], saved: "others" });
      await outcome;
    });
    // The error was for "Apricot", which is gone.
    expect(latest.form.errors).toEqual([]);
    expect(latest.form.changes).toEqual([
      { rowId: "p1", columnId: "name", previous: "Apple", next: "Avocado" },
      { rowId: "p2", columnId: "qty", previous: 2, next: 20 },
    ]);
    expect(latest.form.deletedRows).toEqual([products[2]]);
  });

  it("keeps the undo history: saved edits undo to a change, the rest to the original", async () => {
    show({ onSubmit: server({ errors: [taken], saved: "others", ids: { n1: "101" } }) });
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    run(() => latest.form.deleteRows(["p3"]));
    run(() => latest.form.addRows());
    await submit();
    run(() => latest.form.undo());
    expect(latest.form.deletedRows.map((row) => row.id)).toEqual(["101"]);
    run(() => latest.form.undo());
    expect(latest.form.addedRows).toEqual([products[2]]);
    run(() => latest.form.undo());
    run(() => latest.form.undo());
    expect(latest.form.changes).toEqual([
      { rowId: "p2", columnId: "name", previous: "Blueberry", next: "Banana" },
    ]);
    expect(latest.form.errors).toEqual([]);
    for (let count = 0; count < 4; count += 1) run(() => latest.form.redo());
    expect(ids()).toBe("p1 p2 101");
    expect(latest.form.changes.map((change) => change.rowId)).toEqual(["p1"]);
    expect(latest.form.errors).toHaveLength(1);
  });

  it("does not rename a row that was not saved, nor take an ID still in use", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    show({
      onSubmit: server({
        errors: [inUse("n1"), inUse("p3")],
        saved: "others",
        ids: { n1: "1", n2: "p3" },
      }),
    });
    run(() => latest.form.addRows(2));
    run(() => latest.form.deleteRows(["p3"]));
    await submit();
    expect(ids()).toBe("p1 p2 n1 n2");
    expect(error).toHaveBeenCalledTimes(2);
    error.mockRestore();
  });

  it("counts no row as saved when an error names a row that was not sent", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    show({ onSubmit: server({ errors: [inUse("server-id-of-p1")], saved: "others" }) });
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    expect(await submit()).toMatchObject({ status: "rejected" });
    expect(latest.form.changes).toHaveLength(2);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('"server-id-of-p1"'));
    error.mockRestore();
  });

  it("keeps rows that `reset` made original while it ran", async () => {
    const fresh = [{ id: "p1", name: "From the server", qty: 5 }];
    show({
      onSubmit: server(() => {
        latest.form.reset(fresh);
        return Promise.resolve();
      }),
    });
    await edit(0, 0, "Apricot");
    await submit();
    expect(latest.form.data).toEqual(fresh);
    expect(latest.form.isDirty).toBe(false);
  });
});

describe("the actions bar", () => {
  it("says how much was saved, until the next edit", async () => {
    render(
      createElement(Grid<Product>, {
        data: products,
        columns: productColumns,
        getRowId: (row) => row.id,
        onSubmit: () => ({ errors: [taken], saved: "others" as const }),
      }),
    );
    await edit(0, 0, "Apricot");
    await edit(1, 0, "Blueberry");
    await act(async () => {
      fireEvent.click(screen.getByText("Save changes"));
    });
    // React 18 shows the message one task later than the counts.
    expect(await screen.findByText("1 changed cell · 1 row saved, 1 not saved")).toBeTruthy();
    await edit(2, 0, "Citrus");
    expect(screen.getByText("2 changed cells")).toBeTruthy();
  });
});
