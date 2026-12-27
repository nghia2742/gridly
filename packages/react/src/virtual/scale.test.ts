import { describe, expect, it } from "vitest";
import {
  EDGE,
  JUMP,
  MAX_HEIGHT,
  offsetOf,
  placed,
  recentred,
  scrolled,
  type Reach,
  type Scroll,
} from "./scale.js";

const view = 400;
const rows = 35_000_000;
const reach: Reach = { maxTop: MAX_HEIGHT - view, excess: rows - MAX_HEIGHT };
const end = rows - view;

describe("the cap", () => {
  it("stays where Firefox keeps a sticky header stuck, with room for what stands around the rows", () => {
    // Past 2^29 app units (60 to a pixel) the header of a Firefox table scrolls away.
    expect(MAX_HEIGHT + 100_000).toBeLessThan(2 ** 29 / 60);
  });
});

describe("scrolled", () => {
  it("changes nothing below the cap", () => {
    const below = { maxTop: 1000, excess: 0 };
    expect(scrolled({ top: 0, shift: 0 }, 999, below)).toEqual({ top: 999, shift: 0 });
    expect(recentred({ top: 10, shift: 0 }, below)).toBeUndefined();
    expect(placed(500, below)).toEqual({ top: 500, shift: 0 });
  });

  it("moves by real pixels when scrolled, without drift", () => {
    let state = placed(end / 2, reach);
    const start = offsetOf(state);
    for (let step = 0; step < 1000; step += 1) state = scrolled(state, state.top + 100, reach);
    expect(offsetOf(state)).toBeCloseTo(start + 100_000, 6);
    for (let step = 0; step < 1000; step += 1) state = scrolled(state, state.top - 100, reach);
    expect(offsetOf(state)).toBeCloseTo(start, 6);
  });

  it("takes a scroll by the wheel as scrolling, however far", () => {
    const middle = placed(end / 2, reach);
    const next = scrolled(middle, middle.top + 3 * JUMP, reach, true);
    expect(offsetOf(next)).toBe(offsetOf(middle) + 3 * JUMP);
  });

  it("jumps to a whole pixel", () => {
    const state = scrolled({ top: 0, shift: 0 }, 1_234_567, reach);
    expect(Number.isInteger(state.shift)).toBe(true);
    expect(Number.isInteger(placed(end / 3, reach).top)).toBe(true);
  });

  it("jumps in proportion, and both ends are the ends", () => {
    const top: Scroll = { top: 0, shift: 0 };
    const middle = scrolled(top, reach.maxTop / 2, reach);
    expect(offsetOf(middle)).toBeCloseTo(end / 2, 6);
    expect(offsetOf(scrolled(middle, reach.maxTop, reach))).toBe(end);
    expect(offsetOf(scrolled(middle, 0, reach))).toBe(0);
    // Also a short scroll that reaches an end.
    expect(offsetOf(scrolled({ top: JUMP, shift: 77 }, 0, reach))).toBe(0);
  });
});

describe("recentred", () => {
  it("makes room before an end of the element is met, without moving the rows", () => {
    // A drag to near the top, then the wheel.
    let state = scrolled({ top: reach.maxTop / 2, shift: 0 }, 40_000, reach);
    const offset = offsetOf(state);
    expect(state.top).toBeLessThan(EDGE);
    const next = recentred(state, reach)!;
    expect(offsetOf(next)).toBeCloseTo(offset, 6);
    expect(next.shift).toBe(0);
    state = next;
    // Wheel all the way up: every step is 100 px, down to the first row.
    while (state.top > 0) {
      const before = offsetOf(state);
      state = scrolled(state, Math.max(0, state.top - 100), reach);
      expect(before - offsetOf(state)).toBeLessThanOrEqual(100.000001);
    }
    expect(offsetOf(state)).toBe(0);
  });

  it("does the same at the bottom", () => {
    const state = scrolled({ top: 0, shift: 0 }, reach.maxTop - 40_000, reach);
    const next = recentred(state, reach)!;
    expect(offsetOf(next)).toBeCloseTo(offsetOf(state), 6);
    expect(offsetOf(scrolled(next, reach.maxTop, reach))).toBe(end);
    expect(end - offsetOf(next)).toBeCloseTo(reach.maxTop - next.top, 6);
  });

  it("leaves the middle alone", () => {
    expect(recentred(placed(end / 2, reach), reach)).toBeUndefined();
    expect(recentred(placed(0, reach), reach)).toBeUndefined();
    expect(recentred(placed(end, reach), reach)).toBeUndefined();
  });
});

describe("placed", () => {
  it("shows the offset asked for, with room on both sides away from the ends", () => {
    for (const offset of [0, 1, 150_000, 250_000, 5_000_000, end / 2, end - 150_000, end]) {
      const state = placed(offset, reach);
      expect(offsetOf(state)).toBeCloseTo(offset, 6);
      expect(state.top).toBeGreaterThanOrEqual(0);
      expect(state.top).toBeLessThanOrEqual(reach.maxTop);
      expect(state.shift).toBeGreaterThanOrEqual(0);
      expect(state.shift).toBeLessThanOrEqual(reach.excess + 1e-6);
      expect(recentred(state, reach)).toBeUndefined();
    }
    expect(offsetOf(placed(end + 500, reach))).toBe(end);
  });

  it("also works with many times the height of the cap", () => {
    const huge: Reach = { maxTop: MAX_HEIGHT - view, excess: 40 * MAX_HEIGHT };
    for (const offset of [200_000, 300_000, 1_000_000, 300_000_000]) {
      const state = placed(offset, huge);
      expect(offsetOf(state)).toBeCloseTo(offset, 4);
      expect(recentred(state, huge)).toBeUndefined();
    }
  });
});
