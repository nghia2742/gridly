// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shortcuts } from "@/components/docs/shortcuts";
import KeyboardDocsPage from "./page.js";

/** The line under the demo that holds the grid with this name. */
const says = (grid: string) =>
  screen.getByRole("grid", { name: grid }).closest("[data-ui]")!.querySelector(":scope > p")!
    .textContent;

const press = (init: { key: string; ctrlKey?: boolean; shiftKey?: boolean }) =>
  fireEvent.keyDown(document.activeElement ?? document.body, init);

const firstCell = (grid: string) =>
  screen
    .getByRole("grid", { name: grid })
    .querySelector<HTMLElement>("tbody td[role='gridcell']:not(.gridly-select-cell)")!;

describe("trying a key", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1200);
    render(createElement(KeyboardDocsPage));
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("names the shortcut under the grid and ticks it off in the list", () => {
    const grid = "People to move around in";
    expect(says(grid)).toContain("Keys you press show up here");
    firstCell(grid).focus();
    press({ key: "ArrowDown" });
    expect(says(grid)).toContain("Move one cell");
    press({ key: "ArrowDown", ctrlKey: true });
    expect(says(grid)).toContain("Go to the edge");
    press({ key: "End" });
    expect(says(grid)).toContain("First or last column");
    press({ key: "a", ctrlKey: true });
    expect(says(grid)).toContain("Select all cells");
    const tried = document.querySelectorAll("li[data-tried]");
    expect(tried).toHaveLength(4);
    expect(tried[0]!.textContent).toContain(shortcuts.move[0]!.action);
  });

  it("only names keys that do something in that table", () => {
    const grid = "People to move around in";
    firstCell(grid).focus();
    // This table is read-only.
    press({ key: "z", ctrlKey: true });
    press({ key: "F2" });
    expect(says(grid)).toContain("Keys you press show up here");
  });

  it("tells an open editor from a cell", () => {
    const grid = "Tasks to edit";
    firstCell(grid).focus();
    press({ key: "ArrowRight" });
    press({ key: "F2" });
    expect(says(grid)).toContain("Edit the cell");
    fireEvent.keyDown(screen.getByLabelText("Cell editor"), { key: "Escape" });
    expect(says(grid)).toContain("Close without saving");
  });

  it("tells the sort button from the menu button", () => {
    const grid = screen.getByRole("grid", { name: "Members to sort and filter" });
    const button = (name: string) =>
      [...grid.querySelectorAll("button")].find(
        (entry) => (entry.getAttribute("aria-label") ?? entry.textContent) === name,
      )!;
    fireEvent.keyDown(button("Name"), { key: "Enter" });
    expect(says("Members to sort and filter")).toContain("Change sorting");
    fireEvent.keyDown(button("Name column options"), { key: "Enter" });
    expect(says("Members to sort and filter")).toContain("Open the column menu");
  });
});
