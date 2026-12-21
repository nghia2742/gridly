import { expect } from "vitest";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { createElement, type ComponentProps, type ReactNode } from "react";
import { GridCore as Grid } from "../components/GridCore.js";
import type { GridColumnDef } from "../components/types.js";
import { useGridForm, type GridForm, type UseGridFormOptions } from "../form/useGridForm.js";
import { COLUMN, ROW } from "./gridLayout.js";

export type Product = { id: string; name: string; qty: number };

export const products: Product[] = [
  { id: "p1", name: "Apple", qty: 1 },
  { id: "p2", name: "Banana", qty: 2 },
  { id: "p3", name: "Cherry", qty: 3 },
];

export const productColumns: GridColumnDef<Product>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "qty", header: "Qty", editable: true },
];

/** The latest form returned by the hook in `showForm`. */
export const latest: { form: GridForm<Product> } = { form: undefined as never };

let clipboardText = "";

/** Stubs the clipboard; `paste` reads what was set last. */
export function stubClipboard(): void {
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: (text: string) => {
        clipboardText = text;
        return Promise.resolve();
      },
      readText: () => Promise.resolve(clipboardText),
    },
    configurable: true,
  });
}

/** Renders a Grid driven by `useGridForm`, plus anything `extra` returns. */
export function showForm(
  options: Partial<UseGridFormOptions<Product>> = {},
  gridProps: Partial<ComponentProps<typeof Grid<Product>>> = {},
  extra?: (form: GridForm<Product>) => ReactNode,
) {
  function Harness() {
    const form = useGridForm<Product>({
      initialData: products,
      columns: productColumns,
      getRowId: (row) => row.id,
      ...options,
    });
    latest.form = form;
    return createElement(
      "div",
      null,
      createElement(Grid<Product>, { ...form.gridProps, ...gridProps }),
      extra?.(form),
    );
  }
  return render(createElement(Harness));
}

/** Data cell by displayed row and column position. */
export const cellAt = (row: number, column: number) =>
  document.querySelector(`tr[data-index="${row}"]`)?.children[column] as HTMLElement;

const shortcut = (key: string, extra: object = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ctrlKey: true, ...extra });

export const undo = () => shortcut("z");
export const redo = () => shortcut("Z", { shiftKey: true });

export function select(from: [number, number], to: [number, number] = from): void {
  fireEvent.mouseDown(cellAt(...from));
  if (to !== from) fireEvent.mouseEnter(cellAt(...to));
  fireEvent.mouseUp(cellAt(...to));
}

/** Opens the built-in editor of a cell and types `text`, without committing. */
export function typeInto(row: number, column: number, text: string): HTMLInputElement {
  fireEvent.mouseDown(cellAt(row, column));
  fireEvent.doubleClick(cellAt(row, column));
  const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
  fireEvent.change(input, { target: { value: text } });
  return input;
}

/** Edits a cell with the built-in editor, presses Enter and waits for the editor to close. */
export async function edit(row: number, column: number, text: string): Promise<void> {
  fireEvent.keyDown(typeInto(row, column, text), { key: "Enter" });
  await waitFor(() => expect(document.querySelector(".gridly-editor-input")).toBeNull());
}

/** Pastes TSV text at a cell and waits for the clipboard read. */
export async function paste(at: [number, number], text: string): Promise<void> {
  clipboardText = text;
  select(at);
  const before = latest.form.data;
  shortcut("v");
  await waitFor(() => expect(latest.form.data).not.toBe(before));
}

/** Cuts a range and waits for the data to change. */
export async function cut(from: [number, number], to: [number, number] = from): Promise<void> {
  select(from, to);
  const before = latest.form.data;
  shortcut("x");
  await waitFor(() => expect(latest.form.data).not.toBe(before));
}

/** Drags the fill handle of the selection to a cell; needs `stubGridLayout`. */
export function fillTo(row: number, column: number): void {
  const handle = document.querySelector(".gridly-fill-handle") as HTMLElement;
  const at = { clientX: column * COLUMN + 50, clientY: ROW + row * ROW + 17, pointerId: 1 };
  fireEvent.pointerDown(handle, { button: 0, pointerId: 1, isPrimary: true });
  fireEvent.pointerMove(window, at);
  fireEvent.pointerUp(window, at);
}

/** Runs pending promise callbacks inside act. */
export const flush = () => act(() => Promise.resolve());
