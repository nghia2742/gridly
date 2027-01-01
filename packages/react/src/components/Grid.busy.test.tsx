// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SLICE_FROM } from "../rowModel/model.js";
import { EditGrid } from "../testing/editGrid.js";
import { BUSY_PASTE_FROM } from "./Busy.js";

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rows = Array.from({ length: BUSY_PASTE_FROM }, (_, index) => ({
  id: String(index),
  name: `n${BUSY_PASTE_FROM - index}`,
}));
const columns = [{ id: "name", editable: true }];
const first = () => document.querySelector("tbody tr.gridly-row td") as HTMLElement;
const text = Array.from({ length: BUSY_PASTE_FROM }, (_, index) => `new${index}`).join("\n");

function startPaste(onDataChange: (next: typeof rows) => void) {
  render(
    <EditGrid
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      onDataChange={onDataChange}
    />,
  );
  fireEvent.click(first());
  fireEvent.paste(first(), { clipboardData: { getData: () => text } });
}

test("a large paste runs after the event, blocks edits and ends in one change", async () => {
  const onDataChange = vi.fn();
  startPaste(onDataChange);
  expect(onDataChange).not.toHaveBeenCalled();
  expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
  // Dropped: the grid is busy.
  fireEvent.keyDown(first(), { key: "Delete" });
  fireEvent.doubleClick(first());
  expect(document.querySelector("[data-gridly-editor]")).toBeNull();
  await waitFor(() => expect(onDataChange).toHaveBeenCalled(), { timeout: 10_000 });
  expect(onDataChange).toHaveBeenCalledTimes(1);
  expect(onDataChange.mock.calls[0]![0][0].name).toBe("new0");
  expect(screen.getByRole("grid").getAttribute("aria-busy")).toBeNull();
});

test("Escape cancels a large paste, and nothing changes", async () => {
  const onDataChange = vi.fn();
  startPaste(onDataChange);
  fireEvent.keyDown(first(), { key: "Escape" });
  expect(screen.getByRole("grid").getAttribute("aria-busy")).toBeNull();
  await new Promise((done) => setTimeout(done, 500));
  expect(onDataChange).not.toHaveBeenCalled();
});

test("Cancel of a slow sort goes back to the order before", async () => {
  // The slices never run, so the sort lasts as long as the test wants.
  vi.stubGlobal(
    "MessageChannel",
    class {
      port1 = { close: () => {} };
      port2 = { close: () => {}, postMessage: () => {} };
    },
  );
  const many = Array.from({ length: SLICE_FROM }, (_, index) => ({
    id: String(index),
    name: `n${SLICE_FROM - index}`,
  }));
  render(<EditGrid data={many} columns={[{ id: "name" }]} getRowId={(row) => row.id} />);
  fireEvent.click(document.querySelector(".gridly-header-sort")!);
  fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
  expect(screen.getByRole("grid").getAttribute("aria-busy")).toBeNull();
  expect(first().textContent).toBe(`n${SLICE_FROM}`);
  expect(document.querySelector("th[aria-sort='ascending']")).toBeNull();
  vi.unstubAllGlobals();
});
