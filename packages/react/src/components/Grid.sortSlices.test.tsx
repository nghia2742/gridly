// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SLICE_FROM } from "../rowModel/model.js";
import { Grid } from "./Grid.js";

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows = Array.from({ length: SLICE_FROM }, (_, index) => ({
  id: String(index),
  name: `n${SLICE_FROM - index}`,
}));
const first = () => document.querySelector("tbody tr.gridly-row td")!.textContent;

test("a large sort runs after the click, with the old order shown until it is done", async () => {
  render(<Grid data={rows} columns={[{ id: "name" }]} getRowId={(row) => row.id} />);
  const grid = () => screen.getByRole("grid");
  // No `await` before the checks: the slices run in tasks of their own.
  fireEvent.click(document.querySelector(".gridly-header-sort")!);
  expect(grid().getAttribute("aria-busy")).toBe("true");
  expect(screen.getByRole("status").textContent).toBe("Sorting…");
  expect(first()).toBe(`n${SLICE_FROM}`);
  await waitFor(() => expect(first()).toBe("n1"), { timeout: 10_000 });
  expect(grid().getAttribute("aria-busy")).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("");
});

test("the shown order stays while rows are deleted under a large sort", async () => {
  const columns = [{ id: "name" }];
  const getRowId = (row: (typeof rows)[number]) => row.id;
  const grid = (data: typeof rows) => <Grid data={data} columns={columns} getRowId={getRowId} />;
  const { rerender } = render(grid(rows));
  fireEvent.click(document.querySelector(".gridly-header-sort")!);
  await waitFor(() => expect(first()).toBe("n1"), { timeout: 10_000 });

  // The row shown first goes; the next one in the order takes its place at once.
  rerender(grid(rows.slice(0, -1)));
  expect(first()).toBe("n2");
});
