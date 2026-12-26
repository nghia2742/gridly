import { describe, expect, it } from "vitest";
import { defaultLabels, mergeLabels } from "./labels.js";

describe("mergeLabels", () => {
  it("replaces single texts and keeps the rest in English", () => {
    const labels = mergeLabels({ form: { save: "Lưu thay đổi" } });
    expect(labels.form.save).toBe("Lưu thay đổi");
    expect(labels.form.discard).toBe(defaultLabels.form.discard);
    expect(labels.grid).toEqual(defaultLabels.grid);
  });
});
