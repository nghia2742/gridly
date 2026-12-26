// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ComponentProps } from "react";
import { COLUMN, ROW, stubGridLayout } from "../testing/gridLayout.js";
import { filterInput } from "../testing/columnMenu.js";
import { stubClipboard } from "../testing/formGrid.js";
import { EditGrid } from "../testing/editGrid.js";
import { GridCore } from "../components/GridCore.js";
import type { GridColumnDef } from "../components/types.js";

beforeAll(stubGridLayout);
afterEach(cleanup);

type Row = { id: string; name: string; qty: number };
const rows: Row[] = Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, name: `n${i}`, qty: i }));
const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "qty", header: "Qty", editable: true },
];
type Props = Partial<ComponentProps<typeof EditGrid<Row>>>;

let setData: (next: Row[]) => void;
function show(props: Props = {}, initial = rows) {
  const onRowSelectionChange = vi.fn();
  function Harness() {
    const [data, set] = useState(initial);
    setData = set;
    return (
      <EditGrid<Row>
        data={data}
        columns={columns}
        getRowId={(row) => row.id}
        onRowSelectionChange={onRowSelectionChange}
        {...props}
      />
    );
  }
  render(<Harness />);
  return onRowSelectionChange;
}
const box = (row: number) => screen.getByLabelText(`Select row ${row}`) as HTMLInputElement;
const all = () => screen.getByLabelText("Select all rows") as HTMLInputElement;
const cell = (row: number, column: number) =>
  document.querySelector(
    `tr[data-index="${row}"] td[data-column-index="${column}"]`,
  ) as HTMLElement;
const key = (name: string, extra: object = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...extra });

describe("row selection", () => {
  it("is off by default and leaves the cells as they are", () => {
    render(<GridCore<Row> data={rows} columns={columns} />);
    expect(document.querySelector(".gridly-select-cell")).toBeNull();
    expect(document.querySelector("tr[data-index]")?.hasAttribute("aria-selected")).toBe(false);
    expect(document.querySelector("[aria-colindex]")).toBeNull();
  });

  it("toggles rows and reports their IDs in the order of the data", () => {
    const changed = show();
    fireEvent.click(box(3));
    fireEvent.click(box(1));
    expect(changed).toHaveBeenLastCalledWith(["r0", "r2"]);
    expect(box(1).closest("tr")?.getAttribute("aria-selected")).toBe("true");
    expect(box(2).closest("tr")?.getAttribute("aria-selected")).toBe("false");
    // Anywhere in the cell counts, once.
    fireEvent.click(box(3).closest("td")!);
    expect(changed).toHaveBeenLastCalledWith(["r0"]);
    expect(changed).toHaveBeenCalledTimes(3);
  });

  it("gives a Shift+click range the state of the row clicked", () => {
    const changed = show();
    fireEvent.click(box(2));
    fireEvent.click(box(5), { shiftKey: true });
    expect(changed).toHaveBeenLastCalledWith(["r1", "r2", "r3", "r4"]);
    fireEvent.click(box(3), { shiftKey: true });
    expect(changed).toHaveBeenLastCalledWith(["r1"]);
  });

  it("selects the shown rows from the header and keeps the filtered-out ones", () => {
    const changed = show({ defaultRowSelection: ["r5"] });
    expect(all().indeterminate).toBe(true);
    fireEvent.change(filterInput(), { target: { value: "n1" } });
    expect(all().indeterminate).toBe(false);
    expect(all().checked).toBe(false);
    fireEvent.click(all());
    expect(changed).toHaveBeenLastCalledWith(["r1", "r5"]);
    expect(all().checked).toBe(true);
    fireEvent.click(all());
    expect(changed).toHaveBeenLastCalledWith(["r5"]);
  });

  it("follows the rows through a sort", () => {
    show({ defaultRowSelection: ["r0"] });
    expect(box(1).checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Qty" }));
    const first = box(1).closest("tr")?.textContent;
    const at = first?.includes("n0") ? 1 : 6;
    expect(box(at).closest("tr")?.textContent).toContain("n0");
    expect(box(at).checked).toBe(true);
    expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(1);
  });

  it("leaves the state to a controlled owner", () => {
    const changed = show({ rowSelection: ["r1"] });
    fireEvent.click(box(3));
    expect(changed).toHaveBeenLastCalledWith(["r1", "r2"]);
    expect(box(3).checked).toBe(false);
    expect(box(2).checked).toBe(true);
  });

  it("toggles the row of the active cell with Shift+Space, without opening the editor", () => {
    const changed = show();
    fireEvent.mouseDown(cell(2, 0));
    fireEvent.mouseUp(cell(2, 0));
    key(" ", { shiftKey: true });
    expect(changed).toHaveBeenLastCalledWith(["r2"]);
    expect(document.querySelector(".gridly-editor-input")).toBeNull();
    key("Process", { shiftKey: true, keyCode: 229 });
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("ignores Shift+Space in an open editor", () => {
    const changed = show();
    fireEvent.mouseDown(cell(2, 0));
    fireEvent.doubleClick(cell(2, 0));
    fireEvent.keyDown(document.querySelector(".gridly-editor-input")!, {
      key: " ",
      shiftKey: true,
    });
    expect(changed).not.toHaveBeenCalled();
  });

  it("offers actions with the existing IDs, and clears", () => {
    const actions = vi.fn(({ rowIds, clear }: { rowIds: string[]; clear: () => void }) => (
      <button onClick={clear}>Delete {rowIds.join()}</button>
    ));
    const changed = show({
      defaultRowSelection: ["r4", "gone", "r1"],
      renderSelectionActions: actions,
    });
    expect(screen.getByText("2 rows selected")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete r1,r4" })).toBeTruthy();
    act(() => setData(rows.filter((row) => row.id !== "r4")));
    const button = screen.getByRole("button", { name: "Delete r1" });
    act(() => button.focus());
    fireEvent.click(button);
    expect(changed).toHaveBeenLastCalledWith([]);
    expect(screen.getByText("No rows selected")).toBeTruthy();
    expect(document.activeElement).toBe(all());
  });

  it("is no data column: keyboard, copy, fill and column positions skip it", async () => {
    stubClipboard();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    show();
    fireEvent.mouseDown(cell(0, 0));
    fireEvent.mouseUp(cell(0, 0));
    key("ArrowLeft");
    expect(document.activeElement).toBe(cell(0, 0));
    key("ArrowRight");
    expect(document.activeElement).toBe(cell(0, 1));
    key("a", { ctrlKey: true });
    await act(async () => void key("c", { ctrlKey: true }));
    expect(write.mock.calls[0]?.[0].split("\n")[0]).toBe("n0\t0");
    expect(screen.getByRole("grid").getAttribute("aria-colcount")).toBe("3");
    expect(box(1).closest("td")?.getAttribute("aria-colindex")).toBe("1");
    expect(cell(0, 0).getAttribute("aria-colindex")).toBe("2");
    expect(screen.getByRole("columnheader", { name: /Name/ }).getAttribute("aria-colindex")).toBe(
      "2",
    );

    fireEvent.mouseDown(cell(0, 1));
    fireEvent.mouseUp(cell(0, 1));
    const handle = document.querySelector(".gridly-fill-handle") as HTMLElement;
    // The stub puts the cell of column 1 at the third place, after the checkboxes.
    const at = { clientX: 2 * COLUMN + 50, clientY: ROW + 2 * ROW + 17, pointerId: 1 };
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1 });
    fireEvent.pointerMove(window, at);
    fireEvent.pointerUp(window, at);
    expect([0, 1, 2, 3].map((row) => cell(row, 1).textContent)).toEqual(["0", "0", "0", "3"]);
  });

  it("stays at the left edge, before the pinned columns and with virtualized ones", () => {
    const wide = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, width: 100 }));
    render(
      <GridCore<Row>
        data={rows}
        columns={wide as GridColumnDef<Row>[]}
        selectableRows
        defaultColumnPinning={{ left: ["c5"], right: [] }}
      />,
    );
    expect((box(1).closest("td") as HTMLElement).style.left).toBe("0px");
    expect(cell(0, 0).style.left).toBe("44px");
    expect(screen.getByRole("grid").getAttribute("aria-colcount")).toBe("41");
    const row = document.querySelector("tr[data-index='0']") as HTMLTableRowElement;
    expect(row.cells.length).toBeLessThan(30);
    expect(row.cells.length).toBe(document.querySelectorAll("colgroup col").length);
  });
});
