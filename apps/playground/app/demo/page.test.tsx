// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { createElement } from "react";
import DemoPage from "./page.js";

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

describe("playground shadcn demo", () => {
  it("renders Grid inside shadcn components and toggles custom Gridly theme tokens", () => {
    const { container } = render(createElement(DemoPage));
    try {
      expect(container.querySelector('[data-slot="card"]')).not.toBeNull();
      expect(container.querySelector('[data-slot="badge"]')?.textContent).toBe(
        "shadcn/ui + Gridly",
      );
      expect(container.querySelector(".gridly-grid")).not.toBeNull();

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

  it("renders status cells with a shadcn Badge and opens the custom shadcn Select editor", () => {
    const { container } = render(createElement(DemoPage));
    try {
      const statusBadge = container.querySelector('.gridly-grid [data-slot="badge"]');
      expect(statusBadge?.textContent).toBe("active");

      const statusCell = statusBadge?.closest("td") as HTMLElement;
      fireEvent.doubleClick(statusCell);

      expect(statusCell.className).toContain("gridly-cell-editing");
      expect(statusCell.querySelector('[data-slot="select-trigger"]')).not.toBeNull();
    } finally {
      cleanup();
    }
  });
});
