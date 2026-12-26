import { describe, expect, it } from "vitest";
import { cellTextReader } from "../find/cellText.js";
import { defaultLabels } from "../labels.js";
import { filterChoices } from "./choices.js";
import { filterKind } from "./filterKind.js";

describe("filters and find with the cell types", () => {
  it("picks the filter of each type", () => {
    const kind = (editor: "date" | "datetime" | "multiselect" | "link" | "longtext") =>
      filterKind({ id: "a", editor }, undefined);
    expect(kind("date")).toBe("date");
    expect(kind("datetime")).toBe("date");
    expect(kind("multiselect")).toBe("choice");
    expect(kind("link")).toBe("text");
    expect(kind("longtext")).toBe("text");
    expect(filterKind({ id: "a", format: { style: "percent" } }, undefined)).toBe("number");
  });

  it("lists the options of a multiselect by label", () => {
    const column = {
      id: "tags",
      editor: "multiselect" as const,
      options: [{ value: 2, label: "Blue" }, "red"],
    };
    const labels = filterChoices(column, [{ tags: [2] }, { tags: [] }], defaultLabels);
    expect(labels.map((choice) => choice.label).slice(0, 2)).toEqual(["Blue", "red"]);
    expect(labels).toHaveLength(3);
    expect(cellTextReader(column)([2, "red"])).toContain("Blue");
  });
});
