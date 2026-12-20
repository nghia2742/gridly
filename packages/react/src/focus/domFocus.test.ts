// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { scrollCellIntoView } from "./domFocus.js";

function box(top: number, left: number, height: number, width: number): HTMLElement {
  const element = document.createElement("div");
  element.getBoundingClientRect = () => new DOMRect(left, top, width, height);
  return element;
}

function setup(cell: HTMLElement, position: string) {
  const container = box(100, 0, 400, 500);
  Object.defineProperty(container, "clientHeight", { value: 400 });
  Object.defineProperty(container, "clientWidth", { value: 500 });
  container.scrollTop = 1000;
  container.scrollLeft = 1000;
  const header = box(100, 0, 60, 500);
  header.style.position = position;
  document.body.append(header);
  scrollCellIntoView(container, header, cell);
  header.remove();
  return [container.scrollTop, container.scrollLeft];
}

describe("scrollCellIntoView", () => {
  it("does nothing for a fully visible cell", () => {
    expect(setup(box(200, 100, 30, 100), "sticky")).toEqual([1000, 1000]);
  });

  it("brings a cell out from under a sticky header", () => {
    expect(setup(box(130, 100, 30, 100), "sticky")).toEqual([970, 1000]);
    expect(setup(box(130, 100, 30, 100), "static")).toEqual([1000, 1000]);
  });

  it("scrolls down and sideways by the smallest amount", () => {
    expect(setup(box(490, 450, 30, 100), "sticky")).toEqual([1020, 1050]);
    expect(setup(box(200, -20, 30, 100), "sticky")).toEqual([1000, 980]);
  });

  it("rounds fractional distances up", () => {
    expect(setup(box(470.7, 100, 30, 100), "sticky")).toEqual([1001, 1000]);
    expect(setup(box(159.4, 100, 30, 100), "sticky")).toEqual([999, 1000]);
  });

  it("keeps the top of a cell taller than the view visible", () => {
    expect(setup(box(200, 100, 900, 100), "sticky")).toEqual([1040, 1000]);
  });
});
