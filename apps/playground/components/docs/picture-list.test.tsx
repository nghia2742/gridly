// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { GridSketch } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";

afterEach(cleanup);

const sketch = createElement(GridSketch, {
  columns: [{ label: "Name" }],
  rows: [["Ada"]],
});

describe("docs pictures", () => {
  it("hides a drawing from assistive technology", () => {
    const { container } = render(sketch);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.textContent).toContain("Ada");
  });

  it("lists each picture with its title and caption outside the hidden drawing", () => {
    render(
      createElement(PictureList, {
        items: [
          { title: "Drag a range", caption: "Or use the keys.", art: sketch },
          {
            title: "Paste",
            caption: "Starts top-left.",
            art: createElement(BeforeAfter, { before: sketch, after: sketch }),
          },
        ],
      }),
    );
    expect(screen.getByRole("list")).toBeTruthy();
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.querySelector("figcaption")?.textContent)).toEqual([
      "Drag a rangeOr use the keys.",
      "PasteStarts top-left.",
    ]);
    for (const item of items) {
      for (const drawing of item.querySelectorAll("svg")) {
        expect(drawing.closest("figure > [aria-hidden='true']")).not.toBeNull();
      }
    }
  });

  it("numbers steps with an ordered list", () => {
    const { container } = render(createElement(PictureList, { ordered: true, items: [] }));
    expect(container.querySelector("ol")).not.toBeNull();
  });
});
