// @vitest-environment jsdom
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Keys } from "./keys";

const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)";

const text = (keys: string, userAgent: string) => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  return render(createElement(Keys, null, keys)).container.textContent;
};

describe("Keys", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows Ctrl or Command, whichever the device has", () => {
    expect(text("Ctrl/Cmd + Shift + Z", WINDOWS)).toBe("Ctrl + Shift + Z");
    expect(text("Ctrl/Cmd + Z", MAC)).toBe("⌘Command + Z");
    expect(text("Ctrl/Cmd + Z", IPHONE)).toBe("⌘Command + Z");
  });

  it("shows Ctrl until the page hydrates", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(MAC);
    expect(renderToString(createElement(Keys, null, "Ctrl/Cmd + C"))).toContain("Ctrl");
  });

  it("draws four arrows and names them once for a screen reader", () => {
    const { container } = render(createElement(Keys, null, "Shift + Arrow keys"));
    expect(container.querySelectorAll('[data-slot="kbd"]')).toHaveLength(5);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4);
    expect(container.querySelector(".sr-only:not(:empty)")).not.toBeNull();
    expect(container.textContent).toContain("Arrow keys");
  });
});
