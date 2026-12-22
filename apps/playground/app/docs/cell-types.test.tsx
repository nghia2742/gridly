// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

/** Cells of the live grid in reading order: name, score, team, active. */
const cell = (index: number) => screen.getAllByRole("gridcell")[index]!;

const paste = (text: string) =>
  fireEvent.paste(screen.getByRole("grid"), { clipboardData: { getData: () => text } });

describe("cell types page", () => {
  it("reads out the stored value and its type for the active cell", () => {
    render(createElement(CellTypesDocsPage));
    const shown = () =>
      screen.getAllByRole("status").find((element) => element.tagName === "P")!.textContent;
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

  it("opens the request form in a new tab", () => {
    render(createElement(CellTypesDocsPage));
    const link = screen.getByRole("link", { name: /Request a cell type/ });
    expect(link.getAttribute("href")).toBe(
      "https://github.com/nghia2742/gridly/issues/new?template=cell_type_request.yml",
    );
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.textContent).toContain("opens in a new tab");
  });
});
