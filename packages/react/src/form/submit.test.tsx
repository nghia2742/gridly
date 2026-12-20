// @vitest-environment jsdom

import { act, cleanup, fireEvent } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { filterInput } from "../testing/columnMenu.js";
import {
  cellAt,
  edit,
  latest,
  paste,
  products,
  showForm,
  stubClipboard,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import type { GridSubmission, GridSubmitOutcome, GridSubmitResult } from "./useGridForm.js";
import type { Product } from "../testing/formGrid.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

type Send = (submission: GridSubmission<Product>) => Promise<void | GridSubmitResult>;

function deferred() {
  let resolve: (value?: GridSubmitResult) => void = () => undefined;
  let reject: (error: unknown) => void = () => undefined;
  const promise = new Promise<void | GridSubmitResult>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}

async function submit(): Promise<GridSubmitOutcome> {
  let outcome: GridSubmitOutcome | undefined;
  await act(async () => {
    outcome = await latest.form.submit();
  });
  return outcome as GridSubmitOutcome;
}

describe("submit", () => {
  it("sends every change once and makes the submitted data the original", async () => {
    const onSubmit = vi.fn<Send>(() => Promise.resolve());
    showForm({ onSubmit });
    await edit(1, 0, "Blueberry");
    expect(await submit()).toEqual({ status: "submitted" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [submission] = onSubmit.mock.calls[0] ?? [];
    expect(submission?.changes).toEqual([
      { rowId: "p2", columnId: "name", previous: "Banana", next: "Blueberry" },
    ]);
    expect(submission?.changedRows).toEqual([{ id: "p2", name: "Blueberry", qty: 2 }]);
    expect(submission?.data).toHaveLength(3);
    expect(latest.form.isDirty).toBe(false);
  });

  it("does not call onSubmit without changes", async () => {
    const onSubmit = vi.fn<Send>(() => Promise.resolve());
    showForm({ onSubmit });
    expect(await submit()).toEqual({ status: "unchanged" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("is blocked by an error, also in a row the filter hides", async () => {
    const onSubmit = vi.fn<Send>(() => Promise.resolve());
    showForm({ onSubmit });
    await paste([0, 1], "x");
    fireEvent.change(filterInput(), { target: { value: "Ch" } });
    expect(cellAt(0, 0).textContent).toBe("Cherry");
    const outcome = await submit();
    expect(outcome.status).toBe("blocked");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("ignores a second submit while one runs, and keeps edits made meanwhile", async () => {
    const pending = deferred();
    const onSubmit = vi.fn<Send>(() => pending.promise);
    showForm({ onSubmit });
    await edit(0, 0, "Apricot");
    let first: Promise<GridSubmitOutcome> = Promise.resolve({ status: "busy" });
    act(() => {
      first = latest.form.submit();
    });
    expect(latest.form.isSubmitting).toBe(true);
    expect(await latest.form.submit()).toEqual({ status: "busy" });
    await edit(1, 0, "Blueberry");
    await act(async () => {
      pending.resolve();
      await first;
    });
    expect(await first).toEqual({ status: "submitted" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(latest.form.isSubmitting).toBe(false);
    expect(latest.form.changes).toEqual([
      { rowId: "p2", columnId: "name", previous: "Banana", next: "Blueberry" },
    ]);
  });

  it("shows server errors until the value changes, and keeps the draft", async () => {
    const onSubmit = vi.fn<Send>(() =>
      Promise.resolve({ errors: [{ rowId: "p1", columnId: "name", message: "Name taken" }] }),
    );
    showForm({ onSubmit });
    await edit(0, 0, "Apricot");
    const outcome = await submit();
    expect(outcome).toEqual({
      status: "rejected",
      errors: [{ rowId: "p1", columnId: "name", message: "Name taken", source: "server" }],
    });
    expect(latest.form.isDirty).toBe(true);
    expect(latest.form.errors).toHaveLength(1);
    expect(cellAt(0, 0).className).toContain("gridly-cell-invalid");
    expect((await submit()).status).toBe("blocked");
    await edit(0, 0, "Avocado");
    expect(latest.form.errors).toEqual([]);
  });

  it("keeps the draft when onSubmit fails, so it can be retried", async () => {
    const onSubmit = vi
      .fn<Send>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(undefined);
    showForm({ onSubmit });
    await edit(0, 0, "Apricot");
    const outcome = await submit();
    expect(outcome.status).toBe("failed");
    expect(latest.form.data[0]?.name).toBe("Apricot");
    expect(await submit()).toEqual({ status: "submitted" });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("drops server errors on reset", async () => {
    showForm({
      onSubmit: () => ({ errors: [{ rowId: "p1", columnId: "name", message: "No" }] }),
    });
    await edit(0, 0, "Apricot");
    await submit();
    act(() => latest.form.reset());
    expect(latest.form.data).toBe(products);
    expect(latest.form.errors).toEqual([]);
  });
});
