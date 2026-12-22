// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { EditGrid as Grid } from "../testing/editGrid.js";
import { importCsv } from "../csv/csv.js";
import type { GridColumnDef } from "./types.js";

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get: () => 400,
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get: () => 800,
    configurable: true,
  });
});
afterEach(cleanup);

type Task = { id: string; title: string; status: string; done: boolean };

const tasks: Task[] = [
  { id: "t1", title: "Write", status: "open", done: false },
  { id: "t2", title: "Review", status: "wip", done: true },
  { id: "t3", title: "Ship", status: "open", done: false },
];

const columns: GridColumnDef<Task>[] = [
  { id: "title", header: "Title", editable: true },
  {
    id: "status",
    header: "Status",
    editable: true,
    editor: "select",
    options: ["open", { value: "wip", label: "In progress" }, { value: "done", label: "Done" }],
  },
  { id: "done", header: "Done", editable: true, editor: "checkbox" },
];

let current: Task[] = tasks;

function show(overrides: Partial<{ columns: GridColumnDef<Task>[]; data: Task[] }> = {}) {
  current = overrides.data ?? tasks;
  render(
    createElement(Grid<Task>, {
      data: overrides.data ?? tasks,
      columns: overrides.columns ?? columns,
      getRowId: (row) => row.id,
      onDataChange: (next) => {
        current = next;
      },
    }),
  );
}

const cellAt = (row: number, column: number) =>
  document.querySelectorAll("tbody tr[data-index]")[row]?.querySelectorAll("td")[
    column
  ] as HTMLElement;
const statuses = () => current.map((task) => task.status);
const dones = () => current.map((task) => task.done);

describe("display", () => {
  it("shows the label of an option and a mark for a checkbox", () => {
    show();
    expect(cellAt(1, 1).textContent).toBe("In progress");
    expect(cellAt(0, 1).textContent).toBe("open");
    expect(cellAt(0, 2).querySelector(".gridly-checkbox")?.getAttribute("aria-label")).toBe(
      "Unchecked",
    );
    expect(cellAt(1, 2).querySelector(".gridly-checkbox")?.getAttribute("data-checked")).toBe(
      "true",
    );
  });

  it("leaves a custom cell renderer in charge", () => {
    show({
      columns: [
        ...columns.slice(0, 2),
        { ...(columns[2] as GridColumnDef<Task>), cell: ({ value }) => (value ? "yes" : "no") },
      ],
    });
    expect(cellAt(1, 2).textContent).toBe("yes");
  });
});

describe("select editor", () => {
  const open = (row: number) => {
    fireEvent.doubleClick(cellAt(row, 1));
    return document.querySelector("td.gridly-cell-editing select") as HTMLSelectElement;
  };

  it("opens a select with the options and the current value", () => {
    show();
    const select = open(1);
    expect(select.value).toBe("wip");
    expect([...select.options].map((option) => option.textContent)).toEqual([
      "No selection",
      "open",
      "In progress",
      "Done",
    ]);
  });

  const labels = (select: HTMLSelectElement) =>
    [...select.options].map((option) => option.textContent);
  const required = (value: unknown) => (value === "" ? "Choose a status" : null);

  it("clears the cell with the empty choice", async () => {
    show();
    const select = open(0);
    fireEvent.change(select, { target: { value: "" } });
    fireEvent.keyDown(select, { key: "Enter" });
    await waitFor(() => expect(statuses()[0]).toBe(""));
  });

  it("leaves the empty choice out when the column rejects it", () => {
    show({ columns: [columns[0]!, { ...columns[1]!, validate: required }, columns[2]!] });
    expect(labels(open(0))).toEqual(["open", "In progress", "Done"]);
  });

  it("shows a placeholder, not the first option, in an empty cell that needs a choice", () => {
    show({
      columns: [columns[0]!, { ...columns[1]!, validate: required }, columns[2]!],
      data: [{ ...tasks[0]!, status: "" }],
    });
    const select = open(0);
    expect(select.value).toBe("");
    expect(select.selectedOptions[0]?.textContent).toBe("Select…");
    expect(select.selectedOptions[0]?.disabled).toBe(true);
    fireEvent.keyDown(select, { key: "Enter" });
    expect(screen.getByRole("alert").textContent).toBe("Choose a status");
    fireEvent.change(select, { target: { value: "open" } });
    expect(labels(select)).toEqual(["open", "In progress", "Done"]);
  });

  it("uses the column's own empty option instead of the built-in one", () => {
    const options = [...columns[1]!.options!, { value: "", label: "Unassigned" }];
    show({
      columns: [columns[0]!, { ...columns[1]!, options }, columns[2]!],
      data: [{ ...tasks[0]!, status: "" }],
    });
    expect(cellAt(0, 1).textContent).toBe("Unassigned");
    const select = open(0);
    expect(labels(select)).toEqual(["open", "In progress", "Done", "Unassigned"]);
    expect(select.selectedOptions[0]?.textContent).toBe("Unassigned");
  });

  it("Enter commits the chosen value, not its label", async () => {
    show();
    const select = open(0);
    fireEvent.change(select, { target: { value: "wip" } });
    expect(statuses()[0]).toBe("open");
    fireEvent.keyDown(select, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(statuses()).toEqual(["wip", "wip", "open"]);
  });

  it("saves a choice made with the pointer at once", async () => {
    show();
    const select = open(2);
    fireEvent.pointerDown(select);
    fireEvent.change(select, { target: { value: "done" } });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(statuses()[2]).toBe("done");
  });

  it("Escape cancels", async () => {
    show();
    const select = open(0);
    fireEvent.change(select, { target: { value: "done" } });
    fireEvent.keyDown(select, { key: "Escape" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(statuses()).toEqual(["open", "wip", "open"]);
  });

  it("leaving a changed select saves it, and an unchanged one writes nothing", async () => {
    show();
    let select = open(0);
    fireEvent.change(select, { target: { value: "done" } });
    fireEvent.blur(select);
    await waitFor(() => expect(statuses()[0]).toBe("done"));
    select = open(1);
    fireEvent.blur(select);
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(statuses()[1]).toBe("wip");
    expect(cellAt(1, 1).className).not.toContain("gridly-cell-changed");
  });

  it("keeps the editor open with a message when the column rejects the value", () => {
    const validate = vi.fn((value: unknown) => (value === "done" ? "Not yet" : null));
    show({ columns: [columns[0]!, { ...columns[1]!, validate }, columns[2]!] });
    const select = open(0);
    fireEvent.change(select, { target: { value: "done" } });
    fireEvent.keyDown(select, { key: "Enter" });
    expect(screen.getByRole("alert").textContent).toBe("Not yet");
    expect(statuses()[0]).toBe("open");
    expect(select.getAttribute("aria-invalid")).toBe("true");
  });

  it("does not let the grid act on keys typed in the editor", () => {
    show();
    const select = open(0);
    fireEvent.keyDown(select, { key: "ArrowDown" });
    fireEvent.keyDown(select, { key: " " });
    expect(document.querySelector("td.gridly-cell-editing select")).not.toBeNull();
    expect(dones()).toEqual([false, true, false]);
  });

  it("undoes and redoes the commit", async () => {
    show();
    const select = open(0);
    fireEvent.change(select, { target: { value: "done" } });
    fireEvent.keyDown(select, { key: "Enter" });
    await waitFor(() => expect(statuses()[0]).toBe("done"));
    fireEvent.keyDown(cellAt(0, 1), { key: "z", ctrlKey: true });
    await waitFor(() => expect(statuses()[0]).toBe("open"));
    fireEvent.keyDown(cellAt(0, 1), { key: "z", ctrlKey: true, shiftKey: true });
    await waitFor(() => expect(statuses()[0]).toBe("done"));
  });
});

describe("checkbox editor", () => {
  const open = (row: number) => {
    fireEvent.doubleClick(cellAt(row, 2));
    return document.querySelector("td.gridly-cell-editing input") as HTMLInputElement;
  };

  it("opens a checkbox in the current state and Enter commits a toggle", async () => {
    show();
    const box = open(0);
    expect(box.type).toBe("checkbox");
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(dones()).toEqual([true, true, false]);
  });

  it("Escape cancels and leaving saves a change", async () => {
    show();
    let box = open(0);
    fireEvent.click(box);
    fireEvent.keyDown(box, { key: "Escape" });
    await waitFor(() => expect(document.querySelector("td.gridly-cell-editing")).toBeNull());
    expect(dones()[0]).toBe(false);
    box = open(2);
    fireEvent.click(box);
    fireEvent.blur(box);
    await waitFor(() => expect(dones()[2]).toBe(true));
  });
});

describe("Space on a checkbox cell", () => {
  it("toggles the active cell without opening an editor, as one undo step", async () => {
    show();
    fireEvent.click(cellAt(0, 2));
    fireEvent.keyDown(cellAt(0, 2), { key: " " });
    await waitFor(() => expect(dones()[0]).toBe(true));
    expect(document.querySelector("td.gridly-cell-editing")).toBeNull();
    fireEvent.keyDown(cellAt(0, 2), { key: " " });
    await waitFor(() => expect(dones()[0]).toBe(false));
    fireEvent.keyDown(cellAt(0, 2), { key: "z", ctrlKey: true });
    await waitFor(() => expect(dones()[0]).toBe(true));
  });

  it("does nothing in other columns or in a read-only checkbox column", () => {
    show({
      columns: [columns[0]!, columns[1]!, { ...columns[2]!, editable: false }],
    });
    fireEvent.click(cellAt(0, 2));
    fireEvent.keyDown(cellAt(0, 2), { key: " " });
    fireEvent.click(cellAt(0, 0));
    fireEvent.keyDown(cellAt(0, 0), { key: " " });
    expect(current).toEqual(tasks);
  });

  it("does not scroll the page from a read-only, select or checkbox cell", () => {
    show({
      columns: [{ ...columns[0]!, editable: false }, columns[1]!, columns[2]!],
    });
    for (const column of [0, 1, 2]) {
      fireEvent.click(cellAt(0, column));
      // fireEvent returns false when the default action was prevented.
      expect(fireEvent.keyDown(cellAt(0, column), { key: " " })).toBe(false);
    }
    expect(document.querySelector("td.gridly-cell-editing")).toBeNull();
  });
});

describe("clipboard and fill", () => {
  const pasteAt = (cell: HTMLElement, text: string) => {
    fireEvent.click(cell);
    fireEvent.paste(cell.closest(".gridly-grid") as HTMLElement, {
      clipboardData: { getData: () => text },
    });
  };

  it("pastes labels, values and boolean text as typed values", async () => {
    show();
    pasteAt(cellAt(0, 1), "In progress\tyes\nDONE\tfalse");
    await waitFor(() => expect(statuses()).toEqual(["wip", "done", "open"]));
    expect(dones()).toEqual([true, false, false]);
  });

  it("keeps pasted text that is not a choice, and the form marks the cell invalid", async () => {
    show();
    pasteAt(cellAt(0, 1), "nope\tmaybe");
    await waitFor(() => expect(statuses()[0]).toBe("nope"));
    expect(current[0]?.done).toBe("maybe");
    await waitFor(() => expect(cellAt(0, 1).className).toContain("gridly-cell-invalid"));
    expect(cellAt(0, 2).className).toContain("gridly-cell-invalid");
  });

  it("cut clears a select to no choice and a checkbox to unchecked, in one undo step", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    show();
    fireEvent.mouseDown(cellAt(1, 1));
    fireEvent.mouseEnter(cellAt(1, 2), { buttons: 1 });
    fireEvent.mouseUp(cellAt(1, 2));
    fireEvent.keyDown(cellAt(1, 1), { key: "x", ctrlKey: true });
    await waitFor(() => expect(current[1]).toMatchObject({ status: "", done: false }));
    expect(writeText).toHaveBeenCalledWith("wip\ttrue");
    fireEvent.keyDown(cellAt(1, 1), { key: "z", ctrlKey: true });
    await waitFor(() => expect(current[1]).toMatchObject({ status: "wip", done: true }));
  });
});

describe("csv import", () => {
  const options = { hasHeaderRow: true };

  it("converts select and checkbox text like paste", () => {
    const result = importCsv("Title,Status,Done\nA,In progress,yes\nB,done,0\n", columns, options);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { title: "A", status: "wip", done: true },
      { title: "B", status: "done", done: false },
    ]);
  });

  it("keeps text that is not a boolean, with an error for the form, and an unknown option as it is", () => {
    const result = importCsv("Title,Status,Done\nA,nope,maybe\n", columns, options);
    expect(result.rows).toEqual([{ title: "A", status: "nope", done: "maybe" }]);
    expect(result.errors).toMatchObject([
      { column: "done", message: expect.stringContaining("Invalid boolean") },
    ]);
  });
});
