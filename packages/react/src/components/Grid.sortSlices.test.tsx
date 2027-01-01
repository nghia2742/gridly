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
