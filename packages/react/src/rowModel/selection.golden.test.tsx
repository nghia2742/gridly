// @vitest-environment jsdom

/**
 * Cell selection by keyboard and pointer, the sort cycle of a header, and rows added while
 * sorted. The expected values were recorded from the grid while TanStack Table still did this.
 */

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createElement, type ComponentProps } from "react";
import { Grid } from "../components/Grid.js";
import { GridCore } from "../components/GridCore.js";
import { useGridForm, type GridFormApi } from "../form/useGridForm.js";
import type { GridCellSelectionState, GridColumnDef } from "../components/types.js";

type Row = { id: string; a: string; b: number; c: string | null };
type Props = ComponentProps<typeof GridCore<Row>>;

beforeAll(() => {
  for (const [name, size] of [
    ["clientHeight", 400],
    ["clientWidth", 800],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, name, { get: () => size, configurable: true });
  }
});

afterEach(() => cleanup());

const data: Row[] = Array.from({ length: 8 }, (_, index) => ({
  id: `r${index}`,
  a: `a${(index * 3) % 8}`,
  b: (index * 5) % 8,
  c: index % 3 === 0 ? null : `c${index}`,
}));
const columns: GridColumnDef[] = [
  { id: "a", header: "A" },
  { id: "b", header: "B" },
  { id: "c", header: "C" },
];

function setup(extra: Partial<Props> = {}) {
  const selections: GridCellSelectionState[] = [];
  const view = render(
    createElement(GridCore<Row>, {
      data,
      columns,
      getRowId: (row: Row) => row.id,
      height: 100_000,
      overscan: 100,
      onCellSelectionChange: (next) => selections.push(next),
      ...extra,
    }),
  );
  const rows = () => Array.from(view.container.querySelectorAll("tbody tr.gridly-row"));
  const cell = (row: number, column: number) =>
    rows()[row]!.querySelectorAll<HTMLElement>("td")[column]!;
  const grid = view.container.querySelector<HTMLElement>(".gridly-grid")!;
  const press = (row: number, column: number, init: object = {}) => {
    fireEvent.mouseDown(cell(row, column), { button: 0, buttons: 1, ...init });
    fireEvent.mouseUp(cell(row, column), init);
  };
  const key = (name: string, init: object = {}) =>
    fireEvent.keyDown(document.activeElement ?? grid, { key: name, ...init });
  /** The selected cells as a map, one line of dots and marks per row. */
  const marks = () =>
    rows()
      .map((row) =>
        Array.from(row.querySelectorAll("td"))
          .map((td) => (td.getAttribute("aria-selected") === "true" ? "#" : "."))
          .join(""),
      )
      .join(" ");
  const last = () =>
    (selections.at(-1) ?? [])
      .map(
        (range) =>
          `${range.anchorRowId}${range.anchorColumnId}:${range.focusRowId}${range.focusColumnId}` +
          (range.operation === "exclude" ? "-" : ""),
      )
      .join(" ");
  const state = () => `${marks()} | ${last()}`;
  return { view, rows, cell, grid, press, key, state, selections };
}

describe("selection by keyboard", () => {
  it("extends with Shift and the arrows, clamped at the edges", () => {
    const { press, key, state, selections } = setup();
    press(1, 1);
    const seen = [state()];
    for (const name of ["ArrowDown", "ArrowRight", "ArrowRight", "ArrowUp", "ArrowUp", "ArrowUp"]) {
      key(name, { shiftKey: true });
      seen.push(state());
    }
    key("ArrowLeft", { shiftKey: true });
    key("ArrowLeft", { shiftKey: true });
    key("ArrowLeft", { shiftKey: true });
    seen.push(state(), String(selections.length));
    expect(seen).toMatchInlineSnapshot(`
      [
        "... .#. ... ... ... ... ... ... | r1b:r1b",
        "... .#. .#. ... ... ... ... ... | r1b:r2b",
        "... .## .## ... ... ... ... ... | r1b:r2c",
        "... .## .## ... ... ... ... ... | r1b:r2c",
        "... .## ... ... ... ... ... ... | r1b:r1c",
        ".## .## ... ... ... ... ... ... | r1b:r0c",
        ".## .## ... ... ... ... ... ... | r1b:r0c",
        "##. ##. ... ... ... ... ... ... | r1b:r0a",
        "7",
      ]
    `);
  });

  it("extends by jumps and selects everything", () => {
    const { press, key, state } = setup();
    press(2, 1);
    const seen: string[] = [];
    for (const [name, init] of [
      ["End", {}],
      ["Home", {}],
      ["PageDown", {}],
      ["PageUp", {}],
      ["End", { ctrlKey: true }],
      ["Home", { ctrlKey: true }],
    ] as const) {
      key(name, { shiftKey: true, ...init });
      seen.push(state());
    }
    key("a", { ctrlKey: true });
    seen.push(state());
    key("Escape");
    seen.push(state());
    expect(seen).toMatchInlineSnapshot(`
      [
        "... ... .## ... ... ... ... ... | r2b:r2c",
        "... ... ##. ... ... ... ... ... | r2b:r2a",
        "... ... ##. ##. ##. ##. ##. ##. | r2b:r7a",
        "##. ##. ##. ... ... ... ... ... | r2b:r0a",
        "... ... .## .## .## .## .## .## | r2b:r7c",
        "##. ##. ##. ... ... ... ... ... | r2b:r0a",
        "### ### ### ### ### ### ### ### | r0a:r7c",
        "... ... ... ... ... ... ... ... | ",
      ]
    `);
  });

  it("moves the last of several ranges, also one that excludes", () => {
    const { press, key, state } = setup();
    press(0, 0);
    press(3, 2, { shiftKey: true });
    press(1, 1, { ctrlKey: true });
    const seen = [state()];
    key("ArrowDown", { shiftKey: true });
    seen.push(state());
    expect(seen).toMatchInlineSnapshot(`
      [
        "### #.# ### ### ... ... ... ... | r0a:r3c r1b:r1b-",
        "### #.# #.# ### ... ... ... ... | r0a:r3c r1b:r2b-",
      ]
    `);
  });
});

describe("selection by pointer", () => {
  it("drags, Shift+clicks and Ctrl+clicks", () => {
    const { cell, press, state } = setup();
    const seen: string[] = [];
    fireEvent.mouseDown(cell(1, 0), { button: 0, buttons: 1 });
    fireEvent.mouseEnter(cell(2, 1), { buttons: 1 });
    fireEvent.mouseEnter(cell(3, 1), { buttons: 1 });
    fireEvent.mouseUp(cell(3, 1));
    seen.push(state());
    fireEvent.mouseEnter(cell(5, 2));
    seen.push(state());
    press(5, 2, { shiftKey: true });
    seen.push(state());
    press(7, 0, { ctrlKey: true });
    seen.push(state());
    press(6, 2, { shiftKey: true });
    seen.push(state());
    press(2, 1, { ctrlKey: true });
    seen.push(state());
    press(2, 1, { metaKey: true });
    seen.push(state());
    press(4, 1);
    seen.push(state());
    expect(seen).toMatchInlineSnapshot(`
      [
        "... ##. ##. ##. ... ... ... ... | r1a:r3b",
        "... ##. ##. ##. ... ... ... ... | r1a:r3b",
        "... ### ### ### ### ### ... ... | r1a:r5c",
        "... ### ### ### ### ### ... #.. | r1a:r5c r7a:r7a",
        "... ### ### ### ### ### ### ### | r1a:r5c r7a:r6c",
        "... ### #.# ### ### ### ### ### | r1a:r5c r7a:r6c r2b:r2b-",
        "... ### ### ### ### ### ### ### | r1a:r5c r7a:r6c r2b:r2b- r2b:r2b",
        "... ... ... ... .#. ... ... ... | r4b:r4b",
      ]
    `);
  });

  it("copies the regions of several ranges in their order", async () => {
    const written: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: (text: string) => Promise.resolve(void written.push(text)) },
    });
    const { press, key } = setup();
    press(5, 1);
    press(6, 2, { shiftKey: true });
    press(0, 0, { ctrlKey: true });
    press(2, 2, { shiftKey: true });
    press(1, 1, { ctrlKey: true });
    await act(async () => void key("c", { ctrlKey: true }));
    expect(written).toMatchInlineSnapshot(`
      [
        "a0	0	

      a3

      c1

      a6	2	c2

      1	c5
      6	",
      ]
    `);
  });

  it("keeps corners across a sort, and drops a range whose corner is filtered out", () => {
    const { view, press, state } = setup({ columns });
    press(1, 0);
    press(3, 1, { shiftKey: true });
    const seen = [state()];
    const render = (extra: Partial<Props>) =>
      view.rerender(
        createElement(GridCore<Row>, {
          data,
          columns,
          getRowId: (row: Row) => row.id,
          height: 100_000,
          overscan: 100,
          ...extra,
        }),
      );
    // Controlled from here on, so that the same ranges are shown with another order.
    const ranges = [
      { anchorRowId: "r1", anchorColumnId: "a", focusRowId: "r3", focusColumnId: "b" },
    ];
    render({ cellSelection: ranges, sorting: [{ id: "a", desc: false }] });
    seen.push(state());
    render({ cellSelection: ranges, columnFilters: [{ id: "c", value: "c" }] });
    seen.push(state());
    render({ cellSelection: ranges, columnOrder: ["b", "c", "a"] });
    seen.push(state());
    render({ cellSelection: ranges, columnPinning: { left: ["c"], right: ["a"] } });
    seen.push(state());
    render({ cellSelection: ranges, columnVisibility: { b: false } });
    seen.push(state());
    expect(seen).toMatchInlineSnapshot(`
      [
        "... ##. ##. ##. ... ... ... ... | r1a:r3b",
        "... ##. ##. ##. ... ... ... ... | r1a:r3b",
        "... ... ... ... ... | r1a:r3b",
        "... ### ### ### ... ... ... ... | r1a:r3b",
        "... .## .## .## ... ... ... ... | r1a:r3b",
        ".. .. .. .. .. .. .. .. | r1a:r3b",
      ]
    `);
  });

  it("is reset when the data changes, and says so", async () => {
    const { view, press, state, selections } = setup();
    press(1, 0);
    await act(async () =>
      view.rerender(
        createElement(GridCore<Row>, {
          data: [...data],
          columns,
          getRowId: (row: Row) => row.id,
          height: 100_000,
          overscan: 100,
          onCellSelectionChange: (next) => selections.push(next),
        }),
      ),
    );
    expect([state(), selections.length]).toMatchInlineSnapshot(`
      [
        "... ... ... ... ... ... ... ... | ",
        2,
      ]
    `);
  });
});

/** The control that sorts the column with this title. */
const header = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`th[data-column-id="${name.toLowerCase()}"] button`)!;

describe("the sort cycle of a header", () => {
  it("goes through the directions, with Shift for several columns", () => {
    const onSortingChange = vi.fn();
    const empty = data.map((row) => ({ ...row, c: row.c === null ? null : row.c }));
    const { view } = setup({ data: empty, onSortingChange });
    const seen: string[] = [];
    const click = (name: string, shiftKey = false) => {
      fireEvent.click(header(view.container, name), { shiftKey });
      seen.push(
        `${name}${shiftKey ? "+" : ""}: ` +
          (onSortingChange.mock.lastCall![0] as { id: string; desc: boolean }[])
            .map((sort) => `${sort.id}${sort.desc ? "↓" : "↑"}`)
            .join(" "),
      );
    };
    // Text starts ascending, numbers descending; a column that starts empty goes by its values.
    for (const name of ["A", "A", "A", "B", "B", "B", "C", "C", "C"]) click(name);
    click("A");
    click("B", true);
    click("C", true);
    click("B", true);
    click("B", true);
    click("B", true);
    click("B");
    click("C", true);
    click("C");
    expect(seen).toMatchInlineSnapshot(`
      [
        "A: a↑",
        "A: a↓",
        "A: ",
        "B: b↓",
        "B: b↑",
        "B: ",
        "C: c↑",
        "C: c↓",
        "C: ",
        "A: a↑",
        "B+: a↑ b↓",
        "C+: a↑ b↓ c↑",
        "B+: a↑ b↑ c↑",
        "B+: a↑ c↑",
        "B+: a↑ c↑ b↓",
        "B: b↑",
        "C+: b↑ c↑",
        "C: c↓",
      ]
    `);
  });

  it("starts by the first ten values of the filtered rows, and ascending for dates", () => {
    const onSortingChange = vi.fn();
    const rows = Array.from({ length: 14 }, (_, index) => ({
      id: `r${index}`,
      a: index < 11 ? null : "x",
      b: index < 12 ? index : "text",
      c: "2026-01-01",
    })) as unknown as Row[];
    const dated: GridColumnDef[] = [
      { id: "a", header: "A" },
      { id: "b", header: "B" },
      { id: "c", header: "C", editor: "date" },
    ];
    const { view } = setup({ data: rows, columns: dated, onSortingChange });
    const first = ["A", "B", "C"].map((name) => {
      fireEvent.click(header(view.container, name));
      const sort = onSortingChange.mock.lastCall![0] as { id: string; desc: boolean }[];
      return `${name}: ${sort[0]!.desc ? "desc" : "asc"}`;
    });
    expect(first).toMatchInlineSnapshot(`
      [
        "A: desc",
        "B: desc",
        "C: asc",
      ]
    `);
  });
});

describe("rows added while sorted or filtered", () => {
  it("stand at the end until the sort or the filters change", () => {
    let form: GridFormApi<Row> | undefined;
    let made = 0;
    const getRowId = (row: Row) => row.id;
    function Host(props: Partial<Props>) {
      form = useGridForm<Row>({
        initialData: data,
        columns: columns.map((column) => ({ ...column, editable: true })),
        getRowId,
        createRow: () => ({ id: `new${made++}`, a: "", b: 0, c: null }),
      });
      return createElement(Grid<Row>, {
        ...form.gridProps,
        height: 100_000,
        overscan: 100,
        ...props,
      } as never);
    }
    const sorting = [{ id: "a", desc: false }];
    const view = render(createElement(Host, { sorting }));
    const order = () =>
      Array.from(view.container.querySelectorAll("tbody tr.gridly-row"))
        .map((row) => row.querySelector("td")?.textContent || "-")
        .join(" ");
    const seen = [order()];
    act(() => void form!.addRows(2));
    seen.push(order());
    view.rerender(createElement(Host, { sorting, columnFilters: [] }));
    act(() => void form!.addRows(1));
    seen.push(order());
    view.rerender(createElement(Host, { sorting: [{ id: "a", desc: true }] }));
    seen.push(order());
    view.rerender(createElement(Host, { sorting }));
    seen.push(order());
    view.rerender(createElement(Host, { columnFilters: [{ id: "a", value: "a" }] }));
    act(() => void form!.addRows(1));
    seen.push(order());
    view.rerender(createElement(Host, {}));
    seen.push(order());
    expect(seen).toMatchInlineSnapshot(`
      [
        "a0 a1 a2 a3 a4 a5 a6 a7",
        "a0 a1 a2 a3 a4 a5 a6 a7 - -",
        "a0 a1 a2 a3 a4 a5 a6 a7 - - -",
        "a7 a6 a5 a4 a3 a2 a1 a0 - - -",
        "- - - a0 a1 a2 a3 a4 a5 a6 a7",
        "a0 a3 a6 a1 a4 a7 a2 a5 -",
        "a0 a3 a6 a1 a4 a7 a2 a5 - - - -",
      ]
    `);
  });
});
