// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import PlaygroundPage from "./page.js";
import { defaultSettings, readSettings, writeSettings } from "@/components/playground/settings";
import { playgroundCode } from "@/components/playground/playground-code";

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
  Array.from(document.querySelectorAll("tr.gridly-row:has(td)")[0]?.querySelectorAll("td") ?? []);
const cellAt = (index: number) => firstRow()[index] as HTMLElement;
const grid = () => screen.getByRole("grid");
const status = () =>
  screen
    .getAllByRole("status")
    .map((node) => node.textContent)
    .join(" | ");
const slow = { timeout: 3_000 };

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
    expect(document.querySelector(".gridly-grid")?.className).toContain("demo-grid--custom");

    fireEvent.click(screen.getByLabelText("Resize"));
    expect(window.location.search).toBe("?rows=100&sortable=0&resizable=0&theme=custom");
  });

  it("changes the number of rows", () => {
    open();
    fireEvent.change(screen.getByLabelText("Rows"), { target: { value: "1000" } });
    expect(grid().getAttribute("aria-rowcount")).toBe("1001");
  });

  it("turns editing and filtering off for every column", () => {
    open();
    fireEvent.click(screen.getByLabelText("Edit, paste and fill"));
    fireEvent.doubleClick(cellAt(0));
    expect(document.querySelector(".gridly-cell-editing")).toBeNull();

    fireEvent.click(screen.getByLabelText("Filter"));
    fireEvent.click(screen.getByRole("button", { name: "Team column options" }));
    expect(screen.queryByLabelText("Filter Team")).toBeNull();
  });

  it("turns hiding columns off and forces column virtualization on", () => {
    open("?hideable=0&columnVirtualization=on&columnOverscan=1");
    expect(grid().getAttribute("aria-colcount")).toBe("12");
    fireEvent.click(screen.getByRole("button", { name: "Email column options" }));
    expect(screen.queryByRole("button", { name: "Hide column" })).toBeNull();

    fireEvent.click(screen.getByLabelText("Code for this setup"));
    const code = screen.getByLabelText("Code for this setup", { selector: "pre" }).textContent;
    expect(code).toContain("hideable: false");
    expect(code).toContain("columnVirtualization={true}");
    expect(code).toContain("columnOverscan={1}");
  });

  it("hides the panels it is told to", () => {
    open();
    fireEvent.click(screen.getByLabelText("CSV import and export"));
    fireEvent.click(screen.getByLabelText("State inspector"));
    expect(screen.queryByRole("button", { name: "Export CSV" })).toBeNull();
    expect(screen.queryByRole("complementary", { name: "Grid state" })).toBeNull();
  });

  it("shows the code for the current setup", () => {
    open("?sortable=0&rowHeight=44&height=60vh");
    fireEvent.click(screen.getByLabelText("Code for this setup"));
    const code = screen.getByLabelText("Code for this setup", { selector: "pre" }).textContent;
    expect(code).toContain("sortable: false");
    expect(code).toContain("rowHeight={44}");
    expect(code).toContain(`height="60vh"`);
    expect(code).not.toContain("useGridForm");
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
    expect(screen.getByText("1 error")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(status()).toContain("Fix the errors first."));

    fireEvent.click(screen.getByRole("button", { name: /^Row 1, Score:/ }));
    expect(cellAt(6).className).toContain("gridly-cell-active");
    type(6, "55");
    expect(screen.getByText("No errors")).toBeTruthy();
    expect(status()).toContain("1 changed cell");

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(status()).toContain("Saved."), slow);
    expect(status()).toContain("No changes");
    expect(cellAt(6).textContent).toBe("55");
  });

  it("shows the server's errors on the cells it rejects", async () => {
    open("?rows=100");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    type(7, "600000");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(status()).toContain("The server rejected some cells."), slow);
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

  it("keeps the draft when saving fails", async () => {
    open("?rows=100&submitFails=1");
    await waitFor(() => expect(grid().getAttribute("aria-rowcount")).toBe("101"));
    type(0, "Maya Draft");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(status()).toContain("Saving failed. Try again."), slow);
    expect(cellAt(0).textContent).toBe("Maya Draft");
    expect(status()).toContain("1 changed cell");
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

  it("writes code with onSubmit and async validation", () => {
    const code = playgroundCode(defaultSettings);
    expect(code).toContain("onSubmit=");
    expect(code).toContain("validateAsync: checkEmails");
    expect(code).not.toContain("useGridForm");
  });

  it("writes read-only code when editing is off", () => {
    const code = playgroundCode({ ...defaultSettings, editable: false });
    expect(code).not.toContain("onSubmit");
  });
});
