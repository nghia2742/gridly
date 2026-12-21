// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { EditGrid as Grid } from "../testing/editGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import type { GridColumnDef } from "./types.js";

beforeAll(stubGridLayout);
afterEach(cleanup);

type User = { id: string; name: string; age: number };
const users: User[] = [
  { id: "u1", name: "Alpha", age: 30 },
  { id: "u2", name: "Beta", age: 41 },
];
const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true },
  { id: "age", accessorKey: "age", header: "Age", editable: true },
  { id: "fixed", accessorKey: "id", header: "Fixed" },
];

const tdOf = (text: string) => screen.getByText(text).closest("td") as HTMLElement;
const editor = () => document.querySelector<HTMLInputElement>("td.gridly-cell-editing input");

function show(onDataChange = vi.fn()) {
  render(createElement(Grid<User>, { data: users, columns, getRowId: (r) => r.id, onDataChange }));
  return onDataChange;
}

/** A keydown as an IME produces it; jsdom's KeyboardEvent takes `keyCode` and `isComposing`. */
const ime = (init: KeyboardEventInit & { keyCode?: number }) => ({
  keyCode: 229,
  isComposing: true,
  ...init,
});

describe("IME composition in the editor", () => {
  it("does not commit when Enter confirms a composition", () => {
    const onDataChange = show();
    fireEvent.doubleClick(tdOf("Alpha"));
    const input = editor() as HTMLInputElement;
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "Nguyễ" } });
    fireEvent.keyDown(input, ime({ key: "Enter" }));
    expect(editor()).not.toBeNull();
    expect(onDataChange).not.toHaveBeenCalled();
  });

  it("does not commit on Safari's Enter, which comes after compositionend", async () => {
    const onDataChange = show();
    fireEvent.doubleClick(tdOf("Alpha"));
    const input = editor() as HTMLInputElement;
    fireEvent.change(input, { target: { value: "日本語" } });
    fireEvent.compositionEnd(input);
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229, isComposing: false });
    expect(editor()).not.toBeNull();
    expect(onDataChange).not.toHaveBeenCalled();
    // The next Enter is a real one.
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    await waitFor(() => expect(onDataChange).toHaveBeenCalledTimes(1));
    expect(editor()).toBeNull();
  });

  it("does not cancel the editor when Escape cancels a composition", () => {
    show();
    fireEvent.doubleClick(tdOf("Alpha"));
    fireEvent.keyDown(editor() as HTMLInputElement, ime({ key: "Escape", keyCode: 27 }));
    expect(editor()).not.toBeNull();
    fireEvent.keyDown(editor() as HTMLInputElement, { key: "Escape", keyCode: 27 });
    expect(editor()).toBeNull();
  });

  it("commits the composed text with the Enter that follows the composition", async () => {
    const onDataChange = show();
    fireEvent.doubleClick(tdOf("Alpha"));
    const input = editor() as HTMLInputElement;
    fireEvent.compositionStart(input);
    fireEvent.compositionUpdate(input, { data: "Vie" });
    fireEvent.change(input, { target: { value: "Việt" } });
    fireEvent.compositionEnd(input, { data: "Việt" });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13, isComposing: false });
    await waitFor(() => expect(onDataChange).toHaveBeenCalledTimes(1));
    expect(onDataChange.mock.calls[0]?.[0][0].name).toBe("Việt");
  });
});

describe("typing on a cell", () => {
  it("opens an empty editor with focus for a printable key and leaves the key to the browser", () => {
    show();
    const cell = tdOf("Alpha");
    fireEvent.click(cell);
    const proceeded = fireEvent.keyDown(cell, { key: "x", keyCode: 88 });
    expect(proceeded).toBe(true);
    const input = editor() as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("opens the editor for the key that starts an IME composition", () => {
    show();
    const cell = tdOf("Alpha");
    fireEvent.click(cell);
    fireEvent.keyDown(cell, { key: "Process", keyCode: 229, isComposing: false });
    const input = editor() as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    // The browser now sends the composition to the editor and the text stays.
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "あ" } });
    fireEvent.compositionEnd(input, { data: "あ" });
    expect(editor()?.value).toBe("あ");
  });

  it("keeps the old value when the editor is left without typing", () => {
    const onDataChange = show();
    const cell = tdOf("Alpha");
    fireEvent.click(cell);
    fireEvent.keyDown(cell, { key: "x" });
    fireEvent.blur(editor() as HTMLInputElement);
    expect(editor()).toBeNull();
    expect(onDataChange).not.toHaveBeenCalled();
    expect(screen.getByText("Alpha")).toBeTruthy();
  });

  it("replaces the old value when text was typed", async () => {
    const onDataChange = show();
    const cell = tdOf("Alpha");
    fireEvent.click(cell);
    fireEvent.keyDown(cell, { key: "Z" });
    const input = editor() as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Zed" } });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
    await waitFor(() => expect(onDataChange).toHaveBeenCalled());
    expect(onDataChange.mock.calls[0]?.[0][0].name).toBe("Zed");
  });

  it("does not open an editor on a read-only cell, with a shortcut key, or for a named key", () => {
    show();
    fireEvent.click(tdOf("u1"));
    fireEvent.keyDown(tdOf("u1"), { key: "x" });
    expect(editor()).toBeNull();
    const cell = tdOf("Alpha");
    fireEvent.click(cell);
    fireEvent.keyDown(cell, { key: "c", ctrlKey: true });
    fireEvent.keyDown(cell, { key: "Tab" });
    fireEvent.keyDown(cell, { key: "Shift" });
    expect(editor()).toBeNull();
  });

  it("does not let grid shortcuts run on keys inside a composition", () => {
    show();
    const cell = tdOf("Alpha");
    fireEvent.click(cell);
    fireEvent.keyDown(cell, ime({ key: "ArrowDown", keyCode: 40 }));
    expect(tdOf("Alpha").getAttribute("aria-current")).toBe("true");
    expect(editor()).toBeNull();
  });
});
