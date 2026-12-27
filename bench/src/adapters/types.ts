import type { ReactNode } from "react";
import type { Row } from "../data.js";
import { sleep, waitFor } from "../measure.js";

export type Setup = { rows: Row[]; columns: number; form: boolean };

/** What differs between the grids. Rows and columns are counted from 0, as shown. */
export interface Adapter {
  element: ReactNode;
  cell: (row: number, column: number) => HTMLElement | null;
  /** Rows that pass the filter. */
  rowCount: () => number | undefined;
  scroller: () => HTMLElement;
  /** Bottom edge of the header: rows show below it. */
  bodyTop: () => number;
  rowElements: () => HTMLElement[];
  sort: (column: number) => void;
  filter: (column: number, text: string) => void;
  clearFilter: () => void;
  jumpToRow: (row: number) => void;
  /** Opens the editor of a cell and types `value`; `commitEdit` then saves it. */
  openEditor: (row: number, column: number, value: string) => Promise<void>;
  commitEdit: () => void;
}

/** Gridly only. */
export interface GridlyAdapter extends Adapter {
  focusCell: (row: number, column: number) => Promise<void>;
  press: (key: string) => void;
  paste: (text: string) => void;
}

/** Sets an input the way typing does, so React sees the change. */
export function typeInto(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export const key = (target: HTMLElement, name: string, ctrlKey = false) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key: name, ctrlKey, bubbles: true }));

/** A click on a cell, then a wait until the grid says it is the focused one. */
export async function clickCell(cell: () => HTMLElement | null, focused: () => boolean) {
  const target = cell()!;
  for (const type of ["mousedown", "mouseup", "click"]) {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
  }
  target.focus({ preventScroll: true });
  // The next key acts on the focused cell, which the grid has to have noted first.
  await waitFor(focused, "cell focused");
  await sleep();
}

export const query = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector);
