// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { Grid } from "@niano/gridly";
import { ColumnMenuSketch } from "@/components/docs/column-menu-sketch";

beforeAll(() => {
  // jsdom has no layout; give the virtualizer a size so rows render.
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 400 });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 800 });
});

afterEach(cleanup);

type Member = { id: string; name: string; team: string; score: number };

/** The words a sighted user reads, in order: text, and what inputs show. */
function words(root: Element): string[] {
  const found: string[] = [];
  const visit = (node: Node) => {
    if (node instanceof HTMLInputElement) {
      if (node.type !== "checkbox") found.push(node.value || node.placeholder);
    } else if (node.nodeType === Node.TEXT_NODE) found.push(node.textContent ?? "");
    else node.childNodes.forEach(visit);
  };
  visit(root);
  return found.map((word) => word.trim()).filter(Boolean);
}

const sketchOf = (view: "settings" | "columns") =>
  render(createElement(ColumnMenuSketch, { view })).container.querySelector(".gridly-column-menu")!;

/** Opens the menu of the real grid that the sketch draws. */
function openMenu(hidden: Record<string, boolean> = {}, column = "Team") {
  render(
    createElement(Grid<Member>, {
      data: [{ id: "1", name: "Ada", team: "Data", score: 92 }],
      columns: [
        { id: "name", header: "Name", filterable: true },
        { id: "team", header: "Team", filterable: true },
        { id: "score", header: "Score" },
      ],
      getRowId: (row: Member) => row.id,
      defaultSorting: [{ id: "team", desc: false }],
      defaultColumnVisibility: hidden,
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${column} column options`) }));
  return screen.getByRole("dialog");
}

describe("column menu drawing", () => {
  it("shows the words of the real menu", () => {
    const real = words(openMenu());
    cleanup();
    expect(words(sketchOf("settings"))).toEqual(real);
  });

  it("shows the words of the real list of columns, with the same boxes ticked", () => {
    const dialog = openMenu({ team: false }, "Name");
    fireEvent.click(screen.getByRole("button", { name: /^All columns/ }));
    const ticked = (root: Element) =>
      Array.from(root.querySelectorAll<HTMLInputElement>('[type="checkbox"]'), (box) => box.checked);
    const real = { words: words(dialog), ticked: ticked(dialog) };
    cleanup();
    const sketch = sketchOf("columns");
    expect({ words: words(sketch), ticked: ticked(sketch) }).toEqual(real);
  });

  it("is hidden from assistive technology and cannot take focus", () => {
    const wrapper = sketchOf("columns").parentElement!;
    expect(wrapper.getAttribute("aria-hidden")).toBe("true");
    expect(wrapper.hasAttribute("inert")).toBe(true);
  });
});
