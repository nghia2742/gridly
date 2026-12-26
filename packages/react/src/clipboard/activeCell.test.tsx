// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cellAt,
  edit,
  fillTo,
  latest,
  paste,
  select,
  showForm,
  undo,
} from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());

beforeAll(stubGridLayout);
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText, readText: () => Promise.resolve("Kiwi") },
    configurable: true,
  });
});
afterEach(cleanup);

const names = () => latest.form.data.map((row) => row.name);
const key = (name: string, extra: object = {}) =>
  act(async () => void fireEvent.keyDown(document.activeElement!, { key: name, ...extra }));
const copy = () => key("c", { ctrlKey: true });
/** The grid drops its selection after every change of data. */
const nothingSelected = () =>
  waitFor(() => expect(document.querySelector('td[aria-selected="true"]')).toBeNull());

describe("with nothing selected, the active cell", () => {
  it("is copied, cut and cleared after an edit committed with Enter", async () => {
    showForm();
    await edit(0, 0, "Apricot");
    await nothingSelected();
    expect(document.activeElement).toBe(cellAt(0, 0));
    await copy();
    expect(writeText).toHaveBeenLastCalledWith("Apricot");
    await key("Delete");
    expect(names()).toEqual(["", "Banana", "Cherry"]);
    undo();
    await nothingSelected();
    await key("x", { ctrlKey: true });
    await waitFor(() => expect(names()).toEqual(["", "Banana", "Cherry"]));
    expect(writeText).toHaveBeenLastCalledWith("Apricot");
  });

  it("is copied and cleared after a paste", async () => {
    showForm();
    await paste([0, 0], "Kiwi\nLime");
    await nothingSelected();
    await copy();
    expect(writeText).toHaveBeenLastCalledWith("Kiwi");
    await key("Backspace");
    expect(names()).toEqual(["", "Lime", "Cherry"]);
  });

  it("is copied after an undo", async () => {
    showForm();
    await edit(1, 0, "Blueberry");
    undo();
    await nothingSelected();
    await copy();
    expect(writeText).toHaveBeenLastCalledWith("Banana");
  });

  it("is what the right-click menu acts on, with headers too", async () => {
    showForm();
    await edit(0, 0, "Apricot");
    await nothingSelected();
    // Shift+F10 opens the menu on the active cell.
    await key("F10", { shiftKey: true });
    await act(async () => void fireEvent.click(screen.getByRole("menuitem", { name: "Copy" })));
    expect(writeText).toHaveBeenLastCalledWith("Apricot");
    await key("F10", { shiftKey: true });
    await act(
      async () => void fireEvent.click(screen.getByRole("menuitem", { name: "Copy with headers" })),
    );
    expect(writeText).toHaveBeenLastCalledWith("Name\nApricot");
  });

  it("has the fill handle", async () => {
    showForm();
    await edit(0, 1, "7");
    await nothingSelected();
    fillTo(2, 1);
    await waitFor(() => expect(latest.form.data.map((row) => row.qty)).toEqual([7, 7, 7]));
  });

  it("is left alone once Escape has dismissed it", async () => {
    showForm();
    select([0, 0]);
    await key("Escape");
    await copy();
    await key("Delete");
    expect(writeText).not.toHaveBeenCalled();
    expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
  });
});
