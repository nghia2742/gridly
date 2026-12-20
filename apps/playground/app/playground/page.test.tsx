// @vitest-environment jsdom

import { describe, it, expect, beforeAll, afterEach } from "vitest";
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

describe("playground interactive lab", () => {
  afterEach(() => cleanup());

  it("renders the interactive grid with inspector and live editing", async () => {
    render(createElement(PlaygroundPage));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Playground");
    expect(screen.getByRole("heading", { name: "Inspector" })).not.toBeNull();
    expect(screen.getByText("Maya Chen")).not.toBeNull();

    fireEvent.doubleClick(screen.getByText("Maya Chen").closest("td") as HTMLElement);
    const input = screen.getByLabelText("Cell editor") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Maya Chen Updated" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(screen.getByText("Maya Chen Updated")).not.toBeNull());
    expect(screen.queryByText("Maya Chen")).toBeNull();
  });

  it("sorts, filters and updates controlled state shown in the inspector", async () => {
    render(createElement(PlaygroundPage));

    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(
      Array.from(document.querySelectorAll("tr.gridly-row td:first-child")).map(
        (cell) => cell.textContent,
      )[0],
    ).toBe("Theo Martin");

    const filter = screen.getByLabelText(/Filter Team/) as HTMLInputElement;
    fireEvent.change(filter, { target: { value: "Data" } });
    await waitFor(() => expect(screen.queryByText("Theo Martin")).toBeNull());
    expect(screen.getByText("Priya Shah")).not.toBeNull();
    expect(screen.getByText("Elena Voss")).not.toBeNull();
    expect(document.querySelector("dl")?.textContent).toContain("team: Data");
  });

  it("leaves the custom status editor on Escape and commits a chosen status", async () => {
    render(createElement(PlaygroundPage));
    const statusCell = () =>
      screen.getByText("Maya Chen").closest("tr")?.querySelector("td:last-child") as HTMLElement;

    fireEvent.doubleClick(statusCell());
    const option = await screen.findByRole("option", { name: "paused" });
    fireEvent.keyDown(option, { key: "Escape" });
    await waitFor(() => expect(document.querySelector(".gridly-cell-editing")).toBeNull());
    expect(statusCell().textContent).toBe("active");

    fireEvent.doubleClick(statusCell());
    const choice = await screen.findByRole("option", { name: "paused" });
    // Base UI ignores mouse clicks that did not start on the option.
    fireEvent.pointerDown(choice, { pointerType: "mouse" });
    fireEvent.click(choice, { detail: 1 });
    await waitFor(() => expect(statusCell().textContent).toBe("paused"));
    expect(document.querySelector(".gridly-cell-editing")).toBeNull();
  });

  it("exports CSV rows through the public helper", () => {
    render(createElement(PlaygroundPage));
    fireEvent.click(screen.getByRole("button", { name: "Export source rows as CSV" }));
    const exported = screen.getByText(/Exported CSV/).parentElement?.querySelector("pre");
    expect(exported?.textContent).toContain("Name,Role,Score");
    expect(exported?.textContent).toContain("Maya Chen,Design systems,92");
  });
});
