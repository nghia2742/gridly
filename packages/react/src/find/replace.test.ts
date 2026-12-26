import { describe, expect, it } from "vitest";
import type { GridColumnMeta } from "../components/types.js";
import { replaceInCell } from "./replace.js";

const loose = { matchCase: false, wholeCell: false };
const replace = (
  column: GridColumnMeta,
  value: unknown,
  query: string,
  by: string,
  options = loose,
) => replaceInCell(column, value, value, { query, by, options }, {})?.value;

/** The value of one option is the label of another. */
const options = [
  { value: "a", label: "b" },
  { value: "b", label: "Zed" },
  { value: "q", label: "Quit" },
  { value: "w", label: "Wait" },
  { value: "p", label: "Paris, France" },
];

describe("replace in a column with options", () => {
  const many: GridColumnMeta = { id: "m", editor: "multiselect", options };
  const one: GridColumnMeta = { id: "s", editor: "select", options };

  it("changes only the choices that match, and reads a label before a value", () => {
    expect(replace(many, ["a", "q"], "Quit", "Wait")).toEqual(["a", "w"]);
    expect(replace(many, ["b", "q"], "zed", "b")).toEqual(["a", "q"]);
    expect(replace(many, ["p", "q"], "Quit", "Paris, France")).toEqual(["p"]);
    expect(replace(many, ["a", "q"], "Quit", "Wait, Zed")).toEqual(["a", "w", "b"]);
    expect(replace(many, ["a", "q"], "Quit", "")).toEqual(["a"]);
    expect(replace(one, "b", "Zed", "b")).toBe("a");
    expect(replace(one, "q", "Quit", "Wait")).toBe("w");
    expect(replace(one, "q", "Quit", "")).toBe("");
  });

  it("keeps a text that is no choice, for the form to report", () => {
    expect(replace(many, ["a", "q"], "Quit", "Nope")).toEqual(["a", "Nope"]);
    expect(replace(one, "q", "it", "ick")).toBe("Quick");
    expect(replace(many, "old", "old", "Zed")).toEqual(["b"]);
  });

  it("takes the whole cell as all its choices", () => {
    const whole = { ...loose, wholeCell: true };
    expect(replace(many, ["q", "w"], "Quit", "Zed", whole)).toBeUndefined();
    expect(replace(many, ["q", "w"], "Quit, Wait", "Zed", whole)).toEqual(["b"]);
    expect(replace(many, ["q"], "Quit", "Zed", whole)).toEqual(["b"]);
  });

  it("does nothing where nothing would change", () => {
    expect(replace(many, ["q", "w"], "quit", "QUIT")).toBeUndefined();
    // The match goes across two choices.
    expect(replace(many, ["q", "w"], "t, w", "x")).toBeUndefined();
    expect(replace(one, "q", "quit", "QUIT")).toBeUndefined();
  });
});

describe("replace in the other columns", () => {
  it("never edits a boolean", () => {
    expect(replace({ id: "c", editor: "checkbox" }, false, "a", "o")).toBeUndefined();
    expect(replace({ id: "c" }, false, "a", "o")).toBeUndefined();
    expect(replace({ id: "c", editor: "checkbox" }, "maybe", "maybe", "yes")).toBe(true);
  });

  it("edits the text a cell copies as, not the one it shows", () => {
    const percent: GridColumnMeta = { id: "p", format: { style: "percent" } };
    expect(replace(percent, 0.45, "0.45", "45%")).toBeUndefined();
    expect(replace(percent, 0.45, "0.45", "50%")).toBe(0.5);
    expect(replace(percent, 0.45, "%", "")).toBeUndefined();
    const date: GridColumnMeta = { id: "d", editor: "date" };
    expect(replace(date, "2026-02-01", "Feb", "Mar")).toBeUndefined();
    expect(replace(date, "2026-02-01", "-02-", "-03-")).toBe("2026-03-01");
  });
});
