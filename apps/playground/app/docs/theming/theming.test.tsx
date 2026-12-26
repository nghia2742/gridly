// @vitest-environment jsdom

import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import ThemingDocsPage from "./page";

beforeAll(() => {
  // jsdom has no layout; give the virtualizer a size so rows render.
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 400 });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 800 });
});

afterEach(cleanup);

describe("theming docs: high contrast", () => {
  it("shows the CSS of the preset and a passing ratio for every pair", () => {
    const { container } = render(createElement(ThemingDocsPage));
    const section = container.querySelector("#high-contrast")!;
    expect(section.textContent).toContain("--gridly-color-text: #000000;");
    expect(section.textContent).toContain(".dark .my-grid {");
    expect(section.querySelectorAll("tbody tr")).toHaveLength(7);
    expect(section.querySelector('a[href="/themes"]')).not.toBeNull();
  });
});

describe("theming docs: light and dark mode", () => {
  it("explains the mode and lets a single grid be forced light or dark", () => {
    const { container } = render(createElement(ThemingDocsPage));
    expect(container.querySelector("#light-and-dark-mode")).not.toBeNull();

    const group = screen.getByRole("group", { name: "Color mode of the grid" });
    const wrapper = group.parentElement?.parentElement?.querySelector("[data-ui]");
    const grid = wrapper?.querySelector(".gridly-grid");
    expect(wrapper?.hasAttribute("data-gridly-theme")).toBe(false);
    expect(screen.getByRole("button", { name: "Follow page" }).getAttribute("aria-pressed")).toBe(
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(wrapper?.getAttribute("data-gridly-theme")).toBe("dark");
    expect(grid?.className).toContain("demo-grid--dark");

    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    expect(wrapper?.getAttribute("data-gridly-theme")).toBe("light");
    expect(grid?.className).toContain("demo-grid--light");

    fireEvent.click(screen.getByRole("button", { name: "Follow page" }));
    expect(wrapper?.hasAttribute("data-gridly-theme")).toBe(false);
  });
});
