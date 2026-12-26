// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createElement } from "react";
import { docsPages } from "@/components/docs/docs-pages";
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

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const headline = () => screen.getByRole("heading", { level: 1 });

describe("landing page", () => {
  it("says what Gridly is and links to the docs and the playground", () => {
    render(createElement(Home));
    expect(headline().textContent).toBe("A React grid you can edit");
    expect(screen.getByRole("link", { name: "Get started" }).getAttribute("href")).toBe("/docs");
    expect(screen.getByRole("link", { name: "Try 1,000,000 rows" }).getAttribute("href")).toBe(
      "/playground?rows=1000000",
    );
    for (const page of docsPages) {
      const links = screen.getAllByRole("link", { name: page.label });
      expect(links.some((link) => link.getAttribute("href") === page.href)).toBe(true);
    }
  });

  it("loads the demo video only when it is played, then hands over to the browser's controls", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(createElement(Home));
    const video = screen.getByLabelText<HTMLVideoElement>("Gridly demo");
    expect(video.preload).toBe("none");
    expect(video.controls).toBe(false);
    expect(video.querySelector("track")?.getAttribute("kind")).toBe("captions");

    fireEvent.click(screen.getByRole("button", { name: /Play the demo/ }));
    expect(play).toHaveBeenCalledOnce();
    expect(video.controls).toBe(true);
    expect(document.activeElement).toBe(video);
    expect(screen.queryByRole("button", { name: /Play the demo/ })).toBeNull();
    play.mockRestore();
  });

  it("lists what Gridly handles, each line linked to its guide", () => {
    render(createElement(Home));
    const checklist = screen.getByRole("complementary", { name: "What Gridly handles" });
    const links = within(checklist).getAllByRole("link");
    expect(links).toHaveLength(9);
    expect(within(checklist).getByRole("link", { name: "CSV import and export" })).toHaveProperty(
      "pathname",
      "/docs/csv",
    );
    for (const link of links) {
      expect(link.getAttribute("href")).toMatch(/^\/(docs\/[a-z-]+|playground)$/);
    }
  });

  it("changes the verb of the headline every few seconds, and holds it under the pointer", () => {
    vi.useFakeTimers();
    try {
      render(createElement(Home));
      act(() => void vi.advanceTimersByTime(2500));
      expect(headline().textContent).toBe("A React grid you can fill");
      // Screen readers keep one heading.
      expect(screen.getByRole("heading", { name: "A React grid you can edit" })).toBe(headline());

      fireEvent.pointerEnter(headline());
      act(() => void vi.advanceTimersByTime(10_000));
      expect(headline().textContent).toBe("A React grid you can fill");

      fireEvent.pointerLeave(headline());
      act(() => void vi.advanceTimersByTime(2500));
      expect(headline().textContent).toBe("A React grid you can undo");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the headline still when the reader prefers less motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.useFakeTimers();
    try {
      render(createElement(Home));
      act(() => void vi.advanceTimersByTime(10_000));
      expect(headline().textContent).toBe("A React grid you can edit");
    } finally {
      vi.useRealTimers();
    }
  });

  it("copies the sheet range and focuses the first price", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", {
      ...navigator,
      userAgent: navigator.userAgent,
      clipboard: { writeText },
    });
    render(createElement(Home));
    fireEvent.click(screen.getByRole("checkbox", { name: "Put a mistake in one price" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy these cells" }));
    });
    expect(writeText).toHaveBeenCalledWith("129\t20\n72\t36\nask Jon\t24\n35\t60\n152\t12");
    await waitFor(() => expect(document.activeElement?.textContent).toBe("$120"));
    expect(screen.getByRole("status").textContent).toContain("Copied.");
  });

  it("renders fewer rows than the headline says", () => {
    render(createElement(Home));
    const heading = screen.getByRole("heading", { name: "10,000 rows, under 30 rendered" });
    const body = heading.parentElement?.querySelector("tbody");
    const rendered = body?.querySelectorAll('tr[role="row"]').length ?? 0;
    expect(rendered).toBeGreaterThan(0);
    expect(rendered).toBeLessThan(30);
  });

  it("switches the theme of the directory", () => {
    render(createElement(Home));
    const toggle = screen.getByRole("button", { name: "Use default theme" });
    const grid = toggle.closest("section")?.querySelector(".gridly-grid");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(grid?.className).toBe("gridly-grid demo-grid demo-grid--custom");

    fireEvent.click(toggle);
    expect(toggle.textContent).toBe("Use custom theme");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(grid?.className).toBe("gridly-grid demo-grid");
  });
});
