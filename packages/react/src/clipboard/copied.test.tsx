// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Grid } from "../components/Grid.js";
import type { GridColumnDef } from "../components/types.js";
import { useGridForm, type GridForm } from "../form/useGridForm.js";
import { cellAt, select } from "../testing/formGrid.js";
import { stubGridLayout } from "../testing/gridLayout.js";

type Row = { id: string; german: number; english: number; plain: number; note: string };

const format = { style: "currency", currency: "EUR", decimals: 3 } as const;
const columns: GridColumnDef<Row>[] = [
  { id: "german", editor: "number", format, locale: "de-DE", editable: true },
  { id: "english", editor: "number", format, editable: true },
  { id: "plain", editor: "number", editable: true },
  { id: "note", editable: true },
];
const rows: Row[] = [
  { id: "1", german: 1.234, english: 2.345, plain: 3.456, note: "" },
  { id: "2", german: 5, english: 6, plain: 7, note: "" },
];

let form: GridForm<Row>;
let clipboard = "";

function Harness() {
  form = useGridForm<Row>({ initialData: rows, columns, getRowId: (row) => row.id });
  return createElement(Grid<Row>, form.gridProps);
}

async function copy(from: [number, number], to = from) {
  select(from, to);
  fireEvent.keyDown(document.activeElement!, { key: "c", ctrlKey: true });
  await act(() => Promise.resolve());
}

function paste(at: [number, number], text = clipboard) {
  select(at);
  expect(cellAt(...at)).toBe(document.activeElement);
  fireEvent.paste(document.activeElement!, { clipboardData: { getData: () => text } });
}

beforeEach(() => {
  stubGridLayout();
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: (text: string) => {
        clipboard = text;
        return Promise.resolve();
      },
    },
    configurable: true,
  });
  render(createElement(Harness));
});
afterEach(cleanup);

describe("numbers copied between columns with other separators", () => {
  it("stay the same number", async () => {
    await copy([0, 0], [0, 2]);
    // What other programs get does not change.
    expect(clipboard).toBe("1,234\t2.345\t3.456");
    paste([1, 1], clipboard);
    // The clipboard of Windows ends its lines in another way.
    expect(form.data[1]).toMatchObject({ english: 1.234, plain: 2.345, note: "3.456" });
    await copy([0, 1], [1, 1]);
    paste([0, 0], clipboard.replace("\n", "\r\n") + "\r\n");
    expect(form.data.map((row) => row.german)).toEqual([2.345, 1.234]);
    expect(form.errors).toEqual([]);
  });

  it("fill a larger selection", async () => {
    await copy([0, 2]);
    select([0, 0], [1, 0]);
    fireEvent.paste(document.activeElement!, { clipboardData: { getData: () => clipboard } });
    expect(form.data.map((row) => row.german)).toEqual([3.456, 3.456]);
  });

  it("are read as text again once something else can have been copied", async () => {
    const others = [
      () => fireEvent.blur(window),
      () => fireEvent(document.body, new Event("copy", { bubbles: true })),
      () => fireEvent(document.body, new Event("cut", { bubbles: true })),
    ];
    for (const other of others) {
      await copy([0, 0]);
      other();
      paste([1, 1]);
      expect(form.data[1]?.english).toBe(1234);
      act(() => void form.undo());
    }
    await copy([0, 0]);
    paste([1, 1], "1,235");
    expect(form.data[1]?.english).toBe(1235);
  });
});
