// @vitest-environment jsdom

import { StrictMode, useState, type ComponentProps } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Grid } from "../components/Grid.js";
import { GridCore } from "../components/GridCore.js";
import type { GridColumnDef, GridSortingState } from "../components/types.js";
import {
  useGridForm,
  type GridForm,
  type GridSubmission,
  type UseGridFormOptions,
} from "../form/useGridForm.js";
import { filterInput } from "../testing/columnMenu.js";
import { fakeServer, itemColumns, type Item } from "../testing/fakeServer.js";
import { cellAt, fillTo, undo } from "../testing/formGrid.js";
import { ROW, stubGridLayout } from "../testing/gridLayout.js";
import {
  useGridServerData,
  type GridServerData,
  type UseGridServerDataOptions,
} from "./useGridServerData.js";

let copied: string | null = null;

beforeAll(() => {
  stubGridLayout();
  Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
    if (typeof options === "object" && options.top !== undefined) this.scrollTop = options.top;
  } as typeof Element.prototype.scrollTo;
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return Number(this.querySelector("table")?.getAttribute("aria-rowcount") ?? 0) * ROW;
    },
  });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: (text: string) => {
        copied = text;
        return Promise.resolve();
      },
    },
  });
});
beforeEach(() => {
  copied = null;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Server = ReturnType<typeof fakeServer>;

/** The latest values of the hooks in `show`. */
const now: { data: GridServerData<Item>; form: GridForm<Item> } = {
  data: undefined as never,
  form: undefined as never,
};

const grid = () => document.querySelector(".gridly-grid") as HTMLElement;
const at = (position: number, column = 0) =>
  document.querySelector(`tr[data-position="${position}"]`)?.children[column] as
    HTMLElement | undefined;
const text = (position: number, column = 0) => at(position, column)?.textContent;
const isPlaceholder = (position: number) =>
  document
    .querySelector(`tr[data-position="${position}"]`)
    ?.classList.contains("gridly-skeleton-row") === true;
/** Lets answers arrive, and the requests that wait for the scrolling to calm down go out. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 130)));
const scrollTo = async (position: number) => {
  await act(async () => {
    grid().scrollTop = position * ROW;
  });
  await settle();
};
const press = (key: string, extra: object = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ...extra });
const click = (position: number, column = 0, extra: object = {}) => {
  fireEvent.mouseDown(at(position, column)!, extra);
  fireEvent.mouseUp(at(position, column)!, extra);
};
const paste = (value: string) =>
  fireEvent.paste(document.activeElement ?? document.body, {
    clipboardData: { getData: () => value },
  });
const edit = async (position: number, column: number, value: string) => {
  click(position, column);
  fireEvent.doubleClick(at(position, column)!);
  const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => expect(document.querySelector(".gridly-editor-input")).toBeNull());
};
const alerts = () => screen.queryAllByRole("alert").map((alert) => alert.textContent);

type HookOptions = Partial<UseGridServerDataOptions<Item>>;

/** A form the consumer runs, over rows of the server. */
async function show(
  server: Server,
  {
    form: formOptions = {},
    grid: gridProps = {},
    columns = itemColumns,
    ...options
  }: HookOptions & {
    form?: Partial<UseGridFormOptions<Item>>;
    grid?: Partial<ComponentProps<typeof GridCore<Item>>>;
    columns?: GridColumnDef<Item>[];
  } = {},
) {
  function Harness(props: { queryKey?: string }) {
    const data = useGridServerData<Item>({
      getRows: server.getRows,
      getRowId: (row) => row.id,
      ...options,
      ...props,
    });
    const form = useGridForm<Item>({ ...data.formOptions, columns, ...formOptions });
    now.data = data;
    now.form = form;
    return <GridCore<Item> {...form.gridProps} {...gridProps} />;
  }
  const view = render(<Harness />);
  await settle();
  return { ...view, query: (queryKey: string) => view.rerender(<Harness queryKey={queryKey} />) };
}

/** A read-only grid straight from the hook. */
async function showPlain(
  server: Server,
  gridProps: Partial<ComponentProps<typeof GridCore<Item>>> = {},
  options: HookOptions = {},
) {
  function Harness() {
    const data = useGridServerData<Item>({
      getRows: server.getRows,
      getRowId: (row) => row.id,
      ...options,
    });
    now.data = data;
    return <GridCore<Item> {...data.gridProps} columns={itemColumns} {...gridProps} />;
  }
  const view = render(<Harness />);
  await settle();
  return view;
}

describe("loading", () => {
  it("shows the height of all 100,000 rows and loads only those in view", async () => {
    const server = fakeServer(100_000);
    await showPlain(server);
    expect(server.ranges()).toEqual([[0, 100]]);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("100001");
    expect(text(0)).toBe("Item 0");
    await scrollTo(70_050);
    expect(server.ranges().slice(1)).toEqual([[70_000, 70_100]]);
    expect(text(70_050)).toBe("Item 70050");
    expect(at(70_050)!.closest("tr")!.getAttribute("aria-rowindex")).toBe("70052");
    expect(document.querySelectorAll("tbody tr").length).toBeLessThan(40);
    // Known rows are not asked for again.
    await scrollTo(0);
    expect(server.calls).toHaveLength(2);
  });

  it("asks once in StrictMode", async () => {
    const server = fakeServer(1000);
    function Harness() {
      const data = useGridServerData<Item>({ getRows: server.getRows, getRowId: (row) => row.id });
      return <Grid<Item> {...data.gridProps} columns={itemColumns} />;
    }
    render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    );
    await settle();
    expect(server.ranges()).toEqual([[0, 100]]);
    expect(text(3)).toBe("Item 3");
  });

  it("shows placeholders until the rows are there, and drives `loading`", async () => {
    const server = fakeServer(1000, { manual: true });
    await showPlain(server);
    expect(document.querySelectorAll(".gridly-skeleton-row").length).toBeGreaterThan(3);
    expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
    await server.calls[0]!.answer();
    expect(screen.getByRole("grid").hasAttribute("aria-busy")).toBe(false);
    await scrollTo(500);
    expect(isPlaceholder(500)).toBe(true);
    expect(screen.getByRole("status").textContent).toBe("Loading…");
    // In view with the rows above it: the end of one block and the start of the next.
    expect(server.ranges().slice(1)).toEqual([
      [400, 500],
      [500, 600],
    ]);
    await server.calls[2]!.answer();
    expect(text(500)).toBe("Item 500");
  });

  it("skips no row when one is deleted on the server between two blocks in view", async () => {
    const server = fakeServer(300);
    await showPlain(server);
    server.rows = server.rows.filter(({ id }) => id !== "r10");
    await scrollTo(94);
    expect([98, 99, 100].map((position) => text(position))).toEqual([
      "Item 99",
      "Item 100",
      "Item 101",
    ]);
    expect(now.data.rows.some(({ id }) => id === "r10")).toBe(false);
  });

  it("offers to try again after an error", async () => {
    const server = fakeServer(1000);
    server.broken = true;
    await showPlain(server);
    expect(alerts()).toEqual(["Some rows could not be loadedTry again"]);
    expect(now.data.error).toEqual(new Error("offline"));
    server.broken = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await settle();
    expect(alerts()).toEqual([]);
    expect(text(0)).toBe("Item 0");
  });

  it("says that nothing matches, and shows the empty state only without filters", async () => {
    const server = fakeServer(10);
    await showPlain(server, { emptyState: "Nothing yet" });
    fireEvent.change(filterInput(), { target: { value: "zzz" } });
    await settle();
    expect(screen.getByText("No matching rows")).toBeTruthy();
    cleanup();
    await showPlain(fakeServer(0), { emptyState: "Nothing yet" });
    expect(screen.getByText("Nothing yet")).toBeTruthy();
  });
});

describe("sorting and filtering on the server", () => {
  it("asks the server, starts at the top, and shows its order", async () => {
    const server = fakeServer(5000);
    await showPlain(server);
    await scrollTo(2000);
    fireEvent.click(screen.getByRole("button", { name: "Qty" }));
    await settle();
    const last = server.calls.at(-1)!;
    expect(last).toMatchObject({ start: 0, filters: [] });
    expect(last.sorting).toHaveLength(1);
    expect(grid().scrollTop).toBe(0);
    expect(text(0)).toBe(last.sorting[0]!.desc ? "Item 4999" : "Item 0");
    fireEvent.change(filterInput(), { target: { value: "Item 499" } });
    await settle();
    expect(server.calls.at(-1)!.filters).toEqual([{ id: "name", value: "Item 499" }]);
    expect(now.data.rowCount).toBe(11);
  });

  it("loads only the first page when the app changes the sort further down", async () => {
    const server = fakeServer(100_000);
    function Harness() {
      const [sorting, setSorting] = useState<GridSortingState>([]);
      const data = useGridServerData<Item>({
        getRows: server.getRows,
        getRowId: (row) => row.id,
        sorting,
        onSortingChange: setSorting,
      });
      return (
        <>
          <button onClick={() => setSorting([{ id: "qty", desc: true }])}>Sort from the app</button>
          <GridCore<Item> {...data.gridProps} columns={itemColumns} />
        </>
      );
    }
    render(<Harness />);
    await settle();
    await scrollTo(70_050);
    const asked = server.calls.length;
    // As in a browser, the scroll event of a write comes later than the rows of a fast server.
    const scroller = grid();
    const dispatch = scroller.dispatchEvent.bind(scroller);
    vi.spyOn(scroller, "dispatchEvent").mockImplementation((event) => {
      if (event.type !== "scroll") return dispatch(event);
      setTimeout(() => dispatch(event), 16);
      return true;
    });
    fireEvent.click(screen.getByRole("button", { name: "Sort from the app" }));
    await settle();
    await settle();
    expect(server.ranges().slice(asked)).toEqual([[0, 100]]);
    expect(text(0)).toBe("Item 99999");
  });

  it("never shows the answer to an earlier filter", async () => {
    const server = fakeServer(5000, { manual: true });
    await showPlain(server);
    await server.calls[0]!.answer();
    fireEvent.change(filterInput(), { target: { value: "Item 4" } });
    fireEvent.change(filterInput(), { target: { value: "Item 42" } });
    await settle();
    const [, first, second] = server.calls;
    expect(first!.signal.aborted).toBe(true);
    await second!.answer();
    expect(text(1)).toBe("Item 420");
    await first!.answer();
    expect(text(1)).toBe("Item 420");
  });

  it("starts again for another `queryKey`", async () => {
    const server = fakeServer(500);
    const { query } = await show(server);
    query("search");
    await settle();
    expect(server.ranges()).toEqual([
      [0, 100],
      [0, 100],
    ]);
  });
});

describe("the draft", () => {
  it("keeps an edited row through scrolling, sorting and filtering, up to the submit", async () => {
    const server = fakeServer(100_000);
    const onSubmit = vi.fn<(submission: GridSubmission<Item>) => void>();
    await show(server, { form: { onSubmit } });
    await edit(3, 0, "Mine");
    await scrollTo(50_000);
    await edit(50_000, 1, "7");
    fireEvent.change(filterInput(), { target: { value: "Item 99" } });
    await settle();
    expect(text(0)).toBe("Item 99");
    const changes = [
      { rowId: "r3", columnId: "name", previous: "Item 3", next: "Mine" },
      { rowId: "r50000", columnId: "qty", previous: 50_000, next: 7 },
    ];
    expect(now.form.changes).toEqual(changes);
    expect(now.form.addedRows).toEqual([]);
    // Only the rows shown and the edited ones are kept.
    expect(now.form.data.length).toBe(now.data.rows.length + 2);
    let outcome;
    await act(async () => {
      outcome = await now.form.submit();
    });
    expect(outcome).toEqual({ status: "submitted" });
    expect(onSubmit.mock.calls[0]![0].changes).toEqual(changes);
    expect(onSubmit.mock.calls[0]![0].changedRows.map(({ id }) => id)).toEqual(["r3", "r50000"]);
    await settle();
    expect(now.form.isDirty).toBe(false);
  });

  it("shows the edit again when its row comes back", async () => {
    const server = fakeServer(1000);
    await show(server);
    await edit(3, 0, "Mine");
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    fireEvent.change(filterInput(), { target: { value: "" } });
    await settle();
    expect(text(3)).toBe("Mine");
    expect(at(3)!.classList.contains("gridly-cell-changed")).toBe(true);
  });

  it("loads again after a save, and does not bring old values back meanwhile", async () => {
    const server = fakeServer(1000);
    await show(server, {
      form: {
        onSubmit: ({ changes }) => {
          for (const { rowId, columnId, next } of changes) {
            const row = server.rows.find(({ id }) => id === rowId)!;
            Object.assign(row, { [columnId]: next });
          }
          server.manual = true;
        },
      },
    });
    await edit(3, 0, "Mine");
    await act(() => now.form.submit());
    await settle();
    expect(text(3)).toBe("Mine");
    expect(now.form.isDirty).toBe(false);
    expect(now.form.conflicts).toEqual([]);
    expect(server.calls).toHaveLength(2);
    await server.calls[1]!.answer();
    expect(text(3)).toBe("Mine");
    expect(now.form.isDirty).toBe(false);
  });

  it("keeps the rows a partial save left, with their errors, and nothing else, after the reload", async () => {
    const server = fakeServer(300);
    let made = 0;
    let sent: GridSubmission<Item> | undefined;
    const onSubmit = vi.fn((submission: GridSubmission<Item>) => {
      if (sent !== undefined) return undefined;
      sent = submission;
      server.rows = server.rows
        .filter(({ id }) => id !== "r5")
        // Saving also touches a field of the refused row that nobody edited.
        .map((row) =>
          row.id === "r1"
            ? { ...row, name: "Saved" }
            : row.id === "r2" || row.id === "r3"
              ? { ...row, kind: "touched" }
              : row,
        );
      server.rows.splice(1, 0, { id: "real1", name: "Added", qty: 7, kind: "" });
      return {
        saved: "others" as const,
        errors: [
          { rowId: "r2", columnId: "name", message: "Name taken" },
          { rowId: "r3", message: "Row locked" },
          { rowId: "r6", message: "In use" },
          { rowId: "n2", columnId: "name", message: "Name missing" },
        ],
        ids: { n1: "real1" },
      };
    });
    await show(server, {
      form: { onSubmit, createRow: () => ({ id: `n${++made}`, name: "Added", qty: 7, kind: "" }) },
    });
    await edit(1, 0, "Saved");
    await edit(2, 0, "Taken");
    await edit(3, 0, "Locked");
    act(() => void now.form.deleteRows(["r5", "r6"]));
    act(() => void now.form.addRows(2));
    let outcome;
    await act(async () => {
      outcome = await now.form.submit();
    });
    expect(outcome).toMatchObject({ status: "partial", unsavedRowIds: ["r2", "r3", "n2", "r6"] });
    expect(sent!.addedRows).toHaveLength(2);
    const check = () => {
      expect(now.form.changes).toEqual([
        { rowId: "r2", columnId: "name", previous: "Item 2", next: "Taken" },
        { rowId: "r3", columnId: "name", previous: "Item 3", next: "Locked" },
      ]);
      expect(now.form.addedRows.map(({ id }) => id)).toEqual(["n2"]);
      expect(now.form.deletedRows.map(({ id }) => id)).toEqual(["r6"]);
      expect(now.form.errors.map(({ rowId, message }) => [rowId, message])).toEqual([
        ["r2", "Name taken"],
        ["n2", "Name missing"],
      ]);
      expect(now.form.rowErrors).toEqual([
        { rowId: "r3", message: "Row locked" },
        { rowId: "r6", message: "In use" },
      ]);
      expect(now.form.conflicts).toEqual([]);
    };
    check();
    await settle();
    check();
    await scrollTo(0);
    // In the place the server gives it, and once.
    expect([0, 1, 2, 3, 4, 5, 6].map((position) => text(position))).toEqual([
      "Item 0",
      "Added",
      "Saved",
      "Taken",
      "Locked",
      "Item 4",
      "Item 7",
    ]);
    expect(text(3, 2)).toBe("touched");
    expect(now.form.data.filter(({ id }) => id === "real1")).toHaveLength(1);
    // 300 rows, one deleted and one added by the save, one deleted and one added in the draft.
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("301");

    await scrollTo(200);
    check();
    await scrollTo(0);
    await edit(3, 0, "Free");
    await edit(4, 0, "Unlocked");
    expect(now.form.rowErrors).toEqual([{ rowId: "r6", message: "In use" }]);
    act(() => void now.form.deleteRows(["n2"]));
    await act(async () => {
      outcome = await now.form.submit();
    });
    expect(outcome).toEqual({ status: "submitted" });
    expect(onSubmit.mock.calls[1]?.[0]).toMatchObject({
      changes: [
        { rowId: "r2", next: "Free" },
        { rowId: "r3", next: "Unlocked" },
      ],
      addedRows: [],
      deletedRows: [{ id: "r6" }],
    });
  });

  it("keeps the error of a refused row whose other fields are new objects in every answer", async () => {
    const server = fakeServer(300);
    await show(server, {
      getRows: async (request) => {
        const result = await server.getRows(request);
        // As JSON from a server has them, in a field no column shows.
        return { ...result, rows: result.rows.map((row) => ({ ...row, tags: ["a"] })) };
      },
      form: {
        onSubmit: () => ({ saved: "others", errors: [{ rowId: "r1", message: "Row locked" }] }),
      },
    });
    await edit(1, 0, "One");
    await edit(2, 0, "Two");
    await act(() => now.form.submit());
    await settle();
    const refused = [{ rowId: "r1", message: "Row locked" }];
    expect(now.form.rowErrors).toEqual(refused);
    act(() => now.data.refresh());
    await settle();
    expect(now.form.rowErrors).toEqual(refused);
    await edit(1, 0, "Else");
    expect(now.form.rowErrors).toEqual([]);
  });

  it("drops the error of a refused row when the server has the same values now", async () => {
    const server = fakeServer(100);
    await show(server, {
      form: { onSubmit: () => ({ errors: [{ rowId: "r3", message: "Row locked" }] }) },
    });
    await edit(3, 0, "Mine");
    await act(() => now.form.submit());
    expect(now.form.rowErrors).toHaveLength(1);
    server.rows = server.rows.map((row) => (row.id === "r3" ? { ...row, name: "Mine" } : row));
    act(() => now.data.refresh());
    await settle();
    expect(now.form.isDirty).toBe(false);
    expect(now.form.rowErrors).toEqual([]);
  });

  it("does not take rows that arrive during a submit for added ones", async () => {
    const server = fakeServer(1000);
    let save = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => (save = resolve)));
    await show(server, { form: { onSubmit } });
    await edit(3, 0, "Mine");
    let done: Promise<unknown> = Promise.resolve();
    await act(async () => {
      done = now.form.submit();
    });
    await scrollTo(500);
    expect(isPlaceholder(500)).toBe(true);
    await act(async () => {
      save();
      await done;
    });
    await settle();
    expect(now.form.addedRows).toEqual([]);
    expect(now.form.isDirty).toBe(false);
    expect(text(500)).toBe("Item 500");
  });

  it("shows rows that arrived during a submit that failed", async () => {
    const server = fakeServer(1000);
    let fail = () => {};
    const onSubmit = () => new Promise<void>((_, reject) => (fail = () => reject(new Error("no"))));
    await show(server, { form: { onSubmit } });
    await edit(3, 0, "Mine");
    let done: Promise<unknown> = Promise.resolve();
    await act(async () => {
      done = now.form.submit();
    });
    await scrollTo(500);
    await act(async () => {
      fail();
      await done;
    });
    expect(text(500)).toBe("Item 500");
    expect(now.form.changes).toHaveLength(1);
  });

  it("keeps an edit when the server's value changed under it, and says so", async () => {
    const server = fakeServer(1000);
    await show(server);
    await edit(3, 0, "Mine");
    Object.assign(server.rows[3]!, { name: "Theirs", qty: 99 });
    act(() => now.data.refresh());
    await settle();
    expect([text(3), text(3, 1)]).toEqual(["Mine", "99"]);
    // `previous` is what the user saw, so the server can tell that it changed since.
    const change = { rowId: "r3", columnId: "name", previous: "Item 3", next: "Mine" };
    expect(now.form.changes).toEqual([change]);
    expect(now.form.conflicts).toEqual([{ ...change, server: "Theirs" }]);
    // Without the edit the cell is the server's, not an old value that would be saved.
    act(() => at(3)!.focus());
    act(() => void undo());
    expect(now.form.changes).toEqual([]);
    expect(now.form.conflicts).toEqual([]);
    expect(text(3)).toBe("Theirs");
  });

  it("reports a deleted row that changed on the server, until the deletion is undone", async () => {
    const server = fakeServer(300);
    await show(server);
    act(() => void now.form.deleteRows(["r3", "r4"]));
    server.rows = server.rows.map((row) => (row.id === "r3" ? { ...row, name: "Theirs" } : row));
    act(() => now.data.refresh());
    await settle();
    // What was deleted is still the row the user saw, so the server can compare it.
    expect(now.form.deletedRows.map(({ name }) => name)).toEqual(["Item 3", "Item 4"]);
    expect(now.form.rowConflicts).toEqual([
      { kind: "deleted-row-changed", rowId: "r3", server: server.rows[3] },
    ]);
    expect(now.form.conflicts).toEqual([]);
    act(() => void now.form.undo());
    expect(now.form.rowConflicts).toEqual([]);
    expect(text(3)).toBe("Theirs");
  });

  it("reports an edited row that is gone from the server once every row is loaded", async () => {
    const server = fakeServer(50);
    await show(server);
    await edit(3, 0, "Mine");
    server.rows = server.rows.filter(({ id }) => id !== "r3");
    // A filter that leaves the row out says nothing about it.
    fireEvent.change(filterInput(), { target: { value: "Item 4" } });
    await settle();
    expect(now.form.rowConflicts).toEqual([]);
    fireEvent.change(filterInput(), { target: { value: "" } });
    await settle();
    const gone = [{ kind: "edited-row-deleted", rowId: "r3" }];
    expect(now.form.rowConflicts).toEqual(gone);
    expect(now.form.changes).toHaveLength(1);
    // Known is known, also while a filter is set.
    fireEvent.change(filterInput(), { target: { value: "Item 4" } });
    await settle();
    expect(now.form.rowConflicts).toEqual(gone);
    act(() => now.form.reset());
    expect(now.form.rowConflicts).toEqual([]);
  });

  it("does not take a row that is only not loaded, or not searched for, for a deleted one", async () => {
    const server = fakeServer(300);
    const { query } = await show(server);
    await edit(3, 0, "Mine");
    await scrollTo(250);
    act(() => now.data.refresh());
    await settle();
    expect(now.data.rows.some(({ id }) => id === "r3")).toBe(false);
    expect(now.form.rowConflicts).toEqual([]);
    server.rows = server.rows.slice(100, 150);
    query("search");
    await settle();
    expect(now.data.rows).toHaveLength(50);
    expect(now.form.rowConflicts).toEqual([]);
  });

  it("remembers a conflict while its row is filtered away, and forgets it with the save", async () => {
    const server = fakeServer(300);
    await show(server, { form: { onSubmit: () => {} } });
    await edit(3, 0, "Mine");
    Object.assign(server.rows[3]!, { name: "Theirs" });
    act(() => now.data.refresh());
    await settle();
    expect(now.form.conflicts).toHaveLength(1);
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    expect(now.form.conflicts).toMatchObject([{ rowId: "r3", server: "Theirs" }]);
    await act(() => now.form.submit());
    expect(now.form.conflicts).toEqual([]);
  });

  it("says in the summary of `Grid` what happened to whole rows", async () => {
    const server = fakeServer(50);
    function Harness() {
      const data = useGridServerData<Item>({ getRows: server.getRows, getRowId: (row) => row.id });
      now.data = data;
      return (
        <Grid<Item>
          {...data.gridProps}
          columns={itemColumns}
          onSubmit={() => {}}
          createRow={() => ({ id: "new", name: "", qty: 0, kind: "" })}
        />
      );
    }
    render(<Harness />);
    await settle();
    await edit(3, 0, "Mine");
    fireEvent.contextMenu(at(5)!);
    fireEvent.click(screen.getByRole("menuitem", { name: /Delete/ }));
    server.rows = server.rows
      .filter(({ id }) => id !== "r3")
      .map((row) => (row.id === "r5" ? { ...row, qty: 99 } : row));
    act(() => now.data.refresh());
    await settle();
    const summary = document.querySelector(".gridly-toolbar-status")!.textContent;
    expect(summary).toContain("1 deleted row changed on the server");
    expect(summary).toContain("1 edited row was deleted on the server");
  });

  it("drops edits on reset and takes the server's rows", async () => {
    const server = fakeServer(1000);
    await show(server);
    await edit(3, 0, "Mine");
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    act(() => now.form.reset());
    expect(now.form.isDirty).toBe(false);
    expect(now.form.data).toHaveLength(now.data.rows.length);
  });

  it("undoes an edit in a row that is not loaded, and says that it is elsewhere", async () => {
    const server = fakeServer(1000);
    await show(server);
    await edit(3, 0, "Mine");
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    click(0);
    act(() => void undo());
    expect(now.form.changes).toEqual([]);
    expect(alerts()).toEqual(["This changed rows that are not shown"]);
  });

  it("refuses to undo a saved edit in a row that is gone", async () => {
    const server = fakeServer(1000);
    await show(server, { form: { onSubmit: () => {} } });
    await edit(3, 0, "Mine");
    await act(() => now.form.submit());
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    let outcome;
    act(() => {
      outcome = now.form.undo();
    });
    expect(outcome).toEqual({ status: "conflict" });
    expect(now.form.isDirty).toBe(false);
  });

  it("does not take an open editor away with a refresh", async () => {
    const server = fakeServer(1000);
    await show(server);
    click(3);
    fireEvent.doubleClick(at(3)!);
    const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Typing" } });
    server.rows = server.rows.slice(200);
    act(() => now.data.refresh());
    await settle();
    expect(document.querySelector(".gridly-editor-input")).toBe(input);
    fireEvent.keyDown(input, { key: "Enter" });
    await settle();
    expect(now.form.changes).toMatchObject([{ rowId: "r3", next: "Typing" }]);
    expect(text(0)).toBe("Item 200");
  });

  it("runs in the form of `Grid` itself, with the server's rows as they load", async () => {
    const server = fakeServer(1000);
    const onSubmit = vi.fn();
    function Harness() {
      const data = useGridServerData<Item>({ getRows: server.getRows, getRowId: (row) => row.id });
      return <Grid<Item> {...data.gridProps} columns={itemColumns} onSubmit={onSubmit} />;
    }
    render(<Harness />);
    await settle();
    await edit(3, 0, "Mine");
    await scrollTo(500);
    expect(text(500)).toBe("Item 500");
    expect(screen.getByText("1 changed cell")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    expect(onSubmit.mock.calls[0]![0].changes).toHaveLength(1);
  });
});

describe("added and deleted rows", () => {
  const createRow = () => ({ id: "new", name: "New", qty: 0, kind: "" });

  it("stand after the last row, under every filter, until they are saved", async () => {
    const server = fakeServer(1000);
    await show(server, { form: { createRow } });
    act(() => void now.form.insertRow({ after: "r3" }));
    await settle();
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("1002");
    expect(text(1000)).toBe("New");
    expect(text(4)).toBeUndefined();
    fireEvent.change(filterInput(), { target: { value: "Item 99" } });
    await settle();
    expect(text(11)).toBe("New");
    expect(now.form.addedRows).toHaveLength(1);
  });

  it("close the gap of a deleted row, and load the rows after it from the right place", async () => {
    const server = fakeServer(1000);
    await show(server);
    act(() => void now.form.deleteRows(["r0", "r2"]));
    expect([text(0), text(1)]).toEqual(["Item 1", "Item 3"]);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("999");
    await scrollTo(400);
    expect(text(400)).toBe("Item 402");
    fireEvent.change(filterInput(), { target: { value: "Item 9" } });
    await settle();
    expect(now.form.deletedRows.map(({ id }) => id)).toEqual(["r0", "r2"]);
    act(() => void now.form.undo());
    expect(now.form.isDirty).toBe(false);
  });

  it("undo a deletion in the event that made it", async () => {
    const server = fakeServer(1000);
    await show(server, { form: { createRow } });
    act(() => {
      now.form.addRows();
      now.form.deleteRows(["r2"]);
      expect(now.form.undo()).toEqual({ status: "applied" });
    });
    expect([text(1), text(2), text(3)]).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect(now.form.deletedRows).toEqual([]);
    expect(now.form.addedRows).toHaveLength(1);
    act(() => void now.form.undo());
    expect(now.form.isDirty).toBe(false);
  });

  it("show a saved row, and no deleted one, until the reload that can also fail", async () => {
    const server = fakeServer(300);
    let made = 0;
    await show(server, {
      form: {
        createRow: () => ({ ...createRow(), id: `n${++made}`, name: `New ${made}` }),
        onSubmit: ({ addedRows, deletedRows }) => {
          const deleted = new Set(deletedRows.map(({ id }) => id));
          server.rows = [
            ...addedRows.map((row) => ({ ...row, id: `real-${row.id}` })),
            ...server.rows.filter(({ id }) => !deleted.has(id)),
          ];
          server.broken = true;
          return { ids: Object.fromEntries(addedRows.map(({ id }) => [id, `real-${id}`])) };
        },
      },
    });
    const rowCount = () => screen.getByRole("grid").getAttribute("aria-rowcount");
    act(() => void now.form.addRows(1));
    act(() => void now.form.deleteRows(["r1"]));
    await act(() => now.form.submit());
    await settle();
    expect(alerts()).toEqual(["Some rows could not be loadedTry again"]);
    expect(now.form.isDirty).toBe(false);
    expect(rowCount()).toBe("301");
    expect(text(299)).toBe("New 1");
    await scrollTo(0);
    expect([text(0), text(1)]).toEqual(["Item 0", "Item 2"]);
    // A second save before the reload keeps the row of the first one.
    act(() => void now.form.addRows(1));
    await act(() => now.form.submit());
    await settle();
    expect([text(299), text(300)]).toEqual(["New 1", "New 2"]);
    act(() => void now.form.deleteRows(["real-n1"]));
    expect(text(299)).toBe("New 2");
    expect(now.form.deletedRows.map(({ id }) => id)).toEqual(["real-n1"]);
    act(() => void now.form.undo());

    server.broken = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await settle();
    await scrollTo(0);
    expect([text(0), text(1), text(2), text(3)]).toEqual(["New 2", "New 1", "Item 0", "Item 2"]);
    expect(rowCount()).toBe("302");
    expect(now.form.isDirty).toBe(false);
  });

  it("refuses to delete rows it does not have, instead of leaving them out", async () => {
    await show(fakeServer(1000));
    let outcome;
    act(() => {
      outcome = now.form.deleteRows(["r0", "r900"]);
    });
    expect(outcome).toEqual({ status: "rejected", reason: "unknown-row" });
    expect(now.form.isDirty).toBe(false);
  });
});

describe("rows that are not loaded", () => {
  it("lets keys move there, and makes the cell active once it is loaded", async () => {
    const server = fakeServer(10_000);
    await show(server);
    click(2, 1);
    server.manual = true;
    press("End", { ctrlKey: true });
    await settle();
    expect(isPlaceholder(9999)).toBe(true);
    // Nothing goes into the cell the user came from.
    press("x");
    press("Delete");
    paste("oops");
    expect(document.querySelector(".gridly-editor-input")).toBeNull();
    expect(now.form.isDirty).toBe(false);
    expect(alerts()[0]).toContain("not loaded yet");
    press("ArrowUp");
    await settle();
    await server.calls.at(-1)!.answer();
    expect(document.activeElement).toBe(at(9998, 2));
    expect(at(9998, 2)!.getAttribute("aria-current")).toBe("true");
  });

  it("moves down over the edge of the loaded rows without jumping", async () => {
    const server = fakeServer(1000);
    await show(server, { pageSize: 20, grid: { overscan: 0 } });
    await scrollTo(500);
    click(505);
    press("ArrowDown", { ctrlKey: true });
    await settle();
    expect(document.activeElement).toBe(at(999));
    press("ArrowUp", { ctrlKey: true });
    await settle();
    expect(document.activeElement).toBe(at(0));
    for (let step = 0; step < 45; step += 1) press("ArrowDown");
    await settle();
    expect(document.activeElement).toBe(at(45));
  });

  it("selects the loaded rows around the active cell with Ctrl+A, and copies just those", async () => {
    const server = fakeServer(1000);
    await show(server);
    await scrollTo(550);
    click(550);
    press("a", { ctrlKey: true });
    expect(alerts()).toEqual(["Only 100 loaded rows are selected"]);
    press("c", { ctrlKey: true });
    await settle();
    expect(copied!.trimEnd().split("\n")).toHaveLength(100);
    expect(copied).toContain("Item 500\t");
  });

  it("stops a selection at the loaded rows", async () => {
    const server = fakeServer(1000);
    await show(server);
    click(3);
    await scrollTo(550);
    click(550, 0, { shiftKey: true });
    expect(alerts()).toEqual(["The selection stops at rows that are not loaded yet"]);
    press("c", { ctrlKey: true });
    await settle();
    expect(copied!.trimEnd().split("\n")).toHaveLength(97);
  });

  it("keeps a selection dragged past the loaded rows", async () => {
    const server = fakeServer(1000);
    await show(server, { pageSize: 20, grid: { overscan: 0 } });
    server.manual = true;
    const point = { clientX: 50, clientY: 5000, buttons: 1 };
    fireEvent.mouseDown(at(4)!, { clientX: 50, clientY: 200, buttons: 1 });
    fireEvent.mouseMove(window, point);
    // The view scrolls on over rows that are not there; the first row stays mounted meanwhile.
    await waitFor(() => expect(isPlaceholder(40)).toBe(true));
    fireEvent.mouseUp(window, point);
    await settle();
    press("c", { ctrlKey: true });
    await settle();
    expect(copied!.trimEnd().split("\n").length).toBeGreaterThan(10);
  });

  it("selects up to the last loaded row, also when the view jumps past it in one step", async () => {
    const server = fakeServer(1000);
    await show(server, { pageSize: 20, grid: { overscan: 0 } });
    server.manual = true;
    fireEvent.mouseDown(at(4)!, { clientX: 50, clientY: 200, buttons: 1 });
    // As one slow frame does: the rows between were never under the pointer.
    grid().scrollTop = 40 * ROW;
    await waitFor(() => expect(isPlaceholder(45)).toBe(true));
    const point = { clientX: 150, clientY: 5000, buttons: 1 };
    fireEvent.mouseMove(window, point);
    await settle();
    fireEvent.mouseUp(window, point);
    press("c", { ctrlKey: true });
    await settle();
    const rows = copied!.trimEnd().split("\n");
    expect(rows).toHaveLength(16);
    expect(rows.at(-1)).toBe("Item 19\t19");
  });

  it("refuses to copy, clear, cut or paste a given selection with a gap", async () => {
    const server = fakeServer(1000);
    await show(server, {
      grid: {
        cellSelection: [
          {
            anchorRowId: "r3",
            anchorColumnId: "name",
            focusRowId: "r550",
            focusColumnId: "name",
          },
        ],
      },
    });
    await scrollTo(550);
    act(() => at(550)!.focus());
    for (const key of ["c", "x"]) press(key, { ctrlKey: true });
    press("Delete");
    paste("oops");
    await settle();
    expect(copied).toBeNull();
    expect(now.form.isDirty).toBe(false);
    expect(alerts()[0]).toContain("Nothing was done");
  });

  it("refuses a paste that would reach rows that are not loaded, and clips at the end", async () => {
    const server = fakeServer(150, { manual: true });
    await show(server, { grid: { overscan: 0 } });
    await server.calls[0]!.answer();
    await scrollTo(90);
    click(98);
    paste("a\nb\nc");
    expect(now.form.isDirty).toBe(false);
    expect(alerts()[0]).toContain("not loaded yet");
    paste("a\nb");
    expect(now.form.changes.map(({ rowId }) => rowId)).toEqual(["r98", "r99"]);
    await server.calls.at(-1)!.answer();
    await scrollTo(149);
    click(149);
    paste("c\nd");
    expect(now.form.changes).toHaveLength(3);
  });

  it("refuses a fill over rows that are not loaded", async () => {
    const server = fakeServer(1000, { manual: true });
    await show(server, { pageSize: 5, grid: { overscan: 0 } });
    await server.calls[0]!.answer();
    // Rows 0 to 4, then 10 to 14: the block between them failed.
    await settle();
    for (const call of server.calls.slice(1)) {
      if (call.start === 5) await call.fail();
      else await call.answer();
    }
    expect(isPlaceholder(6)).toBe(true);
    click(2, 1);
    act(() => fillTo(10, 1));
    expect(now.form.isDirty).toBe(false);
    expect(alerts().at(-1)).toContain("not loaded yet");
  });

  it("says that find looks at the loaded rows", async () => {
    await show(fakeServer(1000));
    click(0);
    press("f", { ctrlKey: true });
    fireEvent.change(screen.getByRole("textbox", { name: "Find" }), {
      target: { value: "Item 9" },
    });
    expect(screen.getByText("1 of 11 in the loaded rows")).toBeTruthy();
    cleanup();
    await show(fakeServer(50));
    click(0);
    press("f", { ctrlKey: true });
    fireEvent.change(screen.getByRole("textbox", { name: "Find" }), {
      target: { value: "Item 9" },
    });
    expect(screen.getByText("1 of 1")).toBeTruthy();
  });

  it("does not go to a cell that is not loaded, and keeps the filters", async () => {
    await show(fakeServer(1000));
    await edit(3, 0, "Mine");
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    let went;
    act(() => {
      went = now.form.goToCell({ rowId: "r3", columnId: "name" });
    });
    expect(went).toBe(false);
    expect(now.data.columnFilters).toHaveLength(1);
    expect(alerts()[0]).toContain("not among the loaded rows");
  });

  describe("goToCell for an edited row that was loaded before", () => {
    const refresh = async () => {
      act(() => now.data.refresh());
      await settle();
    };
    const go = async () => {
      let went;
      act(() => {
        went = now.form.goToCell({ rowId: "r3", columnId: "qty" });
      });
      await settle();
      await settle();
      return went;
    };

    it("scrolls there and loads it, also when rows before it are gone", async () => {
      const server = fakeServer(1000);
      await show(server);
      await edit(3, 0, "Mine");
      await scrollTo(550);
      server.rows = server.rows.slice(1);
      await refresh();
      expect(now.data.rows.some(({ id }) => id === "r3")).toBe(false);
      expect(await go()).toBe(true);
      expect(text(2)).toBe("Mine");
      expect(document.activeElement).toBe(at(2, 1));
      expect(alerts()).toEqual([]);
    });

    it("says so when the row is not there any more", async () => {
      const server = fakeServer(1000);
      await show(server);
      await edit(3, 0, "Mine");
      await scrollTo(550);
      server.rows = server.rows.filter(({ id }) => id !== "r3");
      await refresh();
      expect(await go()).toBe(true);
      expect(alerts()[0]).toContain("not among the loaded rows");
      // Now that this is known, it does not scroll there again.
      expect(await go()).toBe(false);
    });

    it("leaves the focus to a user who went on meanwhile", async () => {
      const server = fakeServer(1000);
      await show(server);
      await edit(3, 0, "Mine");
      await scrollTo(550);
      await refresh();
      server.manual = true;
      const other = document.body.appendChild(document.createElement("input"));
      await go();
      other.focus();
      await server.calls.at(-1)!.answer();
      expect(text(3)).toBe("Mine");
      expect(document.activeElement).toBe(other);
      other.remove();
    });
  });
});

describe("a long scroll", () => {
  const start = async (options: Parameters<typeof show>[1] = {}) => {
    const server = fakeServer(100_000);
    await show(server, { pageSize: 1000, ...options });
    return server;
  };
  /** Through enough rows that the first ones are dropped. */
  const scrollAway = async () => {
    for (let block = 1; block <= 9; block += 1) await scrollTo(block * 1000 + 500);
  };
  const isLoaded = (id: string) => now.data.rows.some((row) => row.id === id);

  it("drops rows far from the view, but no edit, and loads them again", async () => {
    await start();
    await edit(3, 0, "Mine");
    await scrollAway();
    // The active cell moves on, so nothing holds the first rows any more.
    click(9500);
    await scrollTo(10_500);
    await scrollTo(11_500);
    expect(isLoaded("r1500")).toBe(false);
    // The spare rows, those in view, and the blocks of the active cell and of the next undo.
    expect(now.data.rows).toHaveLength(8000);
    expect(now.form.changes).toMatchObject([{ rowId: "r3", next: "Mine" }]);
    expect(text(11_500)).toBe("Item 11500");
    await scrollTo(1500);
    expect(text(1500)).toBe("Item 1500");
    await scrollTo(0);
    expect(text(3)).toBe("Mine");
  });

  it("keeps the active cell, and a selection up to its last row", async () => {
    await start();
    await scrollTo(1200);
    click(1200);
    await scrollTo(2300);
    click(2300, 0, { shiftKey: true });
    await scrollAway();
    expect(isLoaded("r5")).toBe(false);
    expect(isLoaded("r1200")).toBe(true);
    press("c", { ctrlKey: true });
    await settle();
    expect(copied!.trimEnd().split("\n")).toHaveLength(1101);
  });

  it("keeps an open editor with what was typed", async () => {
    await start();
    click(3);
    fireEvent.doubleClick(at(3)!);
    const input = document.querySelector(".gridly-editor-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Typing" } });
    await scrollAway();
    expect(document.querySelector(".gridly-editor-input")).toBe(input);
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(now.form.changes).toMatchObject([{ rowId: "r3", next: "Typing" }]));
  });

  it("keeps ticked rows so that they can be deleted, and deleted rows so that nothing moves", async () => {
    await start({ grid: { onRowSelectionChange: () => {} } });
    fireEvent.click(at(3)!.querySelector("input")!);
    await scrollTo(1500);
    act(() => void now.form.deleteRows(["r1500"]));
    expect(text(1500, 1)).toBe("Item 1501");
    await scrollAway();
    expect(isLoaded("r2500")).toBe(false);
    expect(text(9500, 1)).toBe("Item 9501");
    let outcome;
    act(() => {
      outcome = now.form.deleteRows(["r3"]);
    });
    expect(outcome).toMatchObject({ status: "applied" });
  });

  it("can still redo an edit in a row that was dropped", async () => {
    await start();
    await edit(3, 0, "Mine");
    act(() => void now.form.undo());
    await scrollAway();
    let outcome;
    act(() => {
      outcome = now.form.redo();
    });
    expect(outcome).toEqual({ status: "applied" });
    expect(now.form.changes).toMatchObject([{ rowId: "r3", next: "Mine" }]);
  });
});

describe("selected rows", () => {
  const box = (position: number) => at(position)!.querySelector("input")!;

  it("stay selected while they are not loaded", async () => {
    const onRowSelectionChange = vi.fn();
    await show(fakeServer(1000), { grid: { onRowSelectionChange } });
    fireEvent.click(box(3));
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    fireEvent.click(box(0));
    expect(onRowSelectionChange).toHaveBeenLastCalledWith(["r5", "r3"]);
  });

  it("selects the loaded rows from the header, and says that there are more", async () => {
    const onRowSelectionChange = vi.fn();
    await show(fakeServer(1000), { grid: { onRowSelectionChange } });
    const all = screen.getByLabelText<HTMLInputElement>("Select all rows");
    fireEvent.click(all);
    expect(onRowSelectionChange.mock.lastCall![0]).toHaveLength(100);
    expect(all.checked).toBe(false);
    expect(all.indeterminate).toBe(true);
    expect(alerts()).toEqual(["Only 100 loaded rows are selected"]);
    fireEvent.click(all);
    expect(onRowSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("does not select over rows that are not loaded with Shift", async () => {
    const onRowSelectionChange = vi.fn();
    await show(fakeServer(1000), { grid: { onRowSelectionChange } });
    fireEvent.click(box(3));
    await scrollTo(550);
    fireEvent.click(box(550), { shiftKey: true });
    expect(onRowSelectionChange).toHaveBeenLastCalledWith(["r3", "r550"]);
  });
});

describe("totals", () => {
  const columns = itemColumns.map((column) =>
    column.id === "qty" ? { ...column, summary: "sum" as const } : column,
  );
  const total = () => document.querySelector("tfoot td:nth-child(2)")?.textContent;

  it("cover the loaded rows and say so, until all are loaded", async () => {
    await show(fakeServer(1000), { columns });
    expect(total()).toBe("Sum of loaded rows 4950");
    cleanup();
    await show(fakeServer(50), { columns });
    expect(total()).toBe("Sum 1225");
  });

  it("come from the server when it sends them", async () => {
    const server = fakeServer(1000);
    await show(server, {
      columns,
      getRows: async (request) => ({
        ...(await server.getRows(request)),
        totals: { qty: 499_500 },
      }),
    });
    expect(total()).toBe("Sum 499500");
  });
});

describe("manual sorting and filtering without the hook", () => {
  const rows = fakeServer(3).rows;

  it("keeps the rows as they are and reports what the user asks for", () => {
    const onSortingChange = vi.fn();
    const onColumnFiltersChange = vi.fn();
    render(
      <GridCore<Item>
        data={rows}
        columns={itemColumns}
        manualSorting
        manualFiltering
        defaultSorting={[{ id: "qty", desc: true }]}
        onSortingChange={onSortingChange}
        onColumnFiltersChange={onColumnFiltersChange}
      />,
    );
    const names = () => [0, 1, 2].map((row) => cellAt(row, 0)?.textContent);
    expect(names()).toEqual(["Item 0", "Item 1", "Item 2"]);
    fireEvent.click(screen.getByRole("button", { name: /^Name(?!.*options)/ }), { shiftKey: true });
    expect(onSortingChange.mock.lastCall![0]).toMatchObject([{ id: "qty" }, { id: "name" }]);
    fireEvent.change(filterInput(), { target: { value: "zzz" } });
    expect(onColumnFiltersChange).toHaveBeenLastCalledWith([{ id: "name", value: "zzz" }]);
    expect(names()).toEqual(["Item 0", "Item 1", "Item 2"]);
  });

  it("offers the choices the column names, not those of the loaded rows", () => {
    const choice = { id: "kind", header: "Kind", filterable: true, filterKind: "choice" as const };
    render(
      <GridCore<Item>
        data={rows}
        columns={[{ ...choice, filterChoices: ["even", "odd", { value: "none", label: "None" }] }]}
        manualFiltering
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Kind column options/ }));
    const labels = () =>
      screen
        .getAllByRole("checkbox")
        .map((input) => input.closest("label")?.textContent)
        .filter((label) => label !== undefined);
    expect(labels()).toEqual(expect.arrayContaining(["even", "odd", "None", "(Empty)"]));
    // Without a list it is a text filter: a checklist of the loaded values would hide the rest.
    cleanup();
    render(<GridCore<Item> data={rows} columns={[choice]} manualFiltering />);
    fireEvent.click(screen.getByRole("button", { name: /^Kind column options/ }));
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.getByLabelText("Filter Kind")).toBeTruthy();
  });

  it("keeps the kind of filter while it leaves no rows", async () => {
    const { rerender } = render(
      <GridCore<Item> data={rows} columns={itemColumns} manualFiltering />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Qty column options/ }));
    const condition = () => screen.getByLabelText("Qty filter condition").textContent;
    const before = condition();
    rerender(<GridCore<Item> data={[]} columns={itemColumns} manualFiltering />);
    await waitFor(() => expect(condition()).toBe(before));
  });
});

describe("undoing a discard with server rows", () => {
  const createRow = () => ({ id: "new", name: "", qty: 0, kind: "" });

  it("brings edited, added and deleted rows back", async () => {
    const server = fakeServer(50);
    await show(server, { form: { createRow } });
    await edit(3, 0, "Mine");
    act(() => void now.form.deleteRows(["r5"]));
    act(() => void now.form.addRows());
    act(() => now.form.reset());
    await settle();
    expect(now.form.isDirty).toBe(false);
    let outcome;
    act(() => {
      outcome = now.form.undo();
    });
    expect(outcome).toEqual({ status: "applied" });
    expect(now.form.changes).toMatchObject([{ rowId: "r3", next: "Mine" }]);
    expect(now.form.addedRows).toHaveLength(1);
    expect(now.form.deletedRows).toMatchObject([{ id: "r5" }]);
  });

  it("writes nothing over a value the server changed meanwhile", async () => {
    const server = fakeServer(50);
    await show(server);
    await edit(3, 0, "Mine");
    act(() => now.form.reset());
    Object.assign(server.rows[3]!, { name: "Theirs" });
    act(() => now.data.refresh());
    await settle();
    let outcome;
    act(() => {
      outcome = now.form.undo();
    });
    expect(outcome).toEqual({ status: "conflict" });
    expect(text(3)).toBe("Theirs");
    expect(now.form.changes).toEqual([]);
  });

  it("changes nothing when the row is not loaded any more", async () => {
    const server = fakeServer(1000);
    await show(server);
    await edit(3, 0, "Mine");
    act(() => now.form.reset());
    fireEvent.change(filterInput(), { target: { value: "Item 5" } });
    await settle();
    act(() => void now.form.undo());
    expect(now.form.data).toHaveLength(now.data.rows.length);
  });
});

describe("unique over rows of a server", () => {
  it("compares the loaded rows, also those loaded after the edit", async () => {
    const server = fakeServer(1000);
    const columns = itemColumns.map((column) =>
      column.id === "name" ? { ...column, unique: true } : column,
    );
    await show(server, { columns });
    const cells = () => now.form.errors.map((error) => `${error.rowId}.${error.columnId}`);
    await edit(0, 0, "Item 3");
    expect(cells()).toEqual(["r0.name", "r3.name"]);
    await edit(1, 0, "Item 500");
    expect(cells()).toEqual(["r0.name", "r3.name"]);
    await scrollTo(500);
    // In the order of the rows.
    expect(cells()).toEqual(["r0.name", "r1.name", "r3.name", "r500.name"]);
  });
});
