// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { GridCore } from "../components/GridCore.js";
import type { GridColumnDef, GridColumnFiltersState } from "../components/types.js";
import { filterInput, menuButton } from "../testing/columnMenu.js";
import { stubGridLayout } from "../testing/gridLayout.js";

type Task = {
  id: string;
  name: string;
  score: number | null;
  due: string;
  state: string;
  done: boolean;
};

const tasks: Task[] = [
  { id: "1", name: "Alpha", score: 5, due: "2026-01-10", state: "open", done: true },
  { id: "2", name: "Beta", score: 20, due: "2026-02-10", state: "wip", done: false },
  { id: "3", name: "Gamma", score: null, due: "2026-03-10", state: "open", done: false },
];

const columns: GridColumnDef<Task>[] = [
  { id: "name", header: "Name", filterable: true },
  { id: "score", header: "Score", filterable: true },
  { id: "due", header: "Due", filterable: true, filterKind: "date" },
  {
    id: "state",
    header: "State",
    filterable: true,
    editor: "select",
    options: ["open", { value: "wip", label: "In progress" }],
  },
  { id: "done", header: "Done", filterable: true, editor: "checkbox" },
];

function setup(props: Partial<ComponentProps<typeof GridCore<Task>>> = {}) {
  const onChange = vi.fn<(next: GridColumnFiltersState) => void>();
  render(
    <GridCore<Task>
      data={tasks}
      columns={columns}
      getRowId={(row) => row.id}
      onColumnFiltersChange={onChange}
      {...props}
    />,
  );
  return onChange;
}

const names = () =>
  Array.from(document.querySelectorAll("tr[data-index]"), (row) => row.children[0]?.textContent);
const condition = (column: string) =>
  screen.getByLabelText(`${column} filter condition`) as HTMLSelectElement;
const choose = (column: string, operator: string) =>
  fireEvent.change(condition(column), { target: { value: operator } });
const conditions = (column: string) =>
  Array.from(condition(column).options, (option) => option.textContent);

beforeEach(stubGridLayout);
afterEach(cleanup);

describe("filters by type", () => {
  it("cancels the Enter that closes the menu, so it does not press the menu button again", () => {
    setup();
    const input = filterInput("Name");
    // fireEvent returns false for a cancelled event.
    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps a plain string for text that contains, and offers the other conditions", () => {
    const onChange = setup();
    fireEvent.change(filterInput("Name"), { target: { value: "a" } });
    expect(onChange).toHaveBeenLastCalledWith([{ id: "name", value: "a" }]);
    expect(names()).toHaveLength(3);
    choose("Name", "startsWith");
    expect(onChange).toHaveBeenLastCalledWith([
      { id: "name", value: { operator: "startsWith", value: "a" } },
    ]);
    expect(names()).toEqual(["Alpha"]);
    choose("Name", "notContains");
    expect(screen.getByText("No matching rows")).not.toBeNull();
    choose("Name", "notEmpty");
    expect(screen.queryByLabelText("Filter Name")).toBeNull();
    expect(names()).toHaveLength(3);
  });

  it("compares numbers, with both ends for between", () => {
    const onChange = setup();
    fireEvent.click(menuButton("Score"));
    choose("Score", "greaterThan");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(filterInput("Score"), { target: { value: "5" } });
    expect(names()).toEqual(["Beta"]);
    fireEvent.change(filterInput("Score"), { target: { value: "5x" } });
    expect(filterInput("Score").getAttribute("aria-invalid")).toBe("true");
    expect(names()).toHaveLength(3);

    choose("Score", "between");
    fireEvent.change(screen.getByLabelText("Filter Score from"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Filter Score to"), { target: { value: "10" } });
    expect(onChange).toHaveBeenLastCalledWith([
      { id: "score", value: { operator: "between", from: 1, to: 10 } },
    ]);
    expect(names()).toEqual(["Alpha"]);
    choose("Score", "empty");
    expect(names()).toEqual(["Gamma"]);
    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(document.activeElement).toBe(condition("Score"));
  });

  it("compares dates with a date input", () => {
    setup();
    expect(filterInput("Due").type).toBe("date");
    expect(conditions("Due")).toEqual([
      "Is on",
      "Before",
      "After",
      "Between",
      "Is empty",
      "Is not empty",
    ]);
    choose("Due", "after");
    fireEvent.change(filterInput("Due"), { target: { value: "2026-02-10" } });
    expect(names()).toEqual(["Gamma"]);
  });

  it("checks values of select and checkbox columns", () => {
    const onChange = setup();
    fireEvent.click(menuButton("State"));
    fireEvent.click(screen.getByRole("checkbox", { name: "In progress" }));
    expect(onChange).toHaveBeenLastCalledWith([
      { id: "state", value: { operator: "anyOf", values: ["wip"] } },
    ]);
    expect(names()).toEqual(["Beta"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "In progress" }));
    expect(onChange).toHaveBeenLastCalledWith([]);

    fireEvent.click(menuButton("Done"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Unchecked" }));
    expect(names()).toEqual(["Beta", "Gamma"]);
  });

  it("reads the number a column of percentages shows, and a day in a column of times", () => {
    const onChange = setup({
      data: [
        { ...tasks[0]!, score: 0.45, due: "2026-01-10T10:00" },
        { ...tasks[1]!, score: 0.1, due: "2026-01-11T10:00" },
      ],
      columns: [
        { id: "name", header: "Name" },
        { id: "score", header: "Score", filterable: true, format: { style: "percent" } },
        { id: "due", header: "Due", filterable: true, editor: "datetime" },
      ],
    });
    for (const text of ["45%", "45"]) {
      fireEvent.change(filterInput("Score"), { target: { value: text } });
      expect(filterInput("Score").value).toBe(text);
      expect(filterInput("Score").getAttribute("aria-invalid")).toBeNull();
      expect(names()).toEqual(["Alpha"]);
    }
    expect(onChange).toHaveBeenLastCalledWith([
      { id: "score", value: { operator: "equals", value: 0.45 } },
    ]);
    fireEvent.click(menuButton("Due"));
    fireEvent.click(menuButton("Score"));
    expect(filterInput("Score").value).toBe("45%");
    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    fireEvent.change(filterInput("Due"), { target: { value: "2026-01-11" } });
    expect(names()).toEqual(["Beta"]);
  });

  it("finds a select by the label it shows, with a plain string", () => {
    setup({ defaultColumnFilters: [{ id: "state", value: "progress" }] });
    expect(names()).toEqual(["Beta"]);
  });

  it("still applies plain strings to every kind, and shows them", () => {
    setup({
      defaultColumnFilters: [
        { id: "score", value: "2" },
        { id: "state", value: "wi" },
      ],
    });
    expect(names()).toEqual(["Beta"]);
    expect(filterInput("Score").value).toBe("2");
    expect(condition("Score").value).toBe("contains");
    fireEvent.click(menuButton("State"));
    const box = screen.getByRole("checkbox", { name: "In progress" }) as HTMLInputElement;
    expect(box.checked).toBe(true);
  });

  it("follows an owner that refuses a change", () => {
    const onChange = setup({ columnFilters: [] });
    fireEvent.click(menuButton("Score"));
    choose("Score", "lessThan");
    fireEvent.change(filterInput("Score"), { target: { value: "5" } });
    expect(onChange).toHaveBeenCalled();
    expect(filterInput("Score").value).toBe("");
    expect(names()).toHaveLength(3);
  });

  it("starts with the focus on a button", () => {
    setup();
    fireEvent.click(menuButton("Score"));
    expect(document.activeElement?.textContent).toBe("Sort low to high");
  });
});

describe("sorting by several columns", () => {
  const header = (column: string) =>
    menuButton(column).closest("th")?.querySelector(".gridly-header-sort") as HTMLElement;
  const place = (column: string) =>
    menuButton(column).closest("th")?.querySelector(".gridly-sort-place")?.textContent;

  it("adds, cycles and removes a column with Shift, and sorts by one without", () => {
    const onSortingChange = vi.fn();
    setup({ onSortingChange });
    fireEvent.click(header("State"));
    expect(place("State")).toBeUndefined();
    fireEvent.click(header("Name"), { shiftKey: true });
    expect(onSortingChange).toHaveBeenLastCalledWith([
      { id: "state", desc: false },
      { id: "name", desc: false },
    ]);
    expect([place("State"), place("Name")]).toEqual(["1", "2"]);
    expect(screen.getByRole("button", { name: "Name Sort 2 of 2" })).toBe(header("Name"));
    fireEvent.click(header("Name"), { shiftKey: true });
    expect(names()).toEqual(["Gamma", "Alpha", "Beta"]);
    fireEvent.click(header("Name"), { shiftKey: true });
    expect(onSortingChange).toHaveBeenLastCalledWith([{ id: "state", desc: false }]);
    fireEvent.click(header("Name"));
    expect(onSortingChange).toHaveBeenLastCalledWith([{ id: "name", desc: false }]);
  });

  it("adds a column with Shift+Enter, without waiting for the click a browser makes of it", () => {
    const onSortingChange = vi.fn();
    setup({ onSortingChange, defaultSorting: [{ id: "state", desc: false }] });
    // Cancelled, so the browser makes no second click of this key press.
    expect(fireEvent.keyDown(header("Name"), { key: "Enter", shiftKey: true })).toBe(false);
    expect(onSortingChange).toHaveBeenCalledTimes(1);
    expect(onSortingChange).toHaveBeenLastCalledWith([
      { id: "state", desc: false },
      { id: "name", desc: false },
    ]);
  });

  it("adds to the sort from the menu and leaves the other columns in it", () => {
    const onSortingChange = vi.fn();
    setup({ onSortingChange, defaultSorting: [{ id: "state", desc: false }] });
    fireEvent.click(menuButton("State"));
    expect(screen.queryByRole("group", { name: "Add to sort" })).toBeNull();
    fireEvent.click(menuButton("Name"));
    const then = () => screen.getByRole("button", { name: "Sort Z to A, after the others" });
    expect(screen.getByRole("group", { name: "Add to sort" })).not.toBeNull();
    fireEvent.click(then());
    expect(onSortingChange).toHaveBeenLastCalledWith([
      { id: "state", desc: false },
      { id: "name", desc: true },
    ]);
    expect(screen.getByRole("group", { name: "Sort 2 of 2" })).not.toBeNull();
    expect(then().getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(then());
    expect(onSortingChange).toHaveBeenLastCalledWith([{ id: "state", desc: false }]);
    fireEvent.click(screen.getByRole("button", { name: "Sort A to Z" }));
    expect(onSortingChange).toHaveBeenLastCalledWith([{ id: "name", desc: false }]);
  });
});
