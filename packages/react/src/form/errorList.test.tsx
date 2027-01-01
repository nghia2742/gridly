// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { filterInput } from "../testing/columnMenu.js";
import {
  cellAt,
  edit,
  latest,
  paste,
  type Product,
  showForm,
  stubClipboard,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { GridErrorList } from "./GridErrorList.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

const withList = (limit?: number) => (form: typeof latest.form) =>
  createElement(GridErrorList<Product>, { form, ...(limit === undefined ? {} : { limit }) });
const items = () => screen.queryAllByRole("button", { name: /^Row / }).map((b) => b.textContent);
const cellOf = (rowId: string, columnId: string) => {
  const rowIndex = latest.form.data.findIndex((row) => row.id === rowId);
  return { rowIndex, columnIndex: columnId === "name" ? 0 : 1 };
};

describe("GridErrorList", () => {
  it("counts and lists errors in data order", async () => {
    showForm({}, {}, withList());
    expect(document.querySelector(".gridly-error-list-summary")!.textContent).toBe("No errors");
    await paste([0, 1], "x\n2\ny");
    expect(document.querySelector(".gridly-error-list-summary")!.textContent).toBe("2 errors");
    expect(items()).toEqual(["Row 1, Qty: Invalid number", "Row 3, Qty: Invalid number"]);
  });

  it("removes an error once it is fixed", async () => {
    showForm({}, {}, withList());
    await paste([1, 1], "x");
    await edit(1, 1, "5");
    expect(items()).toEqual([]);
    expect(document.querySelector(".gridly-error-list-summary")!.textContent).toBe("No errors");
  });

  it("counts errors past the limit without listing them", async () => {
    showForm({}, {}, withList(1));
    await paste([0, 1], "x\ny");
    expect(items()).toHaveLength(1);
    expect(screen.getByText("1 more not listed")).not.toBeNull();
  });

  it("goes to the cell of an error and focuses it", async () => {
    showForm({}, {}, withList());
    await paste([2, 1], "x");
    fireEvent.mouseDown(cellAt(0, 0));
    const button = screen.getByRole("button", { name: /^Row 3/ });
    button.focus();
    fireEvent.click(button);
    expect(document.activeElement).toBe(cellAt(2, 1));
    expect(cellAt(2, 1).className).toContain("gridly-cell-active");
  });

  it("reaches rows outside the rendered window", async () => {
    const many = Array.from({ length: 60 }, (_, index) => ({
      id: `p${index}`,
      name: `Item ${index}`,
      qty: index,
    }));
    showForm({ initialData: many }, {}, withList());
    act(() =>
      latest.form.gridProps.onDataChange(
        latest.form.data.map((row, index) =>
          index === 50 ? { ...row, qty: "bad" as never } : row,
        ),
      ),
    );
    expect(document.querySelector('tr[data-index="50"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Row 51/ }));
    expect(document.activeElement?.textContent).toContain("bad");
    expect(document.activeElement?.closest("tr")?.getAttribute("data-index")).toBe("50");
  });

  it("clears the filters that hide the row, then goes to the cell", async () => {
    showForm({}, {}, withList());
    await paste([0, 1], "x");
    fireEvent.change(filterInput(), { target: { value: "Ch" } });
    expect(cellAt(0, 0).textContent).toBe("Cherry");
    fireEvent.click(screen.getByRole("button", { name: /^Row 1/ }));
    const { rowIndex, columnIndex } = cellOf("p1", "qty");
    expect(document.activeElement).toBe(cellAt(rowIndex, columnIndex));
    expect(document.querySelectorAll("tr.gridly-row")).toHaveLength(3);
  });

  it("leaves focus alone when a controlled owner keeps its filters", async () => {
    showForm(
      {},
      { columnFilters: [{ id: "name", value: "Ch" }], onColumnFiltersChange: () => undefined },
      withList(),
    );
    act(() =>
      latest.form.gridProps.onDataChange(
        latest.form.data.map((row) => (row.id === "p1" ? { ...row, qty: "x" as never } : row)),
      ),
    );
    const button = screen.getByRole("button", { name: /^Row 1/ });
    button.focus();
    fireEvent.click(button);
    expect(document.activeElement).toBe(button);
    expect(document.querySelector(".gridly-cell-active")).toBeNull();
  });

  it("reports cells it cannot reach", () => {
    showForm();
    expect(latest.form.goToCell({ rowId: "nope", columnId: "name" })).toBe(false);
    expect(latest.form.goToCell({ rowId: "p1", columnId: "name" })).toBe(true);
  });
});
