import { describe, expect, it } from "vitest";
import { rowsDiffer, shortcutOf, withTask } from "./gestures";

const press = (key: string, extra: Partial<Parameters<typeof shortcutOf>[0]> = {}) =>
  shortcutOf({ key, ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, ...extra });

describe("shortcutOf", () => {
  it("names undo, redo, copy and cut, with Ctrl or Cmd and with Caps Lock", () => {
    expect(press("z")).toBe("undo");
    expect(press("Z", { ctrlKey: false, metaKey: true })).toBe("undo");
    expect(press("Z", { shiftKey: true })).toBe("redo");
    expect(press("y")).toBe("redo");
    expect(press("c")).toBe("copy");
    expect(press("x")).toBe("cut");
  });

  it("ignores plain keys, other shortcuts and AltGr history keys", () => {
    expect(press("z", { ctrlKey: false })).toBeNull();
    expect(press("a")).toBeNull();
    expect(press("c", { shiftKey: true })).toBeNull();
    expect(press("y", { shiftKey: true })).toBeNull();
    expect(press("z", { altKey: true })).toBeNull();
  });
});

describe("rowsDiffer", () => {
  it("compares values, not row objects", () => {
    const rows = [{ name: "a", score: 1 }];
    expect(rowsDiffer(rows, [{ name: "a", score: 1 }])).toBe(false);
    expect(rowsDiffer(rows, [{ name: "a", score: 2 }])).toBe(true);
  });
});

describe("withTask", () => {
  it("ticks a task only after the one it follows", () => {
    const none: ReadonlySet<"one" | "two"> = new Set();
    expect(withTask(none, "two", "one")).toBe(none);
    const one = withTask(none, "one");
    expect([...withTask(one, "two", "one")]).toEqual(["one", "two"]);
    expect(withTask(one, "one")).toBe(one);
  });
});
