// @vitest-environment jsdom

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { exportCsv, importCsv } from "../csv/csv.js";
import { useGridForm, type GridForm } from "../form/useGridForm.js";
import type { GridLabelOverrides } from "../labels.js";
import { stubGridLayout } from "../testing/gridLayout.js";
import { Grid } from "./Grid.js";
import type { GridColumnDef } from "./types.js";

type Row = { id: string; value: unknown; other?: unknown };
type Column = Omit<GridColumnDef<Row>, "id">;

let form: GridForm<Row>;
let copied = "";

beforeAll(stubGridLayout);
beforeEach(() => {
  copied = "";
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: (text: string) => {
        copied = text;
        return Promise.resolve();
      },
    },
    configurable: true,
  });
});
afterEach(cleanup);

function show(column: Column, values: unknown[], labels?: GridLabelOverrides) {
  const columns: GridColumnDef<Row>[] = [
    { id: "value", header: "Value", editable: true, ...column },
    { id: "other", header: "Other", editable: true },
  ];
  const data = values.map((value, index) => ({ id: `r${index}`, value }));
  function Harness() {
    form = useGridForm<Row>({
      initialData: data,
      columns,
      getRowId: (row) => row.id,
      ...(labels ? { labels } : {}),
    });
    return createElement(Grid<Row>, { ...form.gridProps, ...(labels ? { labels } : {}) });
  }
  render(createElement(Harness));
}

const cell = (row: number) =>
  document.querySelector(`tr[data-index="${row}"]`)?.children[0] as HTMLElement;
const values = () => form.data.map((row) => row.value);
const errors = () => form.errors.map((error) => error.message);
const editor = <T extends HTMLElement = HTMLInputElement>() =>
  document.querySelector(".gridly-editor-input") as T;

function select(from: number, to = from) {
  fireEvent.mouseDown(cell(from));
  if (to !== from) fireEvent.mouseEnter(cell(to));
  fireEvent.mouseUp(cell(to));
}
const key = (name: string, options: object = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...options });
const type = (text: string) => fireEvent.change(editor(), { target: { value: text } });
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

function open(row: number) {
  select(row);
  key("F2");
  return editor();
}

async function edit(row: number, text: string) {
  open(row);
  type(text);
  key("Enter");
  await settle();
}

async function copy(from: number, to = from) {
  select(from, to);
  key("c", { ctrlKey: true });
  await settle();
  return copied;
}

async function paste(row: number, text: string) {
  select(row);
  fireEvent.paste(document.activeElement ?? document.body, {
    clipboardData: { getData: () => text },
  });
  await settle();
}

/** Every type: what it holds, shows and copies, and text it does not accept. */
const types: {
  name: string;
  column: Column;
  values: [unknown, unknown];
  shown: string;
  text: string;
  empty: unknown;
  /** Pasted text, the value a form keeps, and the message. */
  bad: [text: string, kept: unknown, message: string];
}[] = [
  {
    name: "date",
    column: { editor: "date" },
    values: ["2026-02-01", "2024-02-29"],
    shown: "Feb 1, 2026",
    text: "2026-02-01",
    empty: "",
    bad: ["01/02/2026", "01/02/2026", "Ambiguous date: use YYYY-MM-DD"],
  },
  {
    name: "datetime",
    column: { editor: "datetime" },
    values: ["2026-02-01T18:05", "2024-02-29T00:00"],
    shown: "Feb 1, 2026, 6:05 PM",
    text: "2026-02-01T18:05",
    empty: "",
    bad: ["2026-02-30 10:00", "2026-02-30 10:00", "Invalid date and time"],
  },
  {
    name: "currency",
    column: {
      editor: "number",
      format: { style: "currency", currency: "EUR" },
      locale: "de-DE",
    },
    values: [1200.505, -3],
    shown: "1.200,51 €",
    text: "1200,505",
    empty: "",
    bad: ["$5", "$5", "Invalid number"],
  },
  {
    name: "percent",
    column: { editor: "number", format: { style: "percent" } },
    values: [0.45, 1.2],
    shown: "45%",
    text: "0.45",
    empty: "",
    bad: ["half", "half", "Invalid number"],
  },
  {
    name: "longtext",
    column: { editor: "longtext" },
    values: ['One\n\tsaid "two"', "three"],
    shown: 'One said "two"',
    text: '"One\n\tsaid ""two"""',
    empty: "",
    bad: ["", "", ""],
  },
  {
    name: "link",
    column: { editor: "link" },
    values: ["https://example.com/a", "example.org"],
    shown: "https://example.com/a",
    text: "https://example.com/a",
    empty: "",
    bad: ["javascript:alert(1)", "javascript:alert(1)", "Invalid link"],
  },
  {
    name: "email",
    column: { editor: "email" },
    values: ["ann@example.com", "bob@example.com"],
    shown: "ann@example.com",
    text: "ann@example.com",
    empty: "",
    bad: ["ann@", "ann@", "Invalid email address"],
  },
  {
    name: "searchable select",
    column: {
      editor: "select",
      searchable: true,
      options: [
        { value: 1, label: "One" },
        { value: 2, label: "Two" },
      ],
    },
    values: [1, 2],
    shown: "One",
    text: "1",
    empty: "",
    bad: ["Three", "Three", "Not an option: Three"],
  },
  {
    name: "multiselect",
    column: {
      editor: "multiselect",
      options: ["a", { value: "b, c", label: "B and C" }, { value: 3, label: "Three" }],
    },
    values: [["a", "b, c", 3], ["a"]],
    shown: "a, B and C, Three",
    text: '"a,""b, c"",3"',
    empty: [],
    bad: ["a,zzz", ["a", "zzz"], "Not an option: zzz"],
  },
];

describe.each(types)("$name cells", ({ name, column, values: held, shown, text, empty, bad }) => {
  const visible = (row: number) =>
    (cell(row).querySelector(".gridly-link") ?? cell(row)).textContent?.replace(/\s/g, " ");

  it("shows the value, the same on the server", () => {
    show(column, held);
    expect(visible(0)).toBe(shown);
    const html = renderToString(
      createElement(Grid<Row>, {
        data: [{ id: "a", value: held[0] }],
        columns: [{ id: "value", ...column }],
        getRowId: (row) => row.id,
      }),
    );
    const server = document.createElement("div");
    server.innerHTML = html;
    expect(server.querySelector("td")?.innerHTML).toBe(
      cell(0).innerHTML.replace(/<span class="gridly-fill.*$/, ""),
    );
  });

  it("copies text that pastes back as the same value, in one undo step", async () => {
    show(column, [...held, null, null]);
    await copy(0, 1);
    await paste(2, copied);
    expect(values().slice(2)).toEqual(held);
    expect(errors()).toEqual([]);
    key("z", { ctrlKey: true });
    await settle();
    expect(values().slice(2)).toEqual([null, null]);
    key("y", { ctrlKey: true });
    await settle();
    expect(values().slice(2)).toEqual(held);
    expect(await copy(0)).toBe(text);
  });

  it("makes no undo step when the same value is pasted again", async () => {
    show(column, held);
    await copy(0, 1);
    await paste(0, copied);
    expect(form.canUndo).toBe(false);
    expect(form.isDirty).toBe(false);
  });

  it("empties the cell with Delete and with cut", async () => {
    show(column, held);
    select(0);
    key("Delete");
    select(1);
    key("x", { ctrlKey: true });
    await settle();
    expect(values()).toEqual([empty, empty]);
    // As before, a number cell has no empty value.
    expect(errors()).toEqual(
      column.editor === "number" ? ["Invalid number", "Invalid number"] : [],
    );
  });

  it("goes through CSV and back", () => {
    const columns = [{ id: "value", ...column }];
    const rows = held.map((value) => ({ value }));
    const csv = exportCsv(rows, columns, { includeHeader: false });
    expect(importCsv(csv, columns)).toMatchObject({ ok: true, errors: [], rows });
  });

  if (name !== "longtext") {
    it("keeps pasted text it cannot use and reports it", async () => {
      show(column, held);
      await paste(0, bad[0]);
      expect(values()[0]).toEqual(bad[1]);
      expect(errors()).toEqual([bad[2]]);
    });
  }

  it("copies the value as it is when filling down", async () => {
    show(column, held);
    select(0);
    const handle = document.querySelector(".gridly-fill-handle") as HTMLElement;
    const at = { clientX: 50, clientY: 35 + 35 + 17, pointerId: 1 };
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, isPrimary: true });
    fireEvent.pointerMove(window, at);
    fireEvent.pointerUp(window, at);
    await settle();
    expect(values()[1]).toEqual(held[0]);
  });

  it("changes nothing when its editor is opened and confirmed", async () => {
    show(column, held);
    open(0);
    expect(editor()).not.toBeNull();
    key("Enter");
    await settle();
    expect(editor()).toBeNull();
    expect(values()).toEqual(held);
    expect(form.canUndo).toBe(false);
  });

  it("leaves `cell`, `validate` and `schema` of the column in charge", async () => {
    show({ ...column, cell: () => "custom", validate: () => "from validate" }, held);
    expect(cell(0).textContent).toBe("custom");
    await copy(1);
    await paste(0, copied);
    expect(errors()).toEqual(["from validate"]);
  });
});

describe("date editor", () => {
  it("is the browser's date field with the stored date", async () => {
    show({ editor: "date" }, ["2026-02-01"]);
    const input = open(0);
    expect(input.type).toBe("date");
    expect(input.value).toBe("2026-02-01");
    type("2026-03-04");
    key("Enter");
    await settle();
    expect(values()).toEqual(["2026-03-04"]);
  });

  it("opens text that is no date as text, to correct it", async () => {
    show({ editor: "date" }, [""]);
    await paste(0, "31/04/2026");
    expect(open(0).type).toBe("text");
    expect(editor().value).toBe("31/04/2026");
    type("30/04/2026");
    key("Enter");
    await settle();
    expect(values()).toEqual(["2026-04-30"]);
  });

  it("keeps the date when a letter opened it, and when only half of one was typed", async () => {
    show({ editor: "date" }, ["2026-02-01"]);
    select(0);
    key("a");
    expect(editor().value).toBe("");
    key("Enter");
    await settle();
    expect(values()).toEqual(["2026-02-01"]);

    const input = open(0);
    Object.defineProperty(input, "validity", { value: { badInput: true } });
    type("");
    key("Enter");
    await settle();
    expect(screen.getByRole("alert").textContent).toBe("Invalid date");
    fireEvent.blur(input);
    await settle();
    expect(values()).toEqual(["2026-02-01"]);
  });

  it("clears the date, and reports it only where the column wants one", async () => {
    show({ editor: "date" }, ["2026-02-01"]);
    await edit(0, "");
    expect(values()).toEqual([""]);
    expect(errors()).toEqual([]);
  });

  it("reports text that is no date before the column's own rule sees it", async () => {
    const validate = vi.fn((value: unknown) => ((value as string) < "2026" ? "Too early" : null));
    show({ editor: "date", validate }, ["2026-02-01"]);
    await paste(0, "soon");
    expect(errors()).toEqual(["Invalid date"]);
    await paste(0, "2025-01-01");
    expect(errors()).toEqual(["Too early"]);
  });

  it("uses a datetime-local field for a date and time", () => {
    show({ editor: "datetime" }, ["2026-02-01T18:05"]);
    expect(open(0).type).toBe("datetime-local");
    expect(editor().value).toBe("2026-02-01T18:05");
  });
});

describe("formatted numbers", () => {
  it("pastes money and percentages as plain numbers", async () => {
    show({ editor: "number", format: { style: "currency", currency: "USD" } }, [0, 0, 0]);
    await paste(0, "$1,200\n($3.50)\n1.200,50");
    // "1.200,50" is the other notation, so "$1,200" may be 1.2 and is not guessed.
    expect(values()).toEqual(["$1,200", -3.5, "1.200,50"]);
    cleanup();
    // The format alone makes it a number column, also for an empty cell.
    show({ format: { style: "percent" } }, [undefined]);
    await paste(0, "45%");
    expect(values()).toEqual([0.45]);
  });

  it("edits a percentage as one", async () => {
    show({ editor: "number", format: { style: "percent" } }, [0.07]);
    expect(open(0).value).toBe("7%");
    type("50");
    key("Enter");
    await settle();
    expect(values()).toEqual([0.5]);
  });

  it("edits every digit, with the separators of the locale", async () => {
    show(
      { editor: "number", format: { style: "currency", currency: "EUR" }, locale: "de-DE" },
      [1200.505],
    );
    expect(open(0).value).toBe("1200,505");
    type("1.500,25");
    key("Enter");
    await settle();
    expect(values()).toEqual([1500.25]);
  });

  it("leaves number columns without a format as they were", async () => {
    show({ editor: "number" }, [1234.5]);
    expect(cell(0).textContent).toBe("1234.5");
    await paste(0, "$1,200");
    expect(values()).toEqual(["$1,200"]);
    expect(errors()).toEqual(["Invalid number"]);
  });
});

describe("long text editor", () => {
  const field = () => editor<HTMLTextAreaElement>();

  it("adds a line with Alt+Enter and saves with Enter", async () => {
    show({ editor: "longtext" }, ["one"]);
    open(0);
    expect(field().tagName).toBe("TEXTAREA");
    expect(document.activeElement).toBe(field());
    key("Enter", { altKey: true });
    expect(field().value).toBe("one\n");
    type("one\ntwo");
    key("Enter");
    await settle();
    expect(values()).toEqual(["one\ntwo"]);
    expect(cell(0).textContent).toBe("one two");
  });

  it("cancels with Escape, and saves when it is left", async () => {
    show({ editor: "longtext" }, ["one"]);
    open(0);
    type("two");
    key("Escape");
    await settle();
    expect(values()).toEqual(["one"]);
    open(0);
    type("three");
    fireEvent.blur(field());
    await settle();
    expect(values()).toEqual(["three"]);
  });

  it("ignores Enter of an IME composition", () => {
    show({ editor: "longtext" }, ["one"]);
    open(0);
    type("viế");
    key("Enter", { keyCode: 229 });
    expect(field()).not.toBeNull();
    expect(values()).toEqual(["one"]);
  });

  it("does not take Windows line breaks for a change", async () => {
    show({ editor: "longtext" }, ["one\r\ntwo"]);
    open(0);
    fireEvent.blur(field());
    await settle();
    expect(form.isDirty).toBe(false);
  });
});

describe("link cells", () => {
  const link = () => cell(0).querySelector(".gridly-link") as HTMLAnchorElement;

  it("select on a click and edit on a double click, without opening", () => {
    show({ editor: "link" }, ["https://example.com", "example.org"]);
    expect(link().getAttribute("href")).toBe("https://example.com/");
    expect(link().rel).toBe("noopener noreferrer");
    fireEvent.mouseDown(link());
    expect(document.activeElement).toBe(cell(0));
    expect(cell(0).getAttribute("aria-selected")).toBe("true");
    // `fireEvent` is false when the click was cancelled.
    expect(fireEvent.click(link())).toBe(false);
    fireEvent.doubleClick(link());
    expect(editor().value).toBe("https://example.com");
  });

  it("opens with Ctrl+click, leaving the selection alone, and with Ctrl+Enter", () => {
    show({ editor: "link" }, ["https://example.com", "example.org"]);
    select(1);
    const opened = vi.fn((event: Event) => event.preventDefault());
    document.addEventListener("click", opened);
    fireEvent.mouseDown(link(), { ctrlKey: true });
    fireEvent.click(link(), { ctrlKey: true });
    // Not cancelled by the grid, so the browser opens it.
    expect(opened).not.toHaveBeenCalled();
    expect(cell(1).getAttribute("aria-selected")).toBe("true");
    expect(cell(0).getAttribute("aria-selected")).toBe("false");
    document.removeEventListener("click", opened);

    const target = cell(1).querySelector(".gridly-link-open") as HTMLAnchorElement;
    const follow = vi.spyOn(target, "click").mockImplementation(() => {});
    key("Enter", { ctrlKey: true });
    expect(follow).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(cell(1));
    key("Enter");
    expect(follow).toHaveBeenCalledOnce();
  });

  it("show an unsafe or wrong address as text", () => {
    show({ editor: "link" }, ["javascript:alert(1)", null]);
    expect(cell(0).textContent).toBe("javascript:alert(1)");
    expect(document.querySelector("td a")).toBeNull();
  });

  it("write to an email address", () => {
    show({ editor: "email" }, ["ann@example.com"]);
    expect(link().getAttribute("href")).toBe("mailto:ann@example.com");
    expect(link().target).toBe("");
  });
});

describe("searchable select", () => {
  const cities = [{ value: "dn", label: "Đà Nẵng" }, "Hanoi", "Paris", "New York"];
  const options = () => screen.getAllByRole("option").map((option) => option.textContent);
  const active = () => {
    const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
    return id === null ? null : document.getElementById(id)?.textContent;
  };

  it("is a combobox that searches without case or accents", async () => {
    show({ editor: "select", searchable: true, options: cities }, ["Paris"]);
    open(0);
    const input = screen.getByRole("combobox");
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("aria-controls")).toBe(screen.getByRole("listbox").id);
    expect(options()).toEqual(["No selection", "Đà Nẵng", "Hanoi", "Paris", "New York"]);
    expect(active()).toBe("Paris");
    type("DA na");
    expect(options()).toEqual(["Đà Nẵng"]);
    key("Enter");
    await settle();
    expect(values()).toEqual(["dn"]);
    expect(document.activeElement).toBe(cell(0));
  });

  it("moves with the arrow keys, and Tab takes the option along", async () => {
    show({ editor: "select", searchable: true, options: cities }, ["Paris"]);
    open(0);
    key("ArrowUp");
    expect(active()).toBe("Hanoi");
    fireEvent.blur(editor());
    await settle();
    expect(values()).toEqual(["Hanoi"]);
  });

  it("cancels with Escape, and when it is left after a search only", async () => {
    show({ editor: "select", searchable: true, options: cities }, ["Paris"]);
    open(0);
    key("ArrowUp");
    key("Escape");
    await settle();
    open(0);
    type("han");
    fireEvent.blur(editor());
    await settle();
    expect(values()).toEqual(["Paris"]);
  });

  it("opens by typing, and picks with a click", async () => {
    show({ editor: "select", searchable: true, options: cities }, ["Paris"]);
    select(0);
    key("n");
    type("n");
    fireEvent.click(screen.getByRole("option", { name: "New York" }));
    await settle();
    expect(values()).toEqual(["New York"]);
  });

  it("leaves Enter and the arrows to an IME", () => {
    show({ editor: "select", searchable: true, options: cities }, ["Paris"]);
    open(0);
    type("ha");
    key("Enter", { isComposing: true });
    key("ArrowDown", { keyCode: 229 });
    expect(active()).toBe("Hanoi");
    expect(values()).toEqual(["Paris"]);
  });

  it("offers no empty choice where the column rejects one, and says when nothing matches", () => {
    const validate = (value: unknown) => (value === "" ? "Choose a city" : null);
    show({ editor: "select", searchable: true, options: cities, validate }, [""]);
    open(0);
    expect(options()[0]).toBe("Đà Nẵng");
    type("zzz");
    expect(screen.queryAllByRole("option")).toEqual([]);
    expect(screen.getByText("No matches").getAttribute("role")).toBe("status");
    key("Enter");
    expect(editor()).not.toBeNull();
  });

  it("mounts only part of a list of 5,000 options and still reaches all of them", async () => {
    const many = Array.from({ length: 5000 }, (_, index) => `Option ${index}`);
    show({ editor: "select", searchable: true, options: many }, ["Option 4000"]);
    open(0);
    expect(active()).toBe("Option 4000");
    expect(screen.getAllByRole("option").length).toBeLessThan(30);
    const option = document.querySelector("[data-active]");
    expect(option?.getAttribute("aria-setsize")).toBe("5001");
    expect(option?.getAttribute("aria-posinset")).toBe("4002");
    for (let step = 0; step < 30; step += 1) key("ArrowDown");
    expect(active()).toBe("Option 4030");
    type("option 4999");
    key("Enter");
    await settle();
    expect(values()).toEqual(["Option 4999"]);
  });
});

describe("multi-select editor", () => {
  const options = ["red", "green", "blue"];
  const chosen = () =>
    screen
      .getAllByRole("option")
      .filter((option) => option.getAttribute("aria-selected") === "true")
      .map((option) => option.textContent);

  it("checks options with Space, a search or a click, and saves with Enter", async () => {
    show({ editor: "multiselect", options }, [["red"]]);
    open(0);
    expect(screen.getByRole("listbox").getAttribute("aria-multiselectable")).toBe("true");
    key("ArrowDown");
    key(" ");
    expect(chosen()).toEqual(["red", "green"]);
    type("blu");
    key("Enter");
    expect(editor().value).toBe("");
    fireEvent.click(screen.getByRole("option", { name: "red" }));
    expect(chosen()).toEqual(["green", "blue"]);
    key("Enter");
    await settle();
    expect(values()).toEqual([["green", "blue"]]);
    expect(cell(0).textContent).toContain("green, blue");
  });

  it("is not changed by clearing a cell that is empty in another way", () => {
    show({ editor: "multiselect", options }, [null, "", undefined, [], ["red"]]);
    select(0, 4);
    fireEvent.keyDown(document.activeElement!, { key: "Delete" });
    expect(form.changes.map((change) => change.rowId)).toEqual(["r4"]);
    expect(values().slice(0, 4)).toEqual([null, "", undefined, []]);
    act(() => void form.undo());
    expect(form.isDirty).toBe(false);
  });

  it("is no change when the same options end up checked", async () => {
    show({ editor: "multiselect", options }, [["red", "green"], null]);
    open(0);
    key(" ");
    key(" ");
    fireEvent.blur(editor());
    await settle();
    await paste(0, "green, red");
    open(1);
    key("Enter");
    await settle();
    expect(form.canUndo).toBe(false);
    expect(form.changes).toEqual([]);
  });

  it("saves when it is left and cancels with Escape", async () => {
    show({ editor: "multiselect", options }, [[]]);
    open(0);
    key("ArrowDown");
    key(" ");
    key("Escape");
    await settle();
    expect(values()).toEqual([[]]);
    open(0);
    key("ArrowDown");
    key(" ");
    fireEvent.blur(editor());
    await settle();
    expect(values()).toEqual([["red"]]);
  });

  it("lists a value no option has, so it can be taken out", async () => {
    show({ editor: "multiselect", options }, [[]]);
    await paste(0, "red,pink");
    expect(errors()).toEqual(["Not an option: pink"]);
    open(0);
    fireEvent.click(screen.getByRole("option", { name: "pink" }));
    key("Enter");
    await settle();
    expect(values()).toEqual([["red"]]);
    expect(errors()).toEqual([]);
  });

  it("reads a label that holds a comma", async () => {
    show({ editor: "multiselect", options: [{ value: 1, label: "Paris, France" }, "red"] }, [[]]);
    await paste(0, "Paris, France");
    expect(values()).toEqual([[1]]);
  });
});

describe("sorting and labels", () => {
  const order = () =>
    [...document.querySelectorAll("tbody tr[data-index]")].map(
      (row) => row.firstChild?.textContent,
    );

  it("sorts dates by day and multi-selects by label", () => {
    show({ editor: "date" }, ["2026-10-01", "2026-02-01", null, "2025-12-31"]);
    fireEvent.click(screen.getByRole("button", { name: "Value" }));
    expect(order()).toEqual(["", "Dec 31, 2025", "Feb 1, 2026", "Oct 1, 2026"]);
    cleanup();
    const options = [
      { value: 1, label: "zebra" },
      { value: 2, label: "ant" },
    ];
    show({ editor: "multiselect", options }, [[1], [2, 1], [2]]);
    fireEvent.click(screen.getByRole("button", { name: "Value" }));
    expect(order()).toEqual(["ant", "ant, zebra", "zebra"]);
  });

  it("takes every message from the labels", async () => {
    const cells = { invalidDate: "Ngày không hợp lệ", invalidNumber: "Số không hợp lệ" };
    show({ editor: "date" }, [""], { cells });
    await paste(0, "x");
    expect(errors()).toEqual([cells.invalidDate]);
    open(0);
    type("y");
    key("Enter");
    await settle();
    expect(document.querySelector(".gridly-editor-error")?.textContent).toBe(cells.invalidDate);
  });

  it("says invalid number for a cleared number editor, and leaves a schema its message", async () => {
    const clear = async () => {
      open(0);
      type("");
      key("Enter");
      await settle();
      return document.querySelector(".gridly-editor-error")?.textContent;
    };
    const cells = { invalidNumber: "Số không hợp lệ" };
    show({ editor: "number" }, [1], { cells });
    expect(await clear()).toBe(cells.invalidNumber);
    fireEvent.blur(editor());
    await settle();
    expect(errors()).toEqual([cells.invalidNumber]);
    cleanup();
    const schema = {
      safeParse: () => ({ success: false, error: { issues: [{ message: "Own words" }] } }),
    };
    show({ editor: "number", schema }, [1], { cells });
    expect(await clear()).toBe("Own words");
  });

  it("hands the labels of a self-managed grid to its form", async () => {
    render(
      createElement(Grid<Row>, {
        data: [{ id: "a", value: 1 }],
        columns: [{ id: "value", editable: true, editor: "number" }],
        getRowId: (row) => row.id,
        labels: { cells: { invalidNumber: "Số không hợp lệ" } },
      }),
    );
    await paste(0, "x");
    expect(screen.getByRole("button", { name: /Số không hợp lệ/ })).toBeTruthy();
  });
});

describe("text that could be read but was not", () => {
  it("is an error of the form, whatever the column's own rule says", async () => {
    const commitText = (text: string): Column => ({
      renderEditor: ({ commit }) => <button onClick={() => commit(text)}>Commit</button>,
      validate: (value) => (value === "" ? "Required" : null),
    });
    const commit = async (column: Column, value: unknown) => {
      cleanup();
      show(column, [value]);
      select(0);
      fireEvent.doubleClick(cell(0));
      fireEvent.click(screen.getByText("Commit"));
      await settle();
      return [values()[0], ...errors()];
    };
    const percent = { style: "percent" } as const;
    expect(await commit({ ...commitText("1 Feb 2026"), editor: "date" }, "2026-01-02")).toEqual([
      "1 Feb 2026",
      "Invalid date",
    ]);
    expect(await commit({ ...commitText("45%"), format: percent }, 0.1)).toEqual([
      "45%",
      "Invalid input: expected number, received string",
    ]);
    // A plain number column whose rule takes text always could keep it.
    expect(await commit({ ...commitText("12"), editor: "number" }, 1)).toEqual(["12"]);
    expect(await commit({ ...commitText("2026-02-01"), editor: "date" }, "2026-01-02")).toEqual([
      "2026-02-01",
    ]);
  });
});
