// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { GridSketch } from "@/components/docs/grid-sketch";
import { OrderFlow } from "@/components/docs/order-flow";

afterEach(cleanup);

describe("grid sketch overlay", () => {
  const sketch = (width?: number) =>
    createElement(GridSketch, {
      columns: [{ label: "A" }, { label: "B" }],
      rows: [["1", "2"]],
      overlay: {
        ...(width === undefined ? {} : { width }),
        draw: (cell) => createElement("rect", { "data-over": "", ...cell(0, 1) }),
      },
    });

  it("gives the overlay the place of a cell and grows to hold it", () => {
    const plain = render(sketch()).container.querySelector("svg")!;
    const over = plain.querySelector("[data-over]")!;
    expect([over.getAttribute("x"), over.getAttribute("y")]).toEqual(["64", "26"]);
    cleanup();
    const wide = render(sketch(300)).container.querySelector("svg")!;
    expect(Number(wide.getAttribute("width"))).toBeGreaterThan(300);
  });
});

describe("order flow", () => {
  it("lists the three rules in order", () => {
    render(createElement(OrderFlow));
    const steps = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(steps.map((step) => step?.split(/[A-Z]/)[0])).toEqual([
      "1. validate",
      "2. schema",
      "3. default",
    ]);
  });
});
