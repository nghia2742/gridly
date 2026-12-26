// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { columnEdgeScroll, edgeScroll, startEdgeScroll, type GridElements } from "./pointer.js";

/** A 200 × 300 grid at (100, 50) without borders or header. */
function grid(): GridElements {
  const container = document.createElement("div");
  Object.defineProperty(container, "clientWidth", { value: 200 });
  Object.defineProperty(container, "clientHeight", { value: 300 });
  container.getBoundingClientRect = () => new DOMRect(100, 50, 200, 300);
  return { container, header: null, body: document.createElement("tbody") };
}
const middle = { x: 200, y: 200 };

describe("columnEdgeScroll", () => {
  it("scrolls only sideways, from the edge of the pinned columns", () => {
    const pinned = { left: 50, right: 0 };
    expect(columnEdgeScroll(grid(), pinned, middle, { x: 190, y: 0 })).toEqual({ x: 0, y: 0 });
    const overPinned = columnEdgeScroll(grid(), pinned, middle, { x: 140, y: 0 });
    expect(overPinned.x).toBeLessThan(0);
    expect(overPinned.y).toBe(0);
    expect(columnEdgeScroll(grid(), pinned, middle, { x: 310, y: 900 }).x).toBeGreaterThan(0);
  });
});

describe("edgeScroll", () => {
  it("does not scroll away from the edges", () => {
    expect(edgeScroll(grid(), middle, { x: 190, y: 260 })).toEqual({ x: 0, y: 0 });
  });

  it("scrolls towards the edge the pointer is near or past, faster further out", () => {
    const near = edgeScroll(grid(), middle, { x: 200, y: 345 });
    const past = edgeScroll(grid(), middle, { x: 200, y: 450 });
    expect(near.x).toBe(0);
    expect(near.y).toBeGreaterThan(0);
    expect(past.y).toBeGreaterThan(near.y);
    expect(edgeScroll(grid(), middle, { x: 200, y: 5000 }).y).toBe(120);
    expect(edgeScroll(grid(), middle, { x: 90, y: 30 })).toEqual({
      x: expect.any(Number),
      y: expect.any(Number),
    });
    expect(edgeScroll(grid(), middle, { x: 90, y: 30 }).x).toBeLessThan(0);
    expect(edgeScroll(grid(), middle, { x: 90, y: 30 }).y).toBeLessThan(0);
  });

  it("ignores a sideways drag along an edge row", () => {
    const onLastRow = { x: 120, y: 340 };
    expect(edgeScroll(grid(), onLastRow, { x: 220, y: 343 })).toEqual({ x: 0, y: 0 });
  });

  it("starts at the bottom edge of the find bar", () => {
    const underBar = { x: 200, y: 100 };
    expect(edgeScroll(grid(), middle, underBar).y).toBe(0);
    expect(edgeScroll({ ...grid(), barHeight: 40 }, middle, underBar).y).toBeLessThan(0);
  });
});

describe("startEdgeScroll", () => {
  it("does not scroll back when the first frame is stamped before the drag began", () => {
    const elements = grid();
    elements.container.scrollTop = 500;
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => frames.push(run));
    const began = window.performance.now();
    const stop = startEdgeScroll(
      elements,
      window,
      middle,
      () => ({ x: 200, y: 450 }),
      () => {},
    );
    frames.shift()!(began - 400);
    expect(elements.container.scrollTop).toBe(500);
    frames.shift()!(began - 384);
    expect(elements.container.scrollTop).toBeGreaterThan(500);
    stop();
    vi.restoreAllMocks();
  });
});
