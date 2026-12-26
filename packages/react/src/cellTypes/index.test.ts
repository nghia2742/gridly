import { describe, expect, it } from "vitest";
import { cellKind, valueKindOf } from "./index.js";

describe("cellKind", () => {
  it("still infers only numbers and text from a value", () => {
    for (const value of [
      "2026-02-01",
      "https://example.com",
      "a@b.com",
      "a\nb",
      ["a"],
      true,
      null,
    ]) {
      expect(cellKind({}, value)).toBe("text");
    }
    expect(cellKind(undefined, 1)).toBe("number");
    expect(cellKind({ editor: "date" }, 1)).toBe("date");
    expect(cellKind({ format: { style: "percent" } }, undefined)).toBe("number");
  });
});

describe("valueKindOf", () => {
  it("says how the values of a column compare", () => {
    const kinds = (
      [
        "text",
        "longtext",
        "link",
        "email",
        "number",
        "date",
        "datetime",
        "select",
        "multiselect",
        "checkbox",
      ] as const
    ).map((editor) => valueKindOf({ id: "a", editor }));
    expect(kinds).toEqual([
      "text",
      "text",
      "text",
      "text",
      "number",
      "date",
      "datetime",
      "list",
      "list",
      "boolean",
    ]);
    expect(valueKindOf({ id: "a" })).toBe("text");
    expect(valueKindOf({ id: "a" }, 5)).toBe("number");
  });
});
