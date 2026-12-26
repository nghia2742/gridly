// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { EditGrid } from "../testing/editGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

// A custom cell may render its own control. Keys typed there belong to the control.
type Row = { id: string; a: string; b: string };
const rows: Row[] = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, a: `a${i}`, b: `b${i}` }));

beforeAll(stubGridLayout);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const keys: [name: string, init: KeyboardEventInit][] = [
  ["Delete", { key: "Delete" }],
  ["Backspace", { key: "Backspace" }],
  ["Ctrl+Z", { key: "z", ctrlKey: true }],
  ["Ctrl+Y", { key: "y", ctrlKey: true }],
  ["Ctrl+C", { key: "c", ctrlKey: true }],
  ["Ctrl+X", { key: "x", ctrlKey: true }],
  ["Ctrl+A", { key: "a", ctrlKey: true }],
  ["Ctrl+F", { key: "f", ctrlKey: true }],
  ["ArrowUp", { key: "ArrowUp" }],
  ["ArrowDown", { key: "ArrowDown" }],
  ["ArrowLeft", { key: "ArrowLeft" }],
  ["ArrowRight", { key: "ArrowRight" }],
  ["Shift+ArrowDown", { key: "ArrowDown", shiftKey: true }],
  ["Home", { key: "Home" }],
  ["End", { key: "End" }],
  ["Enter", { key: "Enter" }],
  ["Tab", { key: "Tab" }],
  ["F2", { key: "F2" }],
  ["Escape", { key: "Escape" }],
  ["Shift+Space", { key: " ", shiftKey: true }],
  ["a letter", { key: "q" }],
];

/** A grid with one edit already made, so that undo has something to take back. */
function setup(tag: "input" | "select" | "textarea") {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { userAgent: navigator.userAgent, clipboard: { writeText } });
  const onDataChange = vi.fn();
  render(
    createElement(EditGrid<Row>, {
      data: rows,
      getRowId: (row) => row.id,
      onDataChange,
      columns: [
        { id: "a", header: "A", editable: true },
        {
          id: "b",
          header: "B",
          editable: true,
          cell: ({ row }) => createElement(tag, { "aria-label": `Own control ${row.id}` }),
        },
      ],
    }),
  );
  fireEvent.mouseDown(screen.getByText("a1").closest("td")!);
  fireEvent.keyDown(document.activeElement!, { key: "Delete" });
  expect(onDataChange).toHaveBeenCalledTimes(1);
  const control = screen.getByLabelText("Own control r2");
  control.focus();
  return { control, onDataChange, writeText };
}

/** Everything a shortcut could move: the active cell, the selection and the editor. */
const gridState = () => [
  document.querySelector(".gridly-cell-active")?.outerHTML,
  document.querySelectorAll('[aria-selected="true"]').length,
  document.querySelector(".gridly-editor-input"),
];

describe.each(["input", "select", "textarea"] as const)("keys in a cell's own <%s>", (tag) => {
  it.each(keys)("leaves %s to the control", (_name, init) => {
    const { control, onDataChange, writeText } = setup(tag);
    const before = gridState();
    // Not prevented: the browser still does what the key does in the control.
    expect(fireEvent.keyDown(control, init)).toBe(true);
    expect(gridState()).toEqual(before);
    expect(onDataChange).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(control);
  });
});
