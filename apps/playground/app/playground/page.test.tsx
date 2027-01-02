// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import PlaygroundPage from "./page.js";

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

const header = "Name,Email,Role,Team,Location,Status,Score,Salary,Start date,Remote,Phone,Notes";
const inspector = () => document.querySelector('dl[aria-label="Grid state"]')?.textContent;
const firstRow = () =>
  Array.from(
    document
      .querySelectorAll("tr.gridly-row:has(td)")[0]
      ?.querySelectorAll<HTMLElement>("td.gridly-cell") ?? [],
  );
const cellAt = (index: number) => firstRow()[index] as HTMLElement;

function importFile(text: string) {
  fireEvent.change(screen.getByLabelText("Import CSV file"), {
    target: { files: { length: 1, item: () => new File([text], "rows.csv") } },
  });
}

describe("playground", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows one virtualized grid with 10,000 rows", () => {
    render(createElement(PlaygroundPage));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Playground");
    expect(screen.getAllByRole("grid")).toHaveLength(1);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("10001");
    expect(document.querySelectorAll("tr.gridly-row").length).toBeLessThan(50);
    expect(inspector()).toContain("Rows10,000");
  });

  it("keeps the browser from selecting text while cells are dragged", () => {
    render(createElement(PlaygroundPage));
    for (const cell of firstRow()) expect(cell.style.userSelect).toBe("none");
  });

  it("opens an editor in every column", async () => {
    render(createElement(PlaygroundPage));
    expect(firstRow()).toHaveLength(12);
    for (let index = 0; index < 12; index++) {
      fireEvent.doubleClick(cellAt(index));
      const control = cellAt(index).querySelector("input, select, textarea, button") as HTMLElement;
      expect(control, `column ${index}`).not.toBeNull();
      fireEvent.keyDown(document.activeElement ?? control, { key: "Escape" });
      await waitFor(() => expect(document.querySelector(".gridly-cell-editing")).toBeNull());
    }
    // Twelve editors on 10,000 rows take about two seconds alone, more while other test files run.
  }, 20_000);

  it("commits the built-in date editor and the checkbox", async () => {
    render(createElement(PlaygroundPage));
    fireEvent.doubleClick(cellAt(8));
    const date = screen.getByLabelText("Cell editor") as HTMLInputElement;
    expect(date.type).toBe("date");
    fireEvent.change(date, { target: { value: "2024-05-06" } });
    fireEvent.keyDown(date, { key: "Enter" });
    await waitFor(() => expect(cellAt(8).textContent).toBe("May 6, 2024"));

    const checked = () =>
      cellAt(9).querySelector(".gridly-checkbox")?.getAttribute("aria-label") ?? null;
    expect(checked()).toBe("Checked");
    fireEvent.mouseDown(cellAt(9));
    fireEvent.keyDown(cellAt(9), { key: " " });
    expect(checked()).toBe("Unchecked");
  });

  it("offers undo and redo buttons", () => {
    render(createElement(PlaygroundPage));
    const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
    expect(button("Undo").getAttribute("aria-disabled")).toBe("true");
    fireEvent.mouseDown(cellAt(9));
    fireEvent.keyDown(cellAt(9), { key: " " });
    fireEvent.click(button("Undo"));
    expect(cellAt(9).querySelector('[aria-label="Checked"]')).not.toBeNull();
    fireEvent.click(button("Redo"));
    expect(cellAt(9).querySelector('[aria-label="Unchecked"]')).not.toBeNull();
  });

  it("edits a team with the built-in select", () => {
    render(createElement(PlaygroundPage));
    fireEvent.doubleClick(cellAt(3));
    const select = cellAt(3).querySelector("select") as HTMLSelectElement;
    expect(Array.from(select.options, (option) => option.text)).toContain("Platform");
  });

  it("edits a cell and undoes the edit", async () => {
    render(createElement(PlaygroundPage));
    fireEvent.doubleClick(cellAt(0));
    const input = screen.getByLabelText("Cell editor");
    fireEvent.change(input, { target: { value: "Maya Updated" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(cellAt(0).textContent).toBe("Maya Updated"));

    fireEvent.keyDown(cellAt(0), { key: "z", ctrlKey: true });
    expect(cellAt(0).textContent).toBe("Maya Chen");
  });

  it("sorts, filters and shows the controlled state in the inspector", async () => {
    render(createElement(PlaygroundPage));
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(cellAt(0).textContent).toBe("Aiko Bell");
    expect(inspector()).toContain("Sortedname asc");

    fireEvent.click(screen.getByRole("button", { name: "Team column options" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Data" }));
    await waitFor(() => expect(inspector()).toContain("team: Data"));
    expect(cellAt(3).textContent).toBe("Data");
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("2501");
  });

  it("moves a column from its menu and resets the order", () => {
    render(createElement(PlaygroundPage));
    expect(cellAt(1).textContent).toBe("maya.chen1@example.com↗");
    fireEvent.click(screen.getByRole("button", { name: "Email column options" }));
    fireEvent.click(screen.getByRole("button", { name: "Move right" }));
    expect(cellAt(1).textContent).toBe("Designer");
    expect(cellAt(2).textContent).toBe("maya.chen1@example.com↗");
    fireEvent.click(screen.getByRole("button", { name: "Reset table" }));
    expect(cellAt(1).textContent).toBe("maya.chen1@example.com↗");
  });

  it("leaves the custom status editor on Escape and commits a chosen status", async () => {
    render(createElement(PlaygroundPage));
    fireEvent.doubleClick(cellAt(5));
    const option = await screen.findByRole("option", { name: "paused" });
    fireEvent.keyDown(option, { key: "Escape" });
    await waitFor(() => expect(document.querySelector(".gridly-cell-editing")).toBeNull());
    expect(cellAt(5).textContent).toBe("active");

    fireEvent.doubleClick(cellAt(5));
    const choice = await screen.findByRole("option", { name: "paused" });
    // Base UI ignores mouse clicks that did not start on the option.
    fireEvent.pointerDown(choice, { pointerType: "mouse" });
    fireEvent.click(choice, { detail: 1 });
    await waitFor(() => expect(cellAt(5).textContent).toBe("paused"));
    expect(document.querySelector(".gridly-cell-editing")).toBeNull();
  });

  it("switches to the custom theme", () => {
    render(createElement(PlaygroundPage));
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Theme" })).getByLabelText("Custom"),
    );
    expect(document.querySelector(".gridly-frame")?.className).toContain("demo-grid--custom");
  });

  it("exports every row as a CSV file", async () => {
    const createObjectURL = vi.fn((blob: Blob) => `blob:${blob.size}`);
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(createElement(PlaygroundPage));
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));

    const blob = createObjectURL.mock.calls[0]?.[0] as Blob;
    const lines = await new Promise<string[]>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result).trim().split(/\r?\n/));
      reader.readAsText(blob);
    });
    expect(lines).toHaveLength(10001);
    expect(lines[0]).toBe(
      "Name,Email,Role,Team,Location,Status,Score,Salary,Start date,Remote,Phone,Notes",
    );
    expect(lines[1]).toBe(
      "Maya Chen,maya.chen1@example.com,Designer,Design systems,Hanoi,active,40,42000,2016-01-01,true,555-0100,",
    );
  });

  it("brings the edits back with Undo after Reset table", async () => {
    render(createElement(PlaygroundPage));
    fireEvent.mouseDown(cellAt(9));
    fireEvent.keyDown(cellAt(9), { key: " " });
    fireEvent.click(screen.getByRole("button", { name: "Reset table" }));
    expect(cellAt(9).querySelector('[aria-label="Checked"]')).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(cellAt(9).querySelector('[aria-label="Unchecked"]')).not.toBeNull();
  });

  it("replaces the rows with an imported CSV and can reset them", async () => {
    render(createElement(PlaygroundPage));
    importFile(
      `${header}\nAda Lane,ada@example.com,Writer,Data,Osaka,paused,7,50000,2020-02-29,No,,\n`,
    );
    await screen.findByText("Imported 1 row.");
    expect(firstRow().map((cell) => cell.textContent)).toEqual([
      "Ada Lane",
      // The address, and the button that opens it.
      "ada@example.com↗",
      "Writer",
      "Data",
      "Osaka",
      "paused",
      "7",
      "$50,000",
      "Feb 29, 2020",
      "",
      "",
      "",
    ]);
    // "No" is read as an unticked box.
    expect(cellAt(9).querySelector('[aria-label="Unchecked"]')).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Reset table" }));
    expect(cellAt(0).textContent).toBe("Maya Chen");
    expect(screen.queryByText("Imported 1 row.")).toBeNull();
  });

  it("rejects a CSV with invalid values without changing the table", async () => {
    render(createElement(PlaygroundPage));
    importFile(`${header}\nAda Lane,ada@example.com,Writer,Data,Osaka,gone,,1,2023-02-29,No,,\n`);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Row 2: Score must be a number from 0 to 100");
    expect(alert.textContent).toContain("Row 2: Choose active, pending, paused");
    expect(alert.textContent).toContain("Row 2: Enter a date as YYYY-MM-DD");
    expect(cellAt(0).textContent).toBe("Maya Chen");
  });

  it("shows an erased number as an empty cell, not as undefined", () => {
    render(createElement(PlaygroundPage));
    fireEvent.doubleClick(cellAt(6));
    const input = cellAt(6).querySelector("input")!;
    fireEvent.change(input, { target: { value: "" } });
    // Clicking elsewhere saves what the editor holds.
    fireEvent.blur(input);
    expect(cellAt(6).querySelector("input")).toBeNull();
    // The cell also holds the message of the rule it now fails.
    expect(cellAt(6).textContent).not.toContain("undefined");
  });
});
