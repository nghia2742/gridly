// @vitest-environment jsdom

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import ThemesPage from "./page.js";

beforeAll(() => {
  for (const [name, size] of [
    ["clientHeight", 336],
    ["clientWidth", 500],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, name, { get: () => size, configurable: true });
  }
});

const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
const wide = (matches: boolean) =>
  vi.stubGlobal("matchMedia", () => ({
    matches,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
const css = () => screen.getByRole("region", { name: "CSS" }).textContent;

beforeEach(() => {
  wide(true);
  vi.stubGlobal("navigator", Object.assign(navigator, { clipboard: { writeText } }));
  window.history.replaceState(null, "", "/themes");
});
afterEach(() => {
  cleanup();
  writeText.mockClear();
  vi.unstubAllGlobals();
});

describe("theme builder", () => {
  it("shows a real grid in each mode, and only the light one on a small screen", () => {
    render(createElement(ThemesPage));
    expect(screen.getAllByRole("grid").map((grid) => grid.getAttribute("aria-label"))).toEqual([
      "Preview, light",
      "Preview, dark",
    ]);
    cleanup();
    wide(false);
    render(createElement(ThemesPage));
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("Preview, light");
    const preview = screen.getByRole("region", { name: "Preview" });
    fireEvent.click(within(preview).getByRole("radio", { name: "Dark" }));
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("Preview, dark");
  });

  it("has a changed, an invalid and a selected cell to color", async () => {
    render(createElement(ThemesPage));
    await waitFor(() => expect(document.querySelector(".gridly-cell-selected")).not.toBeNull());
    for (const name of ["changed", "invalid", "selected", "active"]) {
      expect(document.querySelectorAll(`.gridly-cell-${name}`).length, name).toBeGreaterThan(1);
    }
  });

  it("copies the CSS of the chosen preset", async () => {
    render(createElement(ThemesPage));
    fireEvent.click(screen.getByRole("button", { name: "Harbor" }));
    expect(screen.getByRole("button", { name: "Harbor" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy CSS" }));
    await screen.findByRole("button", { name: "Copied" });
    const copied = writeText.mock.calls[0]?.[0];
    expect(copied).toContain("--gridly-color-active-ring: #0f5f7a;");
    expect(css()).toContain("--gridly-color-active-ring: #0f5f7a;");
  });

  it("tints the page background with the accent of each mode", () => {
    render(createElement(ThemesPage));
    const backdrop = document.querySelector<HTMLElement>(".theme-backdrop")!;
    fireEvent.click(screen.getByRole("button", { name: "Harbor" }));
    expect(backdrop.style.getPropertyValue("--accent-light")).toBe("#0f5f7a");
    expect(backdrop.style.getPropertyValue("--accent-dark")).not.toBe("#0f5f7a");
  });

  it("keeps the theme in the address, and reads it back", async () => {
    window.history.replaceState(null, "", "/themes?accent=7a3aa8&header=tint");
    render(createElement(ThemesPage));
    expect(css()).toContain("--gridly-color-active-ring: #7a3aa8;");
    expect((screen.getByRole("radio", { name: "Tint" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "Compact" }));
    await waitFor(() =>
      expect(window.location.search).toBe("?accent=7a3aa8&header=tint&density=compact"),
    );
    expect(css()).toContain("rowHeight={25}");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("names the pairs that fail after a color is set by hand, until it is undone", () => {
    render(createElement(ThemesPage));
    expect(screen.getByText("All 14 contrast checks pass")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Secondary text"), { target: { value: "#dddddd" } });
    expect(screen.getByText("1 of 14 contrast checks fail")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Failed contrast checks" }).textContent).toContain(
      "Secondary text, light: 1.3 to 1, needs 4.5",
    );
    fireEvent.click(screen.getByRole("button", { name: "Undo Secondary text" }));
    expect(screen.getByText("All 14 contrast checks pass")).toBeTruthy();
  });
});
