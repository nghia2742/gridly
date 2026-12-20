// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { createElement } from "react";
import Home from "./page.js";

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

describe("playground landing page", () => {
  it("renders the landing board with a live grid and working theme toggle", () => {
    const { container } = render(createElement(Home));
    try {
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Gridly");
      expect(screen.getByRole("link", { name: "Read the guide" }).getAttribute("href")).toBe(
        "/docs",
      );
      expect(
        screen.getByRole("link", { name: "Try the interactive playground" }).getAttribute("href"),
      ).toBe("/playground");
      expect(container.querySelector(".gridly-grid")).not.toBeNull();
      expect(screen.getByRole("gridcell", { name: "Maya Chen" })).not.toBeNull();

      const toggle = screen.getByRole("button", { name: "Use custom theme" });
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      expect(container.querySelector(".gridly-grid")?.className).toBe("gridly-grid demo-grid");

      fireEvent.click(toggle);

      expect(toggle.textContent).toBe("Use default theme");
      expect(toggle.getAttribute("aria-pressed")).toBe("true");
      expect(container.querySelector(".gridly-grid")?.className).toBe(
        "gridly-grid demo-grid demo-grid--custom",
      );

      fireEvent.click(toggle);

      expect(toggle.textContent).toBe("Use custom theme");
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      expect(container.querySelector(".gridly-grid")?.className).toBe("gridly-grid demo-grid");
    } finally {
      cleanup();
    }
  });
});
