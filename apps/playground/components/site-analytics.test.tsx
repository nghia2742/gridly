// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { beforeSend, OPT_OUT_KEY, SiteAnalytics } from "./site-analytics";

vi.mock("@vercel/analytics/next", () => ({ Analytics: () => null }));

const event = { type: "pageview", url: "https://example.com/docs" };

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("SiteAnalytics", () => {
  it("counts visits and shows nothing by default", () => {
    render(<SiteAnalytics />);
    expect(beforeSend(event)).toBe(event);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("stops counting after ?analytics=off, and keeps the rest of the address", () => {
    window.history.replaceState(null, "", "/docs?tab=a&analytics=off#sorting");
    render(<SiteAnalytics />);
    expect(localStorage.getItem(OPT_OUT_KEY)).toBe("1");
    expect(beforeSend(event)).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("no longer counted");
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(
      "/docs?tab=a#sorting",
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("counts again after ?analytics=on", () => {
    localStorage.setItem(OPT_OUT_KEY, "1");
    window.history.replaceState(null, "", "/?analytics=on");
    render(<SiteAnalytics />);
    expect(beforeSend(event)).toBe(event);
    expect(screen.getByRole("status").textContent).toContain("counted again");
  });

  it("says so when storage is blocked, and still counts", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    window.history.replaceState(null, "", "/?analytics=off");
    render(<SiteAnalytics />);
    expect(screen.getByRole("status").textContent).toContain("could not be saved");
    expect(beforeSend(event)).toBe(event);
  });
});
