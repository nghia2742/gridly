// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { GridCompare } from "@/components/docs/grid-compare";
import { featureGroups, markOf, rivals } from "@/components/docs/grid-compare-data";

afterEach(cleanup);

const columns = () => screen.getAllByRole("columnheader").map((cell) => cell.textContent);
const rows = () => screen.queryAllByRole("rowheader").map((cell) => cell.textContent);
const pick = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));

describe("grid comparison", () => {
  it("puts the chosen library in the heading, the reasons and the column after Gridly", () => {
    render(createElement(GridCompare));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Gridly or gridcn?");
    expect(columns().slice(1, 3)).toEqual(["Gridly", "gridcn"]);

    for (const rival of rivals) {
      pick(rival.name);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
        `Gridly or ${rival.name}?`,
      );
      expect(screen.getByText(rival.chooseGridly)).toBeTruthy();
      expect(screen.getByText(`Choose ${rival.name} when`)).toBeTruthy();
      expect(screen.getByText(rival.chooseIt)).toBeTruthy();
      expect(columns().slice(1, 3)).toEqual(["Gridly", rival.name]);
      expect(columns()).toHaveLength(rivals.length + 2);
    }
  });

  it("can show only the rows where the two marks differ, without empty groups", () => {
    render(createElement(GridCompare));
    fireEvent.click(screen.getByRole("checkbox", { name: "Show only differences" }));

    for (const rival of rivals) {
      pick(rival.name);
      const expected = featureGroups.flatMap(({ title, features }) => {
        const different = features.filter(
          ({ cells }) => markOf(cells.gridly) !== markOf(cells[rival.id]),
        );
        return different.length > 0 ? [title, ...different.map(({ name }) => name)] : [];
      });
      expect(rows()).toEqual(expected);
    }

    // gridcn has add-ons where Gridly has a plain yes: the same mark, so no difference.
    pick("gridcn");
    expect(rows()).not.toContain("Drag to fill");
    expect(rows()).toContain("One save for all edits");
    // A yes with a note ("by API") is still a yes.
    pick("AG Grid Enterprise");
    expect(rows()).not.toContain("One save for all edits");
  });

  it("has a mark for Gridly and every library in every row", () => {
    const ids = ["gridly", ...rivals.map(({ id }) => id)].sort();
    expect(rivals.map(({ name }) => name)).toEqual([
      "Dice UI",
      "gridcn",
      "AG Grid Community",
      "AG Grid Enterprise",
      "react-datasheet-grid",
      "Handsontable",
    ]);
    for (const { features } of featureGroups) {
      for (const { cells } of features) {
        expect(Object.keys(cells).sort()).toEqual(ids);
        for (const cell of Object.values(cells)) {
          expect(["yes", "no", "partly", "unknown"]).toContain(markOf(cell));
        }
      }
    }
  });
});
