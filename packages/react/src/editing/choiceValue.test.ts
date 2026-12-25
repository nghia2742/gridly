import { describe, expect, it } from "vitest";
import { prepareCellValue } from "./cellValue.js";
import { normalizeOptions, optionLabel, parseBoolean, parseOption } from "./options.js";

const options = [
  "open",
  { value: "wip", label: "In progress" },
  { value: 3, label: "Three" },
] as const;
const select = { id: "s", editor: "select" as const, options };
const checkbox = { id: "c", editor: "checkbox" as const };

describe("options", () => {
  it("spells out labels and finds them", () => {
    const normalized = normalizeOptions(options);
    expect(normalized).toEqual([
      { value: "open", label: "open" },
      { value: "wip", label: "In progress" },
      { value: 3, label: "Three" },
    ]);
    expect(optionLabel(normalized, "wip")).toBe("In progress");
    expect(optionLabel(normalized, "gone")).toBe("gone");
    expect(optionLabel(normalized, null)).toBe("");
    expect(normalizeOptions(undefined)).toEqual([]);
  });

  it("reads text as a value, then a label, then either without case", () => {
    const normalized = normalizeOptions(options);
    expect(parseOption(normalized, "wip")).toBe("wip");
    expect(parseOption(normalized, "In progress")).toBe("wip");
    expect(parseOption(normalized, " IN PROGRESS ")).toBe("wip");
    expect(parseOption(normalized, "3")).toBe(3);
    expect(parseOption(normalized, "")).toBe("");
    expect(parseOption(normalized, "nope")).toBe("nope");
  });

  it("reads booleans", () => {
    for (const text of ["true", "TRUE", " yes ", "1", "y", "checked"]) {
      expect(parseBoolean(text)).toBe(true);
    }
    for (const text of ["false", "No", "0", "", " ", "unchecked"]) {
      expect(parseBoolean(text)).toBe(false);
    }
    expect(parseBoolean("maybe")).toBeUndefined();
  });
});

describe("select cells", () => {
  it("accepts an option, or no choice", () => {
    expect(prepareCellValue(select, "open", "wip")).toEqual({ ok: true, value: "wip" });
    expect(prepareCellValue(select, "open", 3)).toEqual({ ok: true, value: 3 });
    expect(prepareCellValue(select, "open", "")).toEqual({ ok: true, value: "" });
    expect(prepareCellValue(select, "open", undefined)).toEqual({ ok: true, value: undefined });
  });

  it("rejects anything else with a message that lists the options", () => {
    expect(prepareCellValue(select, "open", "nope")).toEqual({
      ok: false,
      reason: "validate",
      message: "Invalid option: expected one of open|wip|3",
      value: "nope",
    });
    expect(prepareCellValue(select, "open", "3")).toMatchObject({ ok: false });
  });

  it("converts pasted text and keeps text no option has", () => {
    expect(prepareCellValue(select, "open", "In progress", "paste")).toEqual({
      ok: true,
      value: "wip",
    });
    expect(prepareCellValue(select, "open", "three", "paste")).toEqual({ ok: true, value: 3 });
    expect(prepareCellValue(select, "open", "nope", "paste")).toMatchObject({
      ok: false,
      reason: "validate",
      value: "nope",
    });
  });

  it("lets validate and schema override the default", () => {
    const validate = (value: unknown) => (value === "" ? "Pick one" : null);
    expect(prepareCellValue({ ...select, validate }, "open", "")).toMatchObject({
      ok: false,
      message: "Pick one",
    });
  });
});

describe("checkbox cells", () => {
  it("accepts only booleans", () => {
    expect(prepareCellValue(checkbox, false, true)).toEqual({ ok: true, value: true });
    expect(prepareCellValue(checkbox, false, "true")).toMatchObject({
      ok: false,
      message: "Invalid input: expected boolean, received string",
    });
    expect(prepareCellValue(checkbox, false, 1)).toMatchObject({ ok: false });
  });

  it("converts pasted text, and reports text that is not a boolean", () => {
    expect(prepareCellValue(checkbox, false, "Yes", "paste")).toEqual({ ok: true, value: true });
    expect(prepareCellValue(checkbox, true, "", "paste")).toEqual({ ok: true, value: false });
    expect(prepareCellValue(checkbox, true, "maybe", "paste")).toEqual({
      ok: false,
      reason: "parse",
      message: "Invalid boolean",
      value: "maybe",
    });
  });
});
