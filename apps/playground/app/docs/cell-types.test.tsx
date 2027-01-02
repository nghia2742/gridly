// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import CellTypesDocsPage from "./cell-types/page.js";

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get: () => 400,
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get: () => 800,
    configurable: true,
  });
});

afterEach(cleanup);

/** The table with several types; its cells in reading order: name, score, team, active. */
const table = () => screen.getByRole("grid", { name: "One column for each cell type" });
const cell = (index: number) => within(table()).getAllByRole("gridcell")[index]!;

const paste = (text: string) =>
  fireEvent.paste(table(), { clipboardData: { getData: () => text } });

describe("cell types page", () => {
  it("reads out the stored value and its type for the active cell", () => {
    render(createElement(CellTypesDocsPage));
    const shown = () =>
      screen.getAllByRole("status").find((element) => /store/.test(element.textContent))!.textContent;
    expect(shown()).toBe("Select a cell to see what it stores.");

    for (const [index, expected] of [
      [0, 'Name stores "Maya Chen", a string.'],
      [1, "Score stores 42000, a number."],
      [2, 'Team stores "design", a string.'],
      [3, "Active stores true, a boolean."],
    ] as const) {
      fireEvent.mouseDown(cell(index));
      expect(shown()).toBe(expected);
    }

    // What the page says about bad text: it stays, as text.
    fireEvent.mouseDown(cell(1));
    paste("38,500");
    expect(shown()).toBe('Score stores "38,500", a string.');
    expect(cell(1).getAttribute("aria-invalid")).toBe("true");
    expect(document.querySelector(".gridly-cell-error")?.textContent).toBe("Invalid number");
  });

  it("links to the request form in a new tab", () => {
    render(createElement(CellTypesDocsPage));
    const link = screen.getByRole("link", { hidden: true, name: /request a cell type/ });
    expect(link.getAttribute("href")).toBe(
      "https://github.com/nghia2742/gridly/issues/new?template=cell_type_request.yml",
    );
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("shows the settings, the code and the paste results of the picked type", () => {
    render(createElement(CellTypesDocsPage));
    const picker = screen.getByRole("group", { name: "Cell type" });
    const reads = () => screen.getByRole("table", { name: "What a paste reads" }).textContent;
    const press = (name: string) =>
      fireEvent.click(screen.getByRole("button", { name }));

    expect(within(picker).getAllByRole("button")).toHaveLength(16);
    expect(reads()).toContain('"4155550132"');
    press("VN");
    expect(screen.getByRole("grid", { name: "A phone column" })).toBeTruthy();

    fireEvent.click(within(picker).getByRole("button", { name: "date" }));
    expect(reads()).toContain("Ambiguous date");
    press("Day first");
    expect(reads()).toContain('"2026-02-01"');
    expect(document.body.textContent).toContain('dateOrder: "dmy"');

    // Every type renders and reads its samples.
    for (const button of within(picker).getAllByRole("button")) {
      fireEvent.click(button);
      expect(reads()).toContain("Pasted text");
    }
  });
});
