// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { FirstEdits } from "@/components/docs/first-edits";
import { InstallCommand } from "@/components/docs/install-command";
import DocsGettingStartedPage from "./page.js";

beforeEach(() => {
  for (const [name, size] of [
    ["clientHeight", 400],
    ["clientWidth", 800],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, name, { get: () => size, configurable: true });
  }
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const score = (row: number) =>
  document.querySelector<HTMLElement>(
    `[role="row"][aria-rowindex="${row + 1}"] [role="gridcell"]:nth-child(3)`,
  )!;

const task = (title: string) => screen.getByText(title).closest("li")!;
const isDone = (title: string) => within(task(title)).queryByText("Done:") !== null;

function paste(text: string) {
  const event = createEvent.paste(score(1), {
    clipboardData: { getData: () => text, types: ["text/plain"] },
  });
  fireEvent(score(1), event);
}

function changeFirstScore(value: string) {
  fireEvent.doubleClick(score(1));
  const input = document.querySelector<HTMLInputElement>("[data-gridly-editor] input")!;
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: "Enter" });
}

describe("first edits", () => {
  it("ticks an edit and an undo, each for its own action", async () => {
    render(createElement(FirstEdits));
    expect(screen.getByText("0 of 4 done.")).toBeTruthy();

    changeFirstScore("50");
    await waitFor(() => expect(score(1).textContent).toBe("50"));
    expect(isDone("Change a score")).toBe(true);
    expect(isDone("Take it back")).toBe(false);

    fireEvent.keyDown(score(1), { key: "z", ctrlKey: true });
    await waitFor(() => expect(score(1).textContent).toBe("92"));
    expect(isDone("Take it back")).toBe(true);
    expect(isDone("Drag to fill")).toBe(false);
    expect(screen.getByText("2 of 4 done.")).toBeTruthy();
  });

  it("ticks only the paste for pasted cells, and the Undo button takes it back", async () => {
    render(createElement(FirstEdits));
    paste("71\n84\n90");
    await waitFor(() => expect(score(3).textContent).toBe("90"));
    expect(isDone("Paste from a spreadsheet")).toBe(true);
    expect(isDone("Change a score")).toBe(false);

    // A press in the grid before the button must not make the undo count as an edit.
    fireEvent.pointerDown(score(2));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(score(3).textContent).toBe("88"));
    expect(isDone("Take it back")).toBe(true);
    expect(isDone("Change a score")).toBe(false);
  });

  it("does not tick a cut", async () => {
    vi.stubGlobal(
      "navigator",
      Object.assign(Object.create(navigator), { clipboard: { writeText: async () => {} } }),
    );
    render(createElement(FirstEdits));
    fireEvent.keyDown(score(1), { key: "x", ctrlKey: true });
    await waitFor(() => expect(score(1).textContent).not.toBe("92"));
    expect(screen.getByText("0 of 4 done.")).toBeTruthy();
  });

  it("starts over", async () => {
    render(createElement(FirstEdits));
    changeFirstScore("50");
    await waitFor(() => expect(isDone("Change a score")).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Start over" }));
    expect(score(1).textContent).toBe("92");
    expect(screen.getByText("0 of 4 done.")).toBeTruthy();
  });

  it("says so when the browser refuses to copy the sample", async () => {
    vi.stubGlobal(
      "navigator",
      Object.assign(Object.create(navigator), {
        clipboard: { writeText: () => Promise.reject(new Error("denied")) },
      }),
    );
    render(createElement(FirstEdits));
    fireEvent.click(screen.getByRole("button", { name: "Copy three scores" }));
    expect(await screen.findByText(/did not allow copying/)).toBeTruthy();
    paste("71");
    expect(await screen.findByText("1 of 4 done.")).toBeTruthy();
  });
});

describe("getting started page", () => {
  it("shows the install command of the chosen package manager", () => {
    render(createElement(InstallCommand));
    const command = () => screen.getByLabelText("Install command").textContent;
    expect(command()).toBe("npm install @niano/gridly @niano/gridly-themes");
    fireEvent.click(screen.getByRole("button", { name: "pnpm" }));
    expect(command()).toBe("pnpm add @niano/gridly @niano/gridly-themes");
    expect(screen.getByRole("button", { name: "npm" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("lights up the lines of the chosen note", () => {
    render(createElement(DocsGettingStartedPage));
    const lit = () =>
      Array.from(document.querySelectorAll("[data-lit]"), (line) => line.textContent?.trim());
    expect(lit()).toEqual(['"use client";']);
    fireEvent.click(screen.getByRole("button", { name: /Give each row a stable ID/ }));
    expect(lit()).toEqual(["getRowId={(row) => row.id}"]);
    fireEvent.click(screen.getByRole("button", { name: /Describe the columns/ }));
    expect(lit()[0]).toContain("const columns");
    expect(lit().at(-1)).toBe("];");
  });
});
