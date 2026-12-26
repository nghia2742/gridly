import { describe, expect, it } from "vitest";
import { createOffsets, mountedIndexes, visibleRange } from "./offsets.js";

describe("createOffsets", () => {
  it("places items by the estimate until one differs", () => {
    const offsets = createOffsets(1_000_000, 35);
    expect(offsets.total).toBe(35_000_000);
    expect(offsets.startOf(500_000)).toBe(17_500_000);
    expect(offsets.indexAt(17_500_034)).toBe(500_000);
    expect(offsets.indexAt(-5)).toBe(0);
    expect(offsets.indexAt(1e9)).toBe(999_999);
  });

  it("agrees with adding up the sizes, also after sizes go back", () => {
    for (const count of [1, 2, 7, 64, 100, 257]) {
      const offsets = createOffsets(count, 10);
      const sizes = Array.from({ length: count }, () => 10);
      let seed = count;
      for (let change = 0; change < 80; change += 1) {
        seed = (seed * 48271) % 2147483647;
        const index = seed % count;
        const size = seed % 4 === 0 ? 10 : (seed >> 3) % 50;
        sizes[index] = size;
        offsets.setSize(index, size);
      }
      let start = 0;
      for (let index = 0; index < count; index += 1) {
        expect(offsets.startOf(index)).toBe(start);
        expect(offsets.sizeOf(index)).toBe(sizes[index]);
        // The last item that starts there, when empty items share a start.
        if (sizes[index]! > 0) expect(offsets.indexAt(start + sizes[index]! - 1)).toBe(index);
        start += sizes[index]!;
      }
      expect(offsets.total).toBe(start);
    }
  });

  it("ignores places outside it", () => {
    const offsets = createOffsets(3, 10);
    offsets.setSize(3, 100);
    offsets.setSize(-1, 100);
    expect(offsets.total).toBe(30);
  });
});

describe("visibleRange", () => {
  it("covers the view, and is empty without items or a view", () => {
    const offsets = createOffsets(100, 35);
    expect(visibleRange(offsets, 0, 400)).toEqual({ startIndex: 0, endIndex: 11 });
    expect(visibleRange(offsets, 3500, 350)).toEqual({ startIndex: 90, endIndex: 99 });
    expect(visibleRange(offsets, 0, 0)).toBeNull();
    expect(visibleRange(createOffsets(0, 35), 0, 400)).toBeNull();
  });

  it("mounts the overscan and what must stay, in order, once", () => {
    const range = { startIndex: 10, endIndex: 12 };
    expect(mountedIndexes(range, 1, 100, [50, 0, 11, 0, -1, 100])).toEqual([
      0, 9, 10, 11, 12, 13, 50,
    ]);
  });
});
