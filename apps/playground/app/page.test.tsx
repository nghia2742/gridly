// @vitest-environment jsdom

import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { createElement } from "react";
import Home from "./page.js";

describe("playground theme customization demo", () => {
  it("toggles the custom theme class and pressed state on the Grid root", () => {
    const { container } = render(createElement(Home));
    try {
      const toggle = screen.getByRole("button", { name: "Use custom theme" });
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      const grid = container.querySelector(".gridly-grid");
      expect(grid?.className).toBe("gridly-grid playground-grid");

      fireEvent.click(toggle);

      expect(toggle.textContent).toBe("Use default theme");
      expect(toggle.getAttribute("aria-pressed")).toBe("true");
      expect(grid?.className).toBe("gridly-grid playground-grid playground-grid--custom");

      fireEvent.click(toggle);

      expect(toggle.textContent).toBe("Use custom theme");
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      expect(grid?.className).toBe("gridly-grid playground-grid");
    } finally {
      cleanup();
    }
  });
});
