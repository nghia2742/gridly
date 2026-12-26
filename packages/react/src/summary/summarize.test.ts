import { describe, expect, it } from "vitest";
import { summarize } from "./summarize.js";

describe("summarize", () => {
  it("uses only finite numbers, and counts every filled cell", () => {
    const values = [3, "x", null, 1, undefined, "", Number.NaN, 5, false];
    expect(summarize("sum", values)).toBe(9);
    expect(summarize("average", values)).toBe(3);
    expect(summarize("min", values)).toBe(1);
    expect(summarize("max", values)).toBe(5);
    expect(summarize("count", values)).toBe(6);
  });

  it("does not count a multi-select without a choice", () => {
    expect(summarize("count", [[], ["x"], 0])).toBe(2);
  });

  it("has a sum and a count of nothing, but no average, min or max", () => {
    expect(summarize("sum", ["a"])).toBe(0);
    expect(summarize("count", [])).toBe(0);
    expect(summarize("average", ["a"])).toBeNull();
    expect(summarize("min", [])).toBeNull();
    expect(summarize("max", [])).toBeNull();
  });

  it("rounds away floating-point noise, also noise in the values", () => {
    expect(summarize("sum", [0.1, 0.2])).toBe(0.3);
    expect(
      summarize(
        "sum",
        Array.from({ length: 10_000 }, () => 0.1),
      ),
    ).toBe(1000);
    expect(summarize("sum", [0.1 + 0.2, 0.7 + 0.1])).toBe(1.1);
    expect(summarize("average", [1, 2, 2])).toBe(1.67);
    expect(summarize("average", [0.5, 0.25, 0.25])).toBe(0.3333);
  });
});
