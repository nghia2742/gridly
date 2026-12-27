// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import {
  actions,
  agAhead,
  downloads,
  duration,
  headlineEdit,
  rowCounts,
  speedup,
  timing,
} from "@/components/docs/performance-data";
import measured from "@/components/docs/performance-results.json";
import PerformanceDocsPage from "./performance/page.js";

afterEach(cleanup);

const rowsOf = (container: HTMLElement, op: string) =>
  Array.from(container.querySelectorAll(`li[data-op="${op}"] li[data-grid]`), (bar) => [
    bar.getAttribute("data-grid"),
    bar.querySelector("[data-value]")?.textContent ?? bar.textContent,
  ]);

describe("performance page data", () => {
  it("takes every time from the measured results", () => {
    for (const rows of rowCounts) {
      for (const { op } of actions) {
        const next = timing(op, rows, "next");
        const results = measured.results as unknown as Record<
          string,
          Record<string, { next: { ms: number } }>
        >;
        expect(next).toEqual({ value: results[rows]![op]!.next.ms });
      }
    }
    expect(headlineEdit).toBe(duration(measured.results["1000000"].edit.next.ms));
    expect(downloads.map(({ kB }) => kB)).toEqual(
      (["prev", "next", "ag"] as const).map((id) =>
        Number((measured.sizes[id].gzip / 1024).toFixed(1)),
      ),
    );
  });

  it("says why a number is missing", () => {
    expect(timing("paste5k", 10_000, "ag")).toEqual({ missing: "Enterprise only" });
    expect(timing("undo", 10_000, "ag")).toEqual({ missing: "Paste is Enterprise only" });
    expect(timing("find", 10_000, "ag")).toEqual({ missing: "Enterprise only" });
    expect(timing("lastRow", 1_000_000, "prev")).toEqual({ missing: "Could not reach it" });
    expect(timing("edit", 5, "ag")).toEqual({ missing: "Not measured" });
    expect(speedup("lastRow", 1_000_000)).toEqual({ factor: "New", note: "did not work before" });
  });

  it("lists AG Grid as ahead only where its median is more than 5% better", () => {
    for (const { op, sizes } of agAhead) {
      for (const { rows, ag, next } of sizes) {
        expect(next / ag, `${op} at ${rows}`).toBeGreaterThan(1.05);
      }
    }
    const listed = new Set(agAhead.flatMap(({ op, sizes }) => sizes.map((s) => op + s.rows)));
    for (const rows of rowCounts) {
      for (const { op } of actions) {
        const [ag, next] = [timing(op, rows, "ag"), timing(op, rows, "next")];
        if ("value" in ag && "value" in next) {
          expect(listed.has(op + rows), `${op} at ${rows}`).toBe(next.value > ag.value * 1.05);
        }
      }
    }
  });

  it("shows 1,000,000 rows first and switches to another size", () => {
    const { container } = render(createElement(PerformanceDocsPage));
    const shown = (rows: number) =>
      (["prev", "next", "ag"] as const).map((grid) => {
        const time = timing("edit", rows, grid);
        return [grid, "value" in time ? duration(time.value) : time.missing];
      });
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "1,000,000" }).checked).toBe(true);
    expect(rowsOf(container, "edit")).toEqual(shown(1_000_000));
    fireEvent.click(screen.getByRole("radio", { name: "10,000" }));
    expect(rowsOf(container, "edit")).toEqual(shown(10_000));
  });
});
