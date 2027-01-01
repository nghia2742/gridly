import { describe, expect, it } from "vitest";
import { detectSeries } from "./series.js";

/** The `count` values after the source, or before it when negative (nearest first). */
function next(values: unknown[], count: number): unknown[] | null {
  const series = detectSeries(values);
  if (series === null) return null;
  return Array.from({ length: Math.abs(count) }, (_, i) =>
    series(count > 0 ? values.length + i : -1 - i),
  );
}

describe("detectSeries", () => {
  it("continues numbers with a constant step, forwards and backwards", () => {
    expect(next([1, 2], 3)).toEqual([3, 4, 5]);
    expect(next([10, 7, 4], 2)).toEqual([1, -2]);
    expect(next([10, 20], -3)).toEqual([0, -10, -20]);
    expect(next([5, 5], 2)).toEqual([5, 5]);
  });

  it("reads a source of 500,000 values", () => {
    const values = Array.from({ length: 500_000 }, (_, i) => i);
    expect(next(values, 2)).toEqual([500_000, 500_001]);
  });

  it("adds no floating-point noise", () => {
    expect(next([0.1, 0.2], 8)).toEqual([0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    expect(next([0.1, 0.2, 0.3], 1)).toEqual([0.4]);
    expect(next([1.05, 1.1], 2)).toEqual([1.15, 1.2]);
    expect(next([1e-7, 2e-7], 1)).toEqual([3e-7]);
    expect(Object.is(next([2, 1], 1)?.[0], 0)).toBe(true);
    expect(Object.is(next([-2, -1], 1)?.[0], 0)).toBe(true);
  });

  it("is no series when the step changes, also for large numbers", () => {
    expect(next([1, 2, 4], 1)).toBeNull();
    expect(next([1e12, 1e12 + 1, 1e12 + 3], 1)).toBeNull();
    expect(next([1, "2"], 1)).toBeNull();
    expect(next([1, null], 1)).toBeNull();
    expect(next([Number.NaN, 1], 1)).toBeNull();
    expect(next(["a1", "a2"], 1)).toBeNull();
    expect(next([true, false], 1)).toBeNull();
    expect(next([], 1)).toBeNull();
  });

  it("continues dates by days, over months, leap days and clock changes", () => {
    expect(next(["2026-01-30", "2026-01-31"], 2)).toEqual(["2026-02-01", "2026-02-02"]);
    expect(next(["2026-03-02", "2026-03-09"], -2)).toEqual(["2026-02-23", "2026-02-16"]);
    expect(next(["2028-02-27", "2028-02-28"], 2)).toEqual(["2028-02-29", "2028-03-01"]);
    expect(next(["2026-03-28", "2026-03-29"], 2)).toEqual(["2026-03-30", "2026-03-31"]);
  });

  it("continues dates by months and years on the same day of the month", () => {
    expect(next(["2026-01-15", "2026-02-15"], 2)).toEqual(["2026-03-15", "2026-04-15"]);
    expect(next(["2026-01-15", "2026-02-15"], -2)).toEqual(["2025-12-15", "2025-11-15"]);
    expect(next(["2026-11-01", "2027-02-01"], 1)).toEqual(["2027-05-01"]);
    expect(next(["2026-06-30", "2027-06-30"], 1)).toEqual(["2028-06-30"]);
  });

  it("keeps the last day of shorter months and then goes back to the day", () => {
    expect(next(["2026-10-31", "2026-12-31"], 3)).toEqual([
      "2027-02-28",
      "2027-04-30",
      "2027-06-30",
    ]);
    expect(next(["2026-12-30", "2027-01-30"], 2)).toEqual(["2027-02-28", "2027-03-30"]);
  });

  it("is no series for uneven, invalid or other date texts", () => {
    expect(next(["2026-01-01", "2026-01-02", "2026-01-04"], 1)).toBeNull();
    expect(next(["2026-02-29", "2026-03-01"], 1)).toBeNull();
    expect(next(["01/02/2026", "02/02/2026"], 1)).toBeNull();
  });

  it("has no text for years outside 0000 to 9999", () => {
    expect(next(["9999-12-30", "9999-12-31"], 1)).toEqual([undefined]);
    expect(next(["9998-01-01", "9999-01-01"], 1)).toEqual([undefined]);
  });

  it("counts on by one from a single value", () => {
    expect(next([4], 2)).toEqual([5, 6]);
    expect(next(["2026-12-31"], 1)).toEqual(["2027-01-01"]);
    expect(next(["x"], 1)).toBeNull();
  });
});
