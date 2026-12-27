// @vitest-environment jsdom

// The toolbar coming or going replaces the scroll container; the grid goes on in the new one.

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ROW, stubGridLayout } from "../testing/gridLayout.js";
import { Grid, type GridProps } from "./Grid.js";

type Item = { id: string; name: string };

const data: Item[] = Array.from({ length: 500 }, (_, index) => ({
  id: `i${index}`,
  name: `Name ${index}`,
}));
const columns = [{ id: "name", header: "Name", editable: true }];
const getRowId = (item: Item) => item.id;

const element = (props: Partial<GridProps<Item>> = {}) =>
  createElement(Grid<Item>, {
    data,
    columns,
    getRowId,
    onSubmit: () => {},
    ...props,
  } as GridProps<Item>);
const container = () => document.querySelector(".gridly-table")!.parentElement as HTMLElement;
const names = () =>
  [...document.querySelectorAll("tr[data-index] td.gridly-cell")].map((cell) => cell.textContent);
const scrollTo = (top: number) =>
  act(async () => {
    container().scrollTop = top;
  });

beforeEach(stubGridLayout);
afterEach(cleanup);

describe("a replaced scroll container", () => {
  it.each([
    ["toolbar", {}, { toolbar: false }],
    ["toolbar back", { toolbar: false }, {}],
    ["actions", {}, { actions: false }],
    ["renderActions", {}, { renderActions: () => null }],
  ] as const)("keeps the rows and the position for %s", async (_name, before, after) => {
    const view = render(element(before));
    await scrollTo(100 * ROW);
    const old = container();
    view.rerender(element(after));
    expect(container()).not.toBe(old);
    expect(container().scrollTop).toBe(100 * ROW);
    expect(names()).toContain("Name 101");
    // And it follows the new one.
    await scrollTo(200 * ROW);
    expect(names()).toContain("Name 201");
  });

  it("keeps the focus on the active cell", () => {
    const view = render(element());
    const first = document.querySelector<HTMLElement>("tr[data-index] td.gridly-cell")!;
    fireEvent.mouseDown(first);
    fireEvent.mouseUp(first);
    view.rerender(element({ toolbar: false }));
    expect(document.activeElement?.textContent).toBe("Name 0");
  });

  it("windows the columns of the new one", async () => {
    const many = Array.from({ length: 60 }, (_, index) => ({
      id: `c${index}`,
      header: `C${index}`,
      editable: true,
    }));
    const view = render(element({ columns: many }));
    view.rerender(element({ columns: many, toolbar: false }));
    await act(async () => {
      container().scrollLeft = 30 * 150;
      fireEvent.scroll(container());
    });
    const headers = [...document.querySelectorAll("th[data-column-id]")].map(
      (header) => header.getAttribute("data-column-id") ?? "",
    );
    expect(headers).toContain("c35");
  });
});
