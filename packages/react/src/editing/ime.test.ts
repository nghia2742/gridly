import { describe, expect, it } from "vitest";
import { isImeKey, isTextKey } from "./ime.js";

const plain = { ctrlKey: false, metaKey: false, altKey: false };

describe("isImeKey", () => {
  it("recognises keys inside a composition and the IME's own key codes", () => {
    expect(isImeKey({ key: "Enter", isComposing: true })).toBe(true);
    // Safari: compositionend came first, the confirming Enter still has keyCode 229.
    expect(isImeKey({ key: "Enter", keyCode: 229, isComposing: false })).toBe(true);
    // Chrome: the first key of a composition.
    expect(isImeKey({ key: "Process", keyCode: 229 })).toBe(true);
  });

  it("leaves ordinary keys alone", () => {
    expect(isImeKey({ key: "Enter", keyCode: 13, isComposing: false })).toBe(false);
    expect(isImeKey({ key: "a", keyCode: 65 })).toBe(false);
  });
});

describe("isTextKey", () => {
  it("accepts one printable character, also outside ASCII", () => {
    for (const key of ["a", "A", "5", " ", "ế", "あ", "😀"]) {
      expect(isTextKey({ key, ...plain })).toBe(true);
    }
  });

  it("rejects named keys and shortcuts", () => {
    for (const key of ["Enter", "Tab", "F2", "ArrowUp", "Shift", "Dead", "Escape"]) {
      expect(isTextKey({ key, ...plain })).toBe(false);
    }
    expect(isTextKey({ key: "c", ...plain, ctrlKey: true })).toBe(false);
    expect(isTextKey({ key: "c", ...plain, metaKey: true })).toBe(false);
    expect(isTextKey({ key: "c", ...plain, altKey: true })).toBe(false);
  });
});
