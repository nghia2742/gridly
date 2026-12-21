// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GridCore as Grid } from "../components/GridCore.js";
import { filterInput } from "../testing/columnMenu.js";
import {
  cellAt,
  edit,
  paste,
  productColumns,
  products,
  select,
  showForm,
  stubClipboard,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

beforeAll(stubGridLayout);
beforeEach(stubClipboard);
afterEach(cleanup);

const marked = (className: string) =>
  Array.from(document.querySelectorAll(`.${className}`)).map((cell) => cell.textContent);

describe("changed and invalid cells", () => {
  it("marks changed cells and invalid ones", async () => {
    showForm();
    await edit(0, 0, "Avocado");
    await paste([1, 1], "many");
    // The active cell would also hold its message.
    select([2, 0]);
    expect(marked("gridly-cell-changed")).toEqual(["Avocado", "many"]);
    expect(marked("gridly-cell-invalid")).toEqual(["many"]);
    expect(cellAt(1, 1).getAttribute("aria-invalid")).toBe("true");
    expect(cellAt(0, 0).hasAttribute("aria-invalid")).toBe(false);
  });

  it("describes the active invalid cell with its message", async () => {
    showForm();
    await paste([1, 1], "many");
    select([1, 1]);
    const cell = cellAt(1, 1);
    const message = document.getElementById(cell.getAttribute("aria-describedby") ?? "");
    expect(message?.className).toBe("gridly-cell-error");
    expect(message?.textContent).toBe("Invalid number");
    select([0, 0]);
    expect(cell.hasAttribute("aria-describedby")).toBe(false);
    expect(document.querySelector(".gridly-cell-error")).toBeNull();
  });

  it("keeps the markers on their cells through sorting and filtering", async () => {
    showForm({}, { defaultSorting: [{ id: "name", desc: true }] });
    // Sorted descending: Cherry, Banana, Apple.
    await paste([2, 1], "bad");
    expect(cellAt(2, 1).className).toContain("gridly-cell-invalid");
    fireEvent.change(filterInput(), { target: { value: "App" } });
    expect(cellAt(0, 0).textContent).toBe("Apple");
    expect(cellAt(0, 1).className).toContain("gridly-cell-invalid");
    expect(cellAt(0, 0).className).not.toContain("gridly-cell-changed");
  });

  it("adds nothing to a grid without a form", () => {
    render(
      createElement(Grid<(typeof products)[number]>, {
        data: products,
        columns: productColumns,
        getRowId: (row) => row.id,
      }),
    );
    expect(document.querySelector(".gridly-cell-changed, .gridly-cell-invalid")).toBeNull();
  });
});
