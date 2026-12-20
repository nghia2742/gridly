// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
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

const inspector = () => document.querySelector("aside dl")?.textContent;
const firstRow = () =>
  Array.from(document.querySelectorAll("tr.gridly-row:has(td)")[0]?.querySelectorAll("td") ?? []);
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
    expect(inspector()).toContain("Rows in data10000");
  });

  it("keeps the browser from selecting text while cells are dragged", () => {
    render(createElement(PlaygroundPage));
    for (const cell of firstRow()) expect(cell.style.userSelect).toBe("none");
  });

  it("edits a cell, undoes the edit and keeps the email read-only", async () => {
    render(createElement(PlaygroundPage));
    fireEvent.doubleClick(cellAt(1));
    expect(screen.queryByLabelText("Cell editor")).toBeNull();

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
    expect(inspector()).toContain("name asc");

    fireEvent.change(screen.getByLabelText("Filter Team"), { target: { value: "Data" } });
    await waitFor(() => expect(inspector()).toContain("team: Data"));
    expect(cellAt(3).textContent).toBe("Data");
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("2501");
  });

  it("leaves the custom status editor on Escape and commits a chosen status", async () => {
    render(createElement(PlaygroundPage));
    fireEvent.doubleClick(cellAt(4));
    const option = await screen.findByRole("option", { name: "paused" });
    fireEvent.keyDown(option, { key: "Escape" });
    await waitFor(() => expect(document.querySelector(".gridly-cell-editing")).toBeNull());
    expect(cellAt(4).textContent).toBe("active");

    fireEvent.doubleClick(cellAt(4));
    const choice = await screen.findByRole("option", { name: "paused" });
    // Base UI ignores mouse clicks that did not start on the option.
    fireEvent.pointerDown(choice, { pointerType: "mouse" });
    fireEvent.click(choice, { detail: 1 });
    await waitFor(() => expect(cellAt(4).textContent).toBe("paused"));
    expect(document.querySelector(".gridly-cell-editing")).toBeNull();
  });

  it("toggles the custom theme", () => {
    render(createElement(PlaygroundPage));
    const toggle = screen.getByRole("button", { name: "Use custom theme" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(document.querySelector(".gridly-grid")?.className).toContain("demo-grid--custom");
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
    expect(lines[0]).toBe("Name,Email,Score,Team,Status");
    expect(lines[1]).toBe("Maya Chen,maya.chen1@example.com,40,Design systems,active");
  });

  it("replaces the rows with an imported CSV and can reset them", async () => {
    render(createElement(PlaygroundPage));
    importFile("Name,Email,Score,Team,Status\nAda Lane,ada@example.com,7,Data,paused\n");
    await screen.findByText("Imported 1 row.");
    expect(firstRow().map((cell) => cell.textContent)).toEqual([
      "Ada Lane",
      "ada@example.com",
      "7",
      "Data",
      "paused",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Reset data" }));
    expect(cellAt(0).textContent).toBe("Maya Chen");
    expect(screen.queryByText("Imported 1 row.")).toBeNull();
  });

  it("rejects a CSV with invalid values without changing the table", async () => {
    render(createElement(PlaygroundPage));
    importFile("Name,Email,Score,Team,Status\nAda Lane,ada@example.com,,Data,gone\n");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Row 2: Score must be a number from 0 to 100");
    expect(alert.textContent).toContain("Row 2: Choose active, pending or paused");
    expect(cellAt(0).textContent).toBe("Maya Chen");
  });
});
