// @vitest-environment jsdom

import { act, cleanup } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GridColumnDef } from "../components/types.js";
import {
  cellAt,
  edit,
  flush,
  latest,
  paste,
  type Product,
  showForm,
  stubClipboard,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { CHECK_FAILED, type GridAsyncCell, type GridAsyncValidate } from "./asyncChecks.js";
import type { GridSubmitOutcome } from "./useGridForm.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

type Call = {
  cells: GridAsyncCell<Product>[];
  signal: AbortSignal;
  resolve: (messages: unknown) => void;
  reject: (error: unknown) => void;
};

/** A validateAsync whose calls the test answers by hand. */
function manual() {
  const calls: Call[] = [];
  const validate = vi.fn<GridAsyncValidate<Product>>(
    (cells, { signal }) =>
      new Promise((resolve, reject) => {
        calls.push({ cells, signal, resolve: resolve as Call["resolve"], reject });
      }),
  );
  return { calls, validate };
}

const columnsWith = (validateAsync: GridAsyncValidate<Product>): GridColumnDef<Product>[] => [
  { id: "name", header: "Name", editable: true, validateAsync },
  { id: "qty", header: "Qty", editable: true },
];

const answer = (call: Call | undefined, messages: unknown) =>
  act(async () => {
    call?.resolve(messages);
    await Promise.resolve();
  });

describe("validateAsync", () => {
  it("checks every changed cell of a column in one call and shows pending cells", async () => {
    const { calls, validate } = manual();
    showForm({ columns: columnsWith(validate) });
    await paste([0, 0], "A\nB\nC");
    expect(validate).toHaveBeenCalledTimes(1);
    expect(calls[0]?.cells.map((cell) => [cell.rowId, cell.value, cell.row.name])).toEqual([
      ["p1", "A", "A"],
      ["p2", "B", "B"],
      ["p3", "C", "C"],
    ]);
    expect(latest.form.isValidating).toBe(true);
    expect(latest.form.pendingCells).toHaveLength(3);
    expect(cellAt(0, 0).className).toContain("gridly-cell-pending");
    expect(cellAt(0, 0).getAttribute("aria-busy")).toBe("true");
    await answer(calls[0], [null, "Taken", null]);
    expect(latest.form.isValidating).toBe(false);
    expect(latest.form.errors).toEqual([
      { rowId: "p2", columnId: "name", message: "Taken", source: "async" },
    ]);
    expect(cellAt(1, 0).className).toContain("gridly-cell-invalid");
  });

  it("keeps a result through later edits, and drops it with the value", async () => {
    const { calls, validate } = manual();
    showForm({ columns: columnsWith(validate) });
    await paste([0, 0], "A\nB");
    await answer(calls[0], ["Taken", null]);
    const taken = { rowId: "p1", columnId: "name", message: "Taken", source: "async" };
    await edit(2, 0, "C");
    // Only the new value is checked.
    expect(calls[1]?.cells.map((cell) => cell.value)).toEqual(["C"]);
    expect(latest.form.errors).toEqual([taken]);
    await answer(calls[1], [null]);
    await edit(0, 0, "D");
    expect(latest.form.errors).toEqual([]);
    expect(calls[2]?.cells.map((cell) => cell.value)).toEqual(["D"]);
  });

  it("never shows a late result for an old value", async () => {
    const { calls, validate } = manual();
    showForm({ columns: columnsWith(validate) });
    await edit(0, 0, "Old");
    await edit(0, 0, "New");
    expect(calls).toHaveLength(2);
    expect(calls[0]?.signal.aborted).toBe(true);
    await answer(calls[0], ["Bad old value"]);
    expect(latest.form.errors).toEqual([]);
    await answer(calls[1], [null]);
    expect(latest.form.errors).toEqual([]);
    expect(latest.form.isValidating).toBe(false);
  });

  it("does not check values that fail the other validation", async () => {
    const { validate } = manual();
    showForm({
      columns: [
        { id: "name", header: "Name", editable: true, validateAsync: validate },
        {
          id: "qty",
          header: "Qty",
          editable: true,
          validateAsync: validate,
        },
      ],
    });
    await paste([0, 1], "x");
    expect(validate).not.toHaveBeenCalled();
  });

  it("makes submit wait for checks and blocks it on their errors", async () => {
    const { calls, validate } = manual();
    const onSubmit = vi.fn(() => undefined);
    showForm({ columns: columnsWith(validate), onSubmit });
    await edit(0, 0, "Apricot");
    let outcome: Promise<GridSubmitOutcome> = Promise.resolve({ status: "busy" });
    act(() => {
      outcome = latest.form.submit();
    });
    expect(latest.form.isSubmitting).toBe(true);
    await answer(calls[0], ["Taken"]);
    await act(async () => {
      await outcome;
    });
    expect((await outcome).status).toBe("blocked");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("treats a failed or unusable check as an error and retries it on submit", async () => {
    const { calls, validate } = manual();
    const onSubmit = vi.fn(() => undefined);
    showForm({ columns: columnsWith(validate), onSubmit });
    await edit(0, 0, "Apricot");
    await act(async () => {
      calls[0]?.reject(new Error("offline"));
      await Promise.resolve();
    });
    await flush();
    expect(latest.form.errors).toEqual([
      { rowId: "p1", columnId: "name", message: CHECK_FAILED, source: "async" },
    ]);
    let outcome: Promise<GridSubmitOutcome> = Promise.resolve({ status: "busy" });
    act(() => {
      outcome = latest.form.submit();
    });
    await flush();
    expect(calls).toHaveLength(2);
    await answer(calls[1], ["one", "too many"]);
    await act(async () => {
      await outcome;
    });
    expect((await outcome).status).toBe("blocked");
    act(() => {
      outcome = latest.form.submit();
    });
    await flush();
    await answer(calls[2], [null]);
    await act(async () => {
      await outcome;
    });
    expect(await outcome).toEqual({ status: "submitted" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("aborts running checks on unmount", async () => {
    const { calls, validate } = manual();
    const view = showForm({ columns: columnsWith(validate) });
    await edit(0, 0, "Apricot");
    view.unmount();
    expect(calls[0]?.signal.aborted).toBe(true);
  });
});
