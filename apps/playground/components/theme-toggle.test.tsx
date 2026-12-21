// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_KEY, ThemeToggle, themeScript } from "./theme-toggle";

function stubSystem(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: dark && query.includes("dark"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    stubSystem(false);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("cycles light, dark and system, and writes the class on the root", () => {
    render(<ThemeToggle />);
    const button = () => screen.getByRole("button");
    expect(button().getAttribute("aria-label")).toContain("Theme: System");

    fireEvent.click(button());
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(localStorage.getItem(THEME_KEY)).toBe("light");

    fireEvent.click(button());
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");

    fireEvent.click(button());
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("follows the system when nothing is stored", () => {
    stubSystem(true);
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button")); // light
    fireEvent.click(screen.getByRole("button")); // dark
    fireEvent.click(screen.getByRole("button")); // system, which is dark here
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("restores a stored choice before paint with the inline script", () => {
    localStorage.setItem(THEME_KEY, "dark");
    new Function(themeScript)();
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    localStorage.setItem(THEME_KEY, "light");
    stubSystem(true);
    new Function(themeScript)();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });
});
