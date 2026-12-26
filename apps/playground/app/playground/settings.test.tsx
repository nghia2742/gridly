// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { exportCsv } from "@niano/gridly";
import { createPeople, parsePeople, peopleColumns } from "@/components/demos/people";
import PlaygroundPage from "./page.js";
import { defaultSettings, readSettings, writeSettings } from "@/components/playground/settings";

// The StackBlitz note compares the settings with the published version. Pin an older one,
// so that the note has something to say whatever this release is.
vi.mock("../../../../packages/react/package.json", () => ({ version: "0.2.0" }));

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    get() {
      return 400;
    },
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    get() {
      return 800;
    },
    configurable: true,
  });
});

const firstRow = () =>
  Array.from(
    document.querySelectorAll("tr.gridly-row:has(td)")[0]?.querySelectorAll("td.gridly-cell") ?? [],
  );
const cellAt = (index: number) => firstRow()[index] as HTMLElement;
const grid = () => screen.getByRole("grid");
const status = () =>
  screen
    .getAllByRole("status")
    .map((node) => node.textContent)
    .join(" | ");
const slow = { timeout: 3_000 };
/** Picks a value in the settings, also in a tab that is not open. */
const choose = (label: string, value: string) =>
  fireEvent.click(
    within(screen.getByRole("radiogroup", { name: label, hidden: true })).getByLabelText(value),
  );
/** The code buttons are under the settings and, for a closed panel, above the table. */
const codeButtons = (name: "Show code" | "Show table") => screen.getAllByRole("button", { name });
const press = (name: "Show code" | "Show table") => fireEvent.click(codeButtons(name)[0]!);
const errorList = () => screen.getByRole("region", { name: "Errors" });

function open(query = "") {
  window.history.replaceState(null, "", `/playground${query}`);
  render(createElement(PlaygroundPage));
}

/** Types into a cell's editor and leaves it, which saves in form mode. */
function type(index: number, value: string) {
  fireEvent.doubleClick(cellAt(index));
  const input = within(cellAt(index)).getByRole("textbox");
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

describe("playground settings", () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/playground");
  });

  it("reads settings from the address and writes changes back", async () => {
    open("?rows=100&sortable=0&theme=custom");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    expect(screen.queryByRole("button", { name: "Name" })).toBeNull();
    expect(document.querySelector(".gridly-frame")?.className).toContain("demo-grid--custom");

    fireEvent.click(screen.getByLabelText("Resize"));
    expect(window.location.search).toBe("?rows=100&sortable=0&resizable=0&theme=custom");
  });

  it("shows one group of settings at a time, and moves between them with the arrow keys", () => {
    open();
    const settings = within(screen.getByRole("group", { name: "Playground settings" }));
    expect(settings.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Table",
      "Features",
      "Server",
    ]);
    expect(settings.queryByRole("switch")).toBeNull();
    fireEvent.keyDown(settings.getByRole("tab", { name: "Table" }), { key: "ArrowRight" });
    expect(document.activeElement).toBe(settings.getByRole("tab", { name: "Features" }));
    // Seven of the whole grid, and a box for each of the seven column features.
    expect(settings.getAllByRole("switch")).toHaveLength(7);
    expect(settings.getAllByRole("checkbox")).toHaveLength(7);
    expect(settings.queryByRole("radiogroup")).toBeNull();
  });

  it("names every control, and tells the two Columns choices apart", () => {
    open();
    const settings = within(screen.getByRole("group", { name: "Playground settings" }));
    const names = (role: "radiogroup" | "switch" | "checkbox", expected: string[]) => {
      const all = settings.getAllByRole(role, { hidden: true });
      expect(all).toHaveLength(expected.length);
      for (const name of expected) {
        expect(settings.getByRole(role, { name, hidden: true })).toBeTruthy();
      }
    };
    names("radiogroup", [
      "Rows",
      "Columns",
      "Row height",
      "Table height",
      "Theme",
      "Columns, virtual scrolling",
      "Extra rows",
      "Extra columns",
      "Check takes",
      "Checks fail",
    ]);
    names("switch", [
      "Add rows",
      "Find",
      "Select rows",
      "Totals",
      "Pages",
      "CSV",
      "State",
      "Check emails",
      "Limit salaries",
      "Server is down",
    ]);
    names("checkbox", ["Edit and paste", "Sort", "Filter", "Pin", "Resize", "Move", "Hide"]);
    const height = settings.getByRole("radiogroup", { name: "Row height" });
    expect(within(height).getByRole("radio", { name: "28 px" })).toBeTruthy();
  });

  it("says whether the settings are open, and keeps the focus on the way there and back", () => {
    open();
    // jsdom applies no CSS, so both buttons are here; in a browser one of them shows.
    const show = screen.getByRole("button", { name: "Settings" });
    const hide = screen.getByRole("button", { name: "Hide settings" });
    const panel = document.getElementById(show.getAttribute("aria-controls")!)!;
    expect(panel.contains(screen.getByRole("group", { name: "Playground settings" }))).toBe(true);
    expect(hide.getAttribute("aria-controls")).toBe(panel.id);
    // Untouched, the button only shows where the settings are closed.
    expect(show.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(show);
    expect(show.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(hide);

    fireEvent.click(hide);
    expect(show.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(show);

    fireEvent.click(show);
    fireEvent.click(show);
    expect(show.getAttribute("aria-expanded")).toBe("false");
  });

  it("brings the table back from either Show table button", () => {
    open();
    for (const index of [0, 1]) {
      fireEvent.click(codeButtons("Show code")[index]!);
      expect(screen.queryByRole("grid")).toBeNull();
      fireEvent.click(codeButtons("Show table")[index]!);
      expect(screen.getByRole("grid")).toBeTruthy();
    }
  });

  it("shows what the published version cannot do, under both StackBlitz buttons", async () => {
    open("?rows=100");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    expect(screen.queryByText(/needs? Gridly/)).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Totals", hidden: true }));
    const notes = screen.getAllByText("Totals need Gridly 0.3.0.");
    expect(notes).toHaveLength(2);
    const buttons = screen.getAllByRole("button", { name: /^Open in StackBlitz/ });
    expect(buttons.map((button) => button.getAttribute("aria-describedby"))).toEqual(
      notes.map((note) => note.id),
    );
  });

  it("changes the number of rows", () => {
    open();
    choose("Rows", "1,000");
    expect(grid().getAttribute("aria-rowcount")).toBe("1001");
  });

  it("turns editing and filtering off for every column", () => {
    open();
    fireEvent.click(screen.getByLabelText("Edit and paste"));
    fireEvent.doubleClick(cellAt(0));
    expect(document.querySelector(".gridly-cell-editing")).toBeNull();

    fireEvent.click(screen.getByLabelText("Filter"));
    fireEvent.click(screen.getByRole("button", { name: "Team column options" }));
    expect(screen.queryByLabelText("Filter Team")).toBeNull();
  });

  it("turns hiding columns off and forces column virtualization on", () => {
    open("?hideable=0&columnVirtualization=on&columnOverscan=1");
    // The 12 people columns and the one of the row checkboxes.
    expect(grid().getAttribute("aria-colcount")).toBe("13");
    fireEvent.click(screen.getByRole("button", { name: "Email column options" }));
    expect(screen.queryByRole("button", { name: "Hide column" })).toBeNull();

    press("Show code");
    const code = screen.getByLabelText("App.tsx").textContent;
    expect(code).toContain("columnVirtualization={true}");
    expect(code).toContain("columnOverscan={1}");
    fireEvent.click(screen.getByRole("button", { name: "columns.tsx" }));
    expect(screen.queryByLabelText("App.tsx")).toBeNull();
    expect(screen.getByLabelText("columns.tsx").textContent).toContain("hideable: false");
  });

  it("shows the code in place of the table, and brings the table back as it was", () => {
    open();
    type(0, "Maya Draft");
    press("Show code");
    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(window.location.search).toBe("?code=1");

    // The settings stay in reach, and the code follows them.
    choose("Row height", "44 px");
    expect(screen.getByLabelText("App.tsx").textContent).toContain("rowHeight={44}");

    press("Show table");
    expect(screen.queryByLabelText("App.tsx")).toBeNull();
    expect(cellAt(0).textContent).toBe("Maya Draft");
    expect(status()).toContain("1 changed cell");
  });

  it("drops the stylesheet from the code with the custom theme", () => {
    open("?code=1&theme=custom");
    fireEvent.click(screen.getByRole("button", { name: "styles.css" }));
    expect(screen.getByLabelText("styles.css").textContent).toContain(".my-grid-theme");
    choose("Theme", "Default");
    expect(screen.queryByRole("button", { name: "styles.css" })).toBeNull();
    expect(screen.getByLabelText("App.tsx")).toBeTruthy();
  });

  it("lets extra columns be set once only the visible columns are drawn", () => {
    open("?columns=12");
    const extra = () =>
      within(
        screen.getByRole("radiogroup", { name: "Extra columns", hidden: true }),
      ).getByLabelText("10") as HTMLInputElement;
    expect(extra().disabled).toBe(true);
    choose("Columns", "30");
    expect(extra().disabled).toBe(false);
  });

  it("hides the panels it is told to", () => {
    open();
    fireEvent.click(screen.getByRole("switch", { name: "CSV", hidden: true }));
    fireEvent.click(screen.getByRole("switch", { name: "State", hidden: true }));
    expect(screen.queryByRole("button", { name: "Export CSV" })).toBeNull();
    expect(screen.queryByRole("complementary", { name: "Grid state" })).toBeNull();
  });

  it("shows the code for the current setup", () => {
    open("?sortable=0&rowHeight=44&height=60vh");
    press("Show code");
    const code = screen.getByLabelText("App.tsx").textContent;
    expect(code).toContain("rowHeight={44}");
    expect(code).toContain(`height="60vh"`);
    fireEvent.click(screen.getByRole("button", { name: "columns.tsx" }));
    expect(screen.getByLabelText("columns.tsx").textContent).toContain("sortable: false");
  });
});

describe("playground as a form", () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/playground");
  });

  it("keeps an invalid value, lists it, and saves once it is fixed", async () => {
    open("?rows=100");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    type(6, "abc");
    expect(cellAt(6).className).toContain("gridly-cell-invalid");
    expect(within(errorList()).getByText("1 error")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(status()).toContain("Fix the errors first"));

    fireEvent.click(screen.getByRole("button", { name: /^Row 1, Score:/ }));
    expect(cellAt(6).className).toContain("gridly-cell-active");
    type(6, "55");
    expect(within(errorList()).getByText("No errors")).toBeTruthy();
    expect(status()).toContain("1 changed cell");

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(status()).toContain("Saved"), slow);
    expect(status()).toContain("No changes");
    expect(cellAt(6).textContent).toBe("55");
  });

  it("shows the server's errors on the cells it rejects", async () => {
    open("?rows=100");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    type(7, "600000");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(status()).toContain("Some cells were rejected"), slow);
    expect(screen.getByRole("button", { name: /Over the approved budget/ })).toBeTruthy();
    expect(cellAt(7).className).toContain("gridly-cell-invalid");
  });

  it("checks emails on the pretend server", async () => {
    open("?rows=100&latency=200");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    type(1, "maya@taken.com");
    expect(cellAt(1).className).toContain("gridly-cell-pending");
    await waitFor(() => expect(cellAt(1).className).toContain("gridly-cell-invalid"), slow);
    expect(screen.getByRole("button", { name: /This email is already in use/ })).toBeTruthy();
  });

  it("adds and deletes rows, and counts them", async () => {
    open("?rows=100");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    fireEvent.click(screen.getByRole("button", { name: "Add row" }));
    expect(grid().getAttribute("aria-rowcount")).toBe("102");
    expect(status()).toContain("1 added row");
    // The new row still needs a name and an email, but nobody had the chance to type them.
    expect(within(errorList()).getByText("No errors")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(status()).toContain("No changes");

    fireEvent.click(screen.getByRole("checkbox", { name: "Select row 1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(grid().getAttribute("aria-rowcount")).toBe("99");
    expect(status()).toContain("2 deleted rows");
  });

  it("switches totals and find on and off", async () => {
    open("?rows=100&totals=1&find=0");
    await waitFor(() => expect(document.querySelector(".gridly-summary")).not.toBeNull());
    fireEvent.mouseDown(cellAt(0));
    fireEvent.keyDown(cellAt(0), { key: "f", ctrlKey: true });
    expect(screen.queryByRole("search")).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Find", hidden: true }));
    fireEvent.keyDown(cellAt(0), { key: "f", ctrlKey: true });
    expect(screen.getByRole("search", { name: "Find in grid" })).toBeTruthy();
  });

  it("splits the rows into pages", async () => {
    open("?rows=100&pages=1");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    const pager = screen.getByRole("navigation", { name: "Pages" });
    expect(pager.textContent).toContain("1–50 of 100");
    fireEvent.click(within(pager).getByRole("button", { name: "Next page" }));
    expect(pager.textContent).toContain("51–100 of 100");
  });

  it("keeps the draft when saving fails", async () => {
    open("?rows=100&submitFails=1");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    type(0, "Maya Draft");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(status()).toContain("Saving failed"), slow);
    expect(cellAt(0).textContent).toBe("Maya Draft");
    expect(status()).toContain("1 changed cell");
  });
});

describe("the hint under the table", () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/playground");
  });

  // jsdom applies no CSS, so the text for a mouse and the one for touch are both here.
  const hint = () => screen.queryByText("Right-click a cell")?.closest("p")?.textContent ?? null;
  const toggle = (name: string) =>
    fireEvent.click(screen.getByRole("switch", { name, hidden: true }));

  it("says what the menu and a ticked row can do, following the settings", () => {
    open();
    expect(screen.getByRole("checkbox", { name: "Select row 1" })).toBeTruthy();
    expect(hint()).toContain("Right-click a cell to insert, duplicate or delete rows");
    expect(hint()).toContain(", or press Shift + F10");
    expect(hint()).toContain("Tick a row to duplicate or delete it.");
    toggle("Add rows");
    expect(hint()).toContain("Right-click a cell to copy, filter or delete rows");
    expect(hint()).toContain("Tick a row to delete it.");
    toggle("Select rows");
    expect(hint()).not.toContain("Tick a row");
    expect(screen.queryByRole("checkbox", { name: "Select row 1" })).toBeNull();
    expect(window.location.search).toBe("?rowActions=0&selectRows=0");
  });

  it("is not there for a read-only table, and hides with the table", () => {
    open();
    press("Show code");
    expect(screen.getByText("Right-click a cell").closest("[hidden]")).not.toBeNull();
    press("Show table");
    fireEvent.click(screen.getByLabelText("Edit and paste"));
    expect(hint()).toBeNull();
    expect(screen.queryByText("Tick a row")).toBeNull();
  });
});

describe("playground settings in the address", () => {
  it("ignores unknown and invalid values", () => {
    expect(readSettings("?rows=7&bogus=yes&theme=dark&latency=200&bogus=1")).toEqual({
      ...defaultSettings,
      latency: 200,
    });
  });

  it("writes only what differs from the defaults", () => {
    expect(writeSettings(defaultSettings)).toBe("");
    expect(readSettings(writeSettings({ ...defaultSettings, rows: 100 }))).toEqual({
      ...defaultSettings,
      rows: 100,
    });
  });
});

describe("playground columns", () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/playground");
  });

  // With column virtualization off, the first row has a cell for every column.
  const columnCount = () => String(firstRow().length);
  const openWide = async (query: string, count: string) => {
    open(query);
    await waitFor(() => expect(columnCount()).toBe(count));
  };

  it("adds number columns without touching the rows, the edits or the address path", () => {
    open("?sortable=0&columnVirtualization=off");
    type(0, "Maya Draft");
    choose("Columns", "30");
    expect(columnCount()).toBe("30");
    expect(grid().getAttribute("aria-rowcount")).toBe("10001");
    expect(window.location.pathname + window.location.search).toBe(
      "/playground?columns=30&sortable=0&columnVirtualization=off",
    );
    expect(cellAt(0).textContent).toBe("Maya Draft");
    expect(status()).toContain("1 changed cell");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(cellAt(0).textContent).toBe("Maya Chen");
  });

  it("reads the column count from the address and gives every column its value", async () => {
    await openWide("?columns=300&columnVirtualization=off&rows=100", "300");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    choose("Columns", "30");
    choose("Columns", "300");
    await waitFor(() => expect(firstRow()).toHaveLength(300));
    expect(cellAt(12).textContent).toBe("13");
    expect(cellAt(299).textContent).toBe("300");
  });

  it("forgets the state of columns that go away", async () => {
    await openWide("?columns=30&columnVirtualization=off&rows=100", "30");
    fireEvent.click(screen.getByRole("button", { name: "Column 13 column options" }));
    fireEvent.click(screen.getByRole("button", { name: "Pin right" }));
    expect(document.querySelector("aside dl")?.textContent).toContain("c13 right");
    choose("Columns", "12");
    expect(document.querySelector("aside dl")?.textContent).not.toContain("c13");
    expect(firstRow()).toHaveLength(12);
  });

  it("exports and imports the added columns", async () => {
    const createObjectURL = vi.fn((blob: Blob) => `blob:${blob.size}`);
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await openWide("?columns=30&columnVirtualization=off&rows=100", "30");
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    const text = await new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result));
      reader.readAsText(createObjectURL.mock.calls[0]![0]);
    });
    expect(text.split(/\r?\n/)[0]).toMatch(/Notes,Column 13,.*,Column 30$/);
    const wide = parsePeople(text);
    expect(wide.errors).toEqual([]);
    expect((wide.rows[1] as unknown as Record<string, unknown>).c30).toBe(1030);

    // A file with more columns than are shown brings them along.
    choose("Columns", "12");
    fireEvent.change(screen.getByLabelText("Import CSV file"), {
      target: { files: { length: 1, item: () => new File([text], "rows.csv") } },
    });
    await screen.findByText("Imported 100 rows.");
    expect(columnCount()).toBe("30");
    expect(window.location.search).toContain("columns=30");

    // A file of the 12 people columns gets made-up values for the others.
    const plain = exportCsv(createPeople(1), peopleColumns);
    fireEvent.change(screen.getByLabelText("Import CSV file"), {
      target: { files: { length: 1, item: () => new File([plain], "people.csv") } },
    });
    await screen.findByText("Imported 1 row.");
    expect(firstRow()).toHaveLength(30);
    expect(cellAt(29).textContent).toBe("30");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
});
