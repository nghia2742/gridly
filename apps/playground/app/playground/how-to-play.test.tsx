// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import PlaygroundPage from "./page.js";

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get() {
      return 400;
    },
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get() {
      return 800;
    },
    configurable: true,
  });
});

const cellAt = (index: number) =>
  document.querySelectorAll("tr.gridly-row:has(td)")[0]!.querySelectorAll("td")[
    index
  ] as HTMLElement;
const section = () => screen.getByRole("region", { name: "How to play" });
const progress = () => within(section()).getByRole("status").textContent;
/** The titles of the ticked steps, in every tab. */
const ticked = () =>
  Array.from(section().querySelectorAll("[data-done]"), (box) =>
    box.parentElement?.textContent?.replace("Done:", ""),
  );

const paste = (cell: HTMLElement, text: string) =>
  fireEvent.paste(cell, { clipboardData: { getData: () => text } });

function open() {
  window.history.replaceState(null, "", "/playground?rows=100&asyncEmail=0");
  render(createElement(PlaygroundPage));
}

describe("how to play", () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/playground");
  });

  it("shows every step before JavaScript runs", () => {
    const html = renderToString(createElement(PlaygroundPage));
    expect(html).not.toContain('id="play-tab-');
    expect(html).not.toMatch(/id="play-panel-[a-z]+"[^>]* hidden/);
    for (const title of ["Edit a cell", "Drag a range", "Open the column menu", "Save once"]) {
      expect(html).toContain(title);
    }
  });

  it("switches tabs with the arrow keys", () => {
    open();
    const tab = (name: string) => within(section()).getByRole("tab", { name });
    expect(within(section()).getByRole("tabpanel").textContent).toContain("Edit a cell");
    fireEvent.keyDown(tab("Edit"), { key: "ArrowRight" });
    expect(tab("Select and fill").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tab("Select and fill"));
    expect(within(section()).getByRole("tabpanel").textContent).toContain("Drag a range");
    fireEvent.keyDown(tab("Select and fill"), { key: "End" });
    fireEvent.keyDown(tab("Save"), { key: "ArrowRight" });
    expect(tab("Edit").getAttribute("aria-selected")).toBe("true");
  });

  it("ticks an edit, a paste and an undo only when each happens", async () => {
    open();
    expect(progress()).toBe("0 of 12 done");

    // Nothing to undo yet.
    fireEvent.keyDown(cellAt(0), { key: "z", ctrlKey: true });
    fireEvent.doubleClick(cellAt(0));
    fireEvent.keyDown(screen.getByLabelText("Cell editor"), { key: "Escape" });
    expect(progress()).toBe("0 of 12 done");

    fireEvent.doubleClick(cellAt(0));
    const input = screen.getByLabelText("Cell editor");
    fireEvent.change(input, { target: { value: "Maya Updated" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(ticked()).toEqual(["1. Edit a cell"]));

    fireEvent.mouseDown(cellAt(2));
    paste(cellAt(2), "Writer");
    expect(ticked()).toContain("2. Paste from a spreadsheet");
    expect(ticked()).not.toContain("3. Undo it");

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(ticked()).toContain("3. Undo it");
    expect(progress()).toBe("3 of 12 done");
  });

  it("ticks a selected range and a copy", () => {
    open();
    fireEvent.pointerDown(cellAt(0));
    fireEvent.mouseDown(cellAt(0));
    fireEvent.keyDown(cellAt(0), { key: "ArrowDown", shiftKey: true });
    expect(ticked()).toEqual(["1. Drag a range"]);
    fireEvent.copy(cellAt(0));
    expect(ticked()).toContain("3. Copy or cut");
  });

  it("ticks the column menu, a pin, and bringing a hidden column back", () => {
    open();
    const options = (name: string) =>
      fireEvent.click(screen.getByRole("button", { name: `${name} column options` }));
    options("Email");
    expect(ticked()).toEqual(["1. Open the column menu"]);
    fireEvent.click(screen.getByRole("button", { name: "Hide column" }));
    expect(ticked()).not.toContain("3. Hide it, then bring it back");

    options("Role");
    fireEvent.click(screen.getByRole("button", { name: /^All columns/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Email" }));
    expect(ticked()).toContain("3. Hide it, then bring it back");
    fireEvent.click(screen.getByRole("button", { name: "Back from all columns" }));
    fireEvent.click(screen.getByRole("button", { name: "Pin left" }));
    expect(ticked()).toContain("2. Pin or drag a column");
  });

  it("ticks a bad paste, going to it from the list and saving", async () => {
    open();
    await waitFor(() => expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("101"));
    fireEvent.mouseDown(cellAt(6));
    paste(cellAt(6), "abc");
    await waitFor(() => expect(ticked()).toContain("1. Paste a bad value"));

    fireEvent.click(screen.getByRole("button", { name: /^Row 1, Score:/ }));
    expect(ticked()).toContain("2. Find it in the error list");

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(ticked()).not.toContain("3. Save once");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    fireEvent.doubleClick(cellAt(0));
    const input = screen.getByLabelText("Cell editor");
    fireEvent.change(input, { target: { value: "Maya Saved" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(cellAt(0).textContent).toBe("Maya Saved"));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(ticked()).toContain("3. Save once"), { timeout: 3_000 });
  });
});
