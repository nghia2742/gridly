import { describe, expect, it } from "vitest";
import { z } from "zod";
import { prepareCellValue } from "./cellValue.js";

describe("prepareCellValue", () => {
  it("prefers validate over schema and schema over the default", () => {
    const validate = () => "from validate";
    const schema = z.string().min(5, "from schema");
    expect(prepareCellValue({ id: "a", validate, schema }, "", "x")).toEqual({
      ok: false,
      reason: "validate",
      message: "from validate",
      value: "x",
    });
    expect(prepareCellValue({ id: "a", schema }, "", "x")).toMatchObject({
      message: "from schema",
    });
    expect(prepareCellValue({ id: "a" }, "", 3)).toMatchObject({ ok: false, reason: "validate" });
    expect(prepareCellValue({ id: "a" }, "", "x")).toEqual({ ok: true, value: "x" });
  });

  it("infers the kind from the given value when the column has no editor", () => {
    expect(prepareCellValue({ id: "n" }, 1, "2", "paste")).toEqual({ ok: true, value: 2 });
    expect(prepareCellValue({ id: "n" }, "text", "2", "paste")).toEqual({ ok: true, value: "2" });
    expect(prepareCellValue({ id: "n", editor: "number" }, "text", "2", "paste")).toEqual({
      ok: true,
      value: 2,
    });
  });

  it("reads number text as the editor and as paste do", () => {
    const column = { id: "n", editor: "number" as const, validate: () => null };
    expect(prepareCellValue(column, 1, "", "editor")).toEqual({ ok: true, value: undefined });
    expect(prepareCellValue(column, 1, "", "paste")).toMatchObject({ ok: false, reason: "parse" });
    expect(prepareCellValue(column, 1, " ", "paste")).toMatchObject({ ok: false, reason: "parse" });
    expect(prepareCellValue(column, 1, "abc", "editor")).toEqual({
      ok: false,
      reason: "parse",
      message: "Invalid number",
      value: "abc",
    });
  });

  it("writes values as they are without a parse mode", () => {
    expect(prepareCellValue({ id: "n", editor: "number" }, 1, 4)).toEqual({ ok: true, value: 4 });
    expect(prepareCellValue({ id: "n", editor: "number" }, 1, "4")).toMatchObject({ ok: false });
  });

  it("keeps Zod 4's default messages without importing Zod", () => {
    const number = { id: "n", editor: "number" as const };
    const text = { id: "t", editor: "text" as const };
    for (const [column, schema, value] of [
      [number, z.number(), "a"],
      [number, z.number(), Number.NaN],
      [number, z.number(), undefined],
      [number, z.number(), null],
      [text, z.string(), 1],
      [text, z.string(), null],
    ] as const) {
      const message = schema.safeParse(value).error?.issues[0]?.message;
      expect(prepareCellValue(column, "", value)).toMatchObject({ ok: false, message });
    }
    expect(prepareCellValue(number, 1, Number.POSITIVE_INFINITY)).toMatchObject({ ok: false });
  });

  it("accepts any schema with the safeParse shape", () => {
    const schema = {
      safeParse: (value: unknown) =>
        value === "ok"
          ? { success: true }
          : { success: false, error: { issues: [{ message: "must be ok" }] } },
    };
    expect(prepareCellValue({ id: "a", schema }, "", "ok")).toEqual({ ok: true, value: "ok" });
    expect(prepareCellValue({ id: "a", schema }, "", "no")).toMatchObject({
      ok: false,
      message: "must be ok",
    });
  });
});
