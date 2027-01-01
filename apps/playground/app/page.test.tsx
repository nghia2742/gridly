// @vitest-environment jsdom

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
  // jsdom has no canvas: the hero's background stays plain, as without WebGL.
  HTMLCanvasElement.prototype.getContext = () => null;
});

class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/** Answers for GitHub and npm; `null` is a service that cannot be reached. */
function answer(stars: number | null, downloads: number | null) {
  vi.stubGlobal("fetch", (url: string) => {
    const count = url.includes("github") ? stars : downloads;
    if (count === null) return Promise.reject(new Error("offline"));
    return Promise.resolve(
      Response.json(
        url.includes("github")
          ? { stargazers_count: count }
          : { downloads: [{ downloads: count }] },
      ),
    );
  });
}

const home = async () => render(await Home());

describe("landing page", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", Observer);
    vi.stubGlobal("IntersectionObserver", Observer);
    answer(12, 3456);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("says what Gridly is and links to the docs and the playground", async () => {
    await home();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Less code. More done.");
    expect(screen.getByRole("link", { name: "Get started" }).getAttribute("href")).toBe("/docs");
    const hero = within(screen.getByRole("region", { name: "Gridly overview" }));
    expect(hero.getByRole("link", { name: "Open the playground" }).getAttribute("href")).toBe(
      "/playground",
    );
    expect(screen.getByRole("link", { name: "Try 1,000,000 rows" }).getAttribute("href")).toBe(
      "/playground?rows=1000000",
    );
    for (const page of docsPages) {
      const links = screen.getAllByRole("link", { name: page.label });
      expect(links.some((link) => link.getAttribute("href") === page.href)).toBe(true);
    }
  });

  it("shows the stars and the npm downloads", async () => {
    await home();
    expect(screen.getByRole("link", { name: "12 stars" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "3,456 npm downloads" })).toBeTruthy();
  });

  it("leaves a figure out when its service cannot be reached", async () => {
    answer(null, null);
    await home();
    expect(screen.queryByRole("link", { name: /stars?$/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /npm downloads/ })).toBeNull();
  });

  it("checks a messy paste and counts the cells to fix", async () => {
    await home();
    const grid = screen.getByRole("grid", { name: "Stock" });
    const first = grid.querySelector<HTMLElement>("td.gridly-cell")!;
    const text = "Oak stool\t$129.00\t14\t2027-01-12\nDesk lamp\task Jon\t36\t13 Jan 2027";
    fireEvent.mouseDown(first);
    fireEvent.paste(first, { clipboardData: { getData: () => text } });
    await waitFor(() => expect(grid.closest(".messy")?.getAttribute("data-state")).toBe("wrong"));
    expect(grid.closest(".messy-to")?.textContent).toContain("8 cells pasted, 1 to fix.");
  });

  it("loads the demo video only when it is played, then hands over to the browser's controls", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    await home();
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

  it("renders fewer rows than there are", async () => {
    await home();
    const grid = screen.getByRole("grid", { name: "People" });
    const rendered = grid.querySelectorAll("tr.gridly-row").length;
    expect(rendered).toBeGreaterThan(0);
    expect(rendered).toBeLessThan(30);
  });

  it("switches the theme of the directory", async () => {
    await home();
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
