// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KeyTryout } from "@/components/docs/key-tryout";

// An open find bar has a status of its own, inside the grid.
const says = () => screen.getAllByRole("status").at(-1)?.textContent;

describe("trying a key", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
    render(createElement(KeyTryout));
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const press = (init: { key: string; ctrlKey?: boolean; shiftKey?: boolean }) =>
    fireEvent.keyDown(document.activeElement ?? document.body, init);

  it("names the shortcut that was pressed", () => {
    expect(says()).toContain("Try a key");
    screen.getByRole("gridcell", { name: "Maya Chen" }).focus();
    press({ key: "ArrowDown" });
    expect(says()).toContain("Move one cell");
    press({ key: "ArrowDown", shiftKey: true });
    expect(says()).toContain("Select a range");
    press({ key: "z", ctrlKey: true });
    expect(says()).toContain("Undo");
    press({ key: "ArrowDown", ctrlKey: true });
    expect(says()).toContain("Go to the edge");
    press({ key: "End" });
    expect(says()).toContain("First or last column");
    press({ key: "Delete" });
    expect(says()).toContain("Empty the cells");
    press({ key: "a", ctrlKey: true });
    expect(says()).toContain("Select all cells");
  });

  it("names the keys of the find bar and the right-click menu", () => {
    const cell = screen.getByRole("gridcell", { name: "Maya Chen" });
    cell.focus();
    press({ key: "F10", shiftKey: true });
    expect(says()).toContain("Open the right-click menu");
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    fireEvent.keyDown(cell, { key: "f", ctrlKey: true });
    expect(says()).toContain("Find and replace");
    fireEvent.keyDown(screen.getByLabelText("Find"), { key: "Enter", shiftKey: true });
    expect(says()).toContain("Previous match");
  });

  it("tells an open editor from a cell", () => {
    screen.getByRole("gridcell", { name: "Maya Chen" }).focus();
    press({ key: "F2" });
    expect(says()).toContain("Edit the cell");
    fireEvent.keyDown(screen.getByLabelText("Cell editor"), { key: "Escape" });
    expect(says()).toContain("Close without saving");
    press({ key: "Escape" });
    expect(says()).toContain("Clear the selection");
  });

  it("tells the sort button from the menu button", () => {
    fireEvent.keyDown(screen.getByRole("button", { name: "Name" }), { key: "Enter" });
    expect(says()).toContain("Change sorting");
    fireEvent.keyDown(screen.getByRole("button", { name: "Name column options" }), { key: "Enter" });
    expect(says()).toContain("Open the column menu");
  });
});
