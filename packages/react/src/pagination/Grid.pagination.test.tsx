// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GridColumnDef } from "../components/types.js";
import {
  cellAt,
  cut,
  edit,
  latest,
  paste,
  type Product,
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

/** Eight rows, so three pages of three: "Item 1" to "Item 8". */
const rows: Product[] = Array.from({ length: 8 }, (_, index) => ({
  id: `r${index + 1}`,
  name: `Item ${index + 1}`,
  qty: index + 1,
}));
const page = (pageIndex = 0, pageSize = 3) => ({ pageIndex, pageSize });

type Args = Parameters<typeof showForm>;
const show = (props: NonNullable<Args[1]> = {}, options: Args[0] = {}, extra?: Args[2]) =>
  showForm(
    { initialData: rows, ...options },
    { defaultPagination: page(), pageSizeOptions: [3, 5], ...props },
    extra,
  );

const names = () =>
  [...document.querySelectorAll("tr[data-index]")].map(
    (row) => row.querySelector("td:not(.gridly-select-cell)")?.textContent,
  );
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const where = () => document.querySelector(".gridly-pagination-page")?.textContent;
const range = () => document.querySelector(".gridly-pagination-range")?.textContent;
const key = (name: string, extra: object = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...extra });
const qty = (rowId: string) => latest.form.data.find(({ id }) => id === rowId)?.qty;

describe("pages", () => {
  it("shows every row and no bar unless it is asked for", () => {
    showForm({ initialData: rows });
    expect(names()).toHaveLength(8);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("shows one page and moves between pages", () => {
    show();
    expect(names()).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect([range(), where()]).toEqual(["1–3 of 8", "Page 1 of 3"]);
    press("Next page");
    expect(names()).toEqual(["Item 4", "Item 5", "Item 6"]);
    press("Last page");
    expect(names()).toEqual(["Item 7", "Item 8"]);
    expect(range()).toBe("7–8 of 8");
    press("Next page");
    expect(where()).toBe("Page 3 of 3");
    press("First page");
    expect(where()).toBe("Page 1 of 3");
  });

  it("keeps the first row in the page when the page size changes", () => {
    show({ defaultPagination: page(2) });
    fireEvent.change(screen.getByLabelText("Rows per page"), { target: { value: "5" } });
    expect(names()).toEqual(["Item 6", "Item 7", "Item 8"]);
    expect(where()).toBe("Page 2 of 2");
  });

  it("only proposes a page when it is controlled", () => {
    const onPaginationChange = vi.fn();
    show({ pagination: page(1), onPaginationChange });
    press("Next page");
    expect(onPaginationChange.mock.calls).toEqual([[page(2)]]);
    expect(where()).toBe("Page 2 of 3");
  });

  it("lets the consumer draw the bar", () => {
    show({
      renderPagination: ({ pageIndex, pageCount, rowCount, setPagination }) => (
        <button onClick={() => setPagination({ pageIndex: 99 })}>
          {`${pageIndex}/${pageCount}/${rowCount}`}
        </button>
      ),
    });
    expect(screen.queryByRole("navigation")).toBeNull();
    press("0/3/8");
    expect(names()).toEqual(["Item 7", "Item 8"]);
    expect(screen.getByText("2/3/8")).not.toBeNull();
  });

  it("tells screen readers the size of the whole table and the real row numbers", () => {
    show({ defaultPagination: page(1) });
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("9");
    expect(cellAt(0, 0).parentElement?.getAttribute("aria-rowindex")).toBe("5");
  });

  it("sorts and filters all rows, and starts at the first page again", () => {
    show({ defaultPagination: page(1) });
    fireEvent.click(screen.getByRole("button", { name: "Qty" }));
    expect(where()).toBe("Page 1 of 3");
    expect(names()).toEqual(["Item 8", "Item 7", "Item 6"]);
  });
});

describe("editing with pages", () => {
  it("stays on the page after an edit and saves the changes of all pages at once", async () => {
    const onSubmit = vi.fn();
    show({}, { onSubmit });
    await edit(0, 1, "10");
    press("Last page");
    await edit(1, 1, "80");
    expect(where()).toBe("Page 3 of 3");
    await act(async () => void (await latest.form.submit()));
    expect(onSubmit.mock.calls[0]?.[0].changes).toMatchObject([
      { rowId: "r1", next: 10 },
      { rowId: "r8", next: 80 },
    ]);
  });

  it("keeps what is typed when the page is changed with the editor open", () => {
    show();
    const input = typeInto(0, 0, "Typed");
    fireEvent.blur(input);
    press("Next page");
    expect(latest.form.data[0]?.name).toBe("Typed");
    expect(names()).toEqual(["Item 4", "Item 5", "Item 6"]);
  });

  it("pastes on over the next pages, says so, and undoes it in one step", async () => {
    show();
    await paste([1, 1], "20\n30\n40\n50\n60\n70\n80\n90\n100");
    expect(latest.form.data.map((row) => row.qty)).toEqual([1, 20, 30, 40, 50, 60, 70, 80]);
    expect(where()).toBe("Page 1 of 3");
    // Two values found no row, so the result bar says both.
    expect(document.querySelector(".gridly-paste-bar-text")!.textContent).toBe(
      "Pasted 7 cells · 2 rows left out · 5 rows pasted on other pages",
    );
    undo();
    expect(latest.form.data.map((row) => row.qty)).toEqual(rows.map((row) => row.qty));
  });

  it("says nothing when the paste fits in the page", async () => {
    show();
    await paste([0, 1], "20\n30");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("goes to the page of an undone edit, also when its row moves", async () => {
    show();
    await edit(0, 1, "10");
    press("Last page");
    act(() => cellAt(0, 0).focus());
    undo();
    await waitFor(() => expect(where()).toBe("Page 1 of 3"));
    expect(document.activeElement).toBe(cellAt(0, 1));
    expect(qty("r1")).toBe(1);
  });

  it("follows an undone row in a sorted column to the page it goes back to", async () => {
    show({ defaultSorting: [{ id: "qty", desc: false }] });
    await edit(0, 1, "99");
    expect(names()).toEqual(["Item 2", "Item 3", "Item 4"]);
    // The grid does not follow the row, and the focus stays in the grid.
    expect(document.querySelector(".gridly-grid")?.contains(document.activeElement)).toBe(true);
    press("Last page");
    expect(names()).toEqual(["Item 8", "Item 1"]);
    act(() => cellAt(0, 0).focus());
    undo();
    await waitFor(() => expect(where()).toBe("Page 1 of 3"));
    expect(document.activeElement).toBe(cellAt(0, 1));
  });

  it("keeps the focus in the grid when a paste moves its row to another page", async () => {
    show({ defaultSorting: [{ id: "qty", desc: false }] });
    await paste([0, 1], "99");
    expect(names()).toEqual(["Item 2", "Item 3", "Item 4"]);
    expect(document.querySelector(".gridly-grid")?.contains(document.activeElement)).toBe(true);
  });

  it("counts errors on other pages and goes to them one by one", async () => {
    show();
    await paste([0, 1], "a\n2\n3\n4\nb\n6\n7\nc");
    press("2 errors on other pages");
    expect(where()).toBe("Page 2 of 3");
    expect(document.activeElement).toBe(cellAt(1, 1));
    press("2 errors on other pages");
    expect(where()).toBe("Page 3 of 3");
    press("2 errors on other pages");
    expect(where()).toBe("Page 1 of 3");
  });

  it("goes to a cell a filter hides, on whatever page it then is", async () => {
    show({ defaultColumnFilters: [{ id: "name", value: "Item 1" }] });
    expect(names()).toEqual(["Item 1"]);
    act(() => void latest.form.goToCell({ rowId: "r8", columnId: "name" }));
    await waitFor(() => expect(where()).toBe("Page 3 of 3"));
    expect(document.activeElement).toBe(cellAt(1, 0));
  });

  it("goes to the page of a new row, and back when the last page empties", async () => {
    show({}, { createRow: () => ({ id: "new", name: "", qty: 0 }) });
    act(() => cellAt(0, 0).focus());
    act(() => void latest.form.addRows());
    await waitFor(() => expect(where()).toBe("Page 3 of 3"));
    expect(names()).toEqual(["Item 7", "Item 8", ""]);
    act(() => void latest.form.deleteRows(["new", "r7", "r8"]));
    expect(where()).toBe("Page 2 of 2");
    expect(names()).toEqual(["Item 4", "Item 5", "Item 6"]);
  });

  it("finds and replaces on every page", async () => {
    show();
    act(() => cellAt(0, 0).focus());
    key("f", { ctrlKey: true });
    fireEvent.change(screen.getByRole("textbox", { name: "Find" }), {
      target: { value: "Item 5" },
    });
    await waitFor(() => expect(where()).toBe("Page 2 of 3"));
    expect(cellAt(1, 0).className).toContain("gridly-cell-match");
    expect(cellAt(0, 0).className).not.toContain("gridly-cell-match");
  });
});

describe("selection with pages", () => {
  it("lets keys and Ctrl+A stop at the edge of the page", async () => {
    show();
    select([2, 0]);
    key("ArrowDown");
    expect(document.activeElement).toBe(cellAt(2, 0));
    key("End", { ctrlKey: true });
    expect(document.activeElement).toBe(cellAt(2, 1));
    key("a", { ctrlKey: true });
    key("Delete");
    expect(latest.form.data.map((row) => row.name)).toEqual([
      "",
      "",
      "",
      ...rows.slice(3).map((row) => row.name),
    ]);
  });

  it("drops the selected cells with their page, so a cut only takes what is seen", async () => {
    const onCellSelectionChange = vi.fn();
    show({ onCellSelectionChange });
    select([0, 0], [2, 1]);
    press("Next page");
    expect(onCellSelectionChange).toHaveBeenLastCalledWith([]);
    await cut([0, 0]);
    expect(latest.form.changes).toHaveLength(1);
  });

  it("selects the rows of the page, then of all pages", () => {
    const onRowSelectionChange = vi.fn();
    show({ onRowSelectionChange });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
    expect(onRowSelectionChange).toHaveBeenLastCalledWith(["r1", "r2", "r3"]);
    press("Select all 8 rows");
    expect(onRowSelectionChange).toHaveBeenLastCalledWith(rows.map(({ id }) => id));
    expect(screen.queryByRole("button", { name: "Select all 8 rows" })).toBeNull();
    press("Next page");
    expect(screen.getByRole("checkbox", { name: "Select row 4" })).toHaveProperty("checked", true);
  });

  it("adds up the rows of all pages", () => {
    const columns: GridColumnDef<Product>[] = [
      { id: "name", header: "Name" },
      { id: "qty", header: "Qty", summary: "sum" },
    ];
    show({ columns });
    expect(document.querySelector(".gridly-summary-value")?.textContent).toBe("36");
  });
});

describe("ticked rows without a toolbar", () => {
  const counted = () => document.querySelector(".gridly-pagination .gridly-selection-count");

  it("are counted under the grid, over all pages, and can be unticked", () => {
    show({ selectableRows: true });
    expect(counted()?.textContent).toBe("");
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
    expect(counted()?.textContent).toBe("3 rows selected");
    press("Select all 8 rows");
    expect(counted()?.textContent).toBe("8 rows selected");
    press("Clear selection");
    expect(counted()?.textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("checkbox", { name: "Select all rows on this page" }),
    );
  });

  it.each([
    ["a toolbar", { toolbar: true }],
    ["renderSelectionActions", { renderSelectionActions: () => null }],
  ])("are not counted twice with %s", (_, props) => {
    show({ selectableRows: true, ...props });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
    press("Select all 8 rows");
    expect(counted()).toBeNull();
    expect(document.querySelectorAll(".gridly-selection-count")).toHaveLength(1);
    expect(document.querySelector(".gridly-selection-count")?.textContent).toBe("8 rows selected");
  });
});
