// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { stubGridLayout } from "../testing/gridLayout.js";
import { GridCore } from "./GridCore.js";
import type { GridColumnDef } from "./types.js";

beforeAll(stubGridLayout);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Row = { id: string; name: string };
const rows: Row[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `r${index}`,
  name: `Row ${index}`,
}));
const columns: GridColumnDef<Row>[] = [{ id: "name", accessorKey: "name", header: "Name" }];

const renderGrid = (height?: number | string) =>
  render(
    createElement(GridCore<Row>, {
      data: rows,
      columns,
      getRowId: (row) => row.id,
      ...(height !== undefined ? { height } : {}),
    }),
  );
const root = () => document.querySelector(".gridly-grid") as HTMLElement;
const renderedRows = () => document.querySelectorAll("tbody tr[data-index]").length;

describe("Grid height", () => {
  it("defaults to 400px", () => {
    renderGrid();
    expect(root().style.height).toBe("400px");
  });

  it("treats a number as pixels", () => {
    renderGrid(250);
    expect(root().style.height).toBe("250px");
  });

  it("passes a CSS string through unchanged", () => {
    renderGrid("60vh");
    expect(root().style.height).toBe("60vh");
  });

  it("virtualizes inside a CSS-string height", () => {
    renderGrid("100%");
    expect(root().style.height).toBe("100%");
    expect(renderedRows()).toBeGreaterThan(0);
    expect(renderedRows()).toBeLessThan(50);
  });

  it("measures the real container rather than the 400px fallback", () => {
    // 3 rows of 35px fit in 105px; with overscan 0 only those render.
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains("gridly-grid") ? 105 : 35;
    });
    render(
      createElement(GridCore<Row>, {
        data: rows,
        columns,
        getRowId: (row) => row.id,
        height: "30vh",
        overscan: 0,
      }),
    );
    expect(renderedRows()).toBeLessThan(8);
  });
});
