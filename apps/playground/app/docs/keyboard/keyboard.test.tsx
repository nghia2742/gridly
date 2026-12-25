// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KeyTryout } from "@/components/docs/key-tryout";

const says = () => screen.getByRole("status").textContent;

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
