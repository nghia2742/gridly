import { describe, it, expect } from "vitest";
import {
  cellAddress,
  isSameCell,
  isValidRowId,
  isValidColumnId,
  resolveRowId,
  RowIdContractError,
  DEFAULT_ROW_ID_PREFIX,
} from "./identity.js";

describe("cellAddress", () => {
  it("builds a cell address from stable identifiers", () => {
    const address = cellAddress("row-1", "col-age");
    expect(address.rowId).toBe("row-1");
    expect(address.columnId).toBe("col-age");
  });
});

describe("isSameCell", () => {
  it("treats equal rowId and columnId as the same cell", () => {
    expect(isSameCell(cellAddress("r1", "c1"), cellAddress("r1", "c1"))).toBe(true);
  });

  it("distinguishes different rows in the same column", () => {
    expect(isSameCell(cellAddress("r1", "c1"), cellAddress("r2", "c1"))).toBe(false);
  });

  it("distinguishes different columns in the same row", () => {
    expect(isSameCell(cellAddress("r1", "c1"), cellAddress("r1", "c2"))).toBe(false);
  });
});

describe("isValidRowId", () => {
  it("accepts non-empty trimmed strings", () => {
    expect(isValidRowId("row-1")).toBe(true);
  });

  it("rejects empty strings", () => {
    expect(isValidRowId("")).toBe(false);
  });

  it("rejects whitespace-only strings", () => {
    expect(isValidRowId("   ")).toBe(false);
  });

  it("rejects leading or trailing whitespace", () => {
    expect(isValidRowId(" row-1")).toBe(false);
    expect(isValidRowId("row-1 ")).toBe(false);
  });

  it("rejects non-strings", () => {
    expect(isValidRowId(undefined)).toBe(false);
    expect(isValidRowId(null)).toBe(false);
    expect(isValidRowId(42)).toBe(false);
  });
});

describe("isValidColumnId", () => {
  it("applies the same rules as row IDs", () => {
    expect(isValidColumnId("col-age")).toBe(true);
    expect(isValidColumnId("")).toBe(false);
  });
});

describe("identity stability under reorder", () => {
  it("keeps cell addresses stable when visual order changes", () => {
    const rows = [
      { id: "r1", name: "alpha" },
      { id: "r2", name: "beta" },
      { id: "r3", name: "gamma" },
    ];

    const ingestOrder = rows.map((row, index) => resolveRowId(row, index, (r) => r.id));
    const addresses = ingestOrder.map((rowId) => cellAddress(rowId, "col-name"));

    // Sorting flips visual order; identity must not follow the new positions.
    const visualOrder = [...ingestOrder].reverse();
    const stillAddressable = visualOrder.every((rowId) =>
      addresses.some((address) => address.rowId === rowId),
    );
    expect(stillAddressable).toBe(true);
    expect(addresses[0]?.rowId).toBe("r1");
    expect(addresses[2]?.rowId).toBe("r3");
  });

  it("default row IDs are captured at ingest and survive reorder", () => {
    const defaultIds = [0, 1, 2].map((index) => resolveRowId({}, index));
    const reversed = [...defaultIds].reverse();
    expect(reversed[0]).toBe(defaultIds[2]);
    expect(reversed[2]).toBe(defaultIds[0]);
  });
});

describe("resolveRowId", () => {
  it("uses the consumer-supplied getRowId when provided", () => {
    const id = resolveRowId({ id: "a" }, 7, (row) => row.id);
    expect(id).toBe("a");
  });

  it("passes the ingest index to getRowId", () => {
    const seen: number[] = [];
    resolveRowId({}, 3, (_row, index) => {
      seen.push(index);
      return "x";
    });
    expect(seen).toEqual([3]);
  });

  it("falls back to the documented default prefix and ingest index", () => {
    expect(resolveRowId({}, 0)).toBe(`${DEFAULT_ROW_ID_PREFIX}0`);
    expect(resolveRowId({}, 12)).toBe(`${DEFAULT_ROW_ID_PREFIX}12`);
  });

  it("throws RowIdContractError when getRowId returns an invalid ID", () => {
    expect(() => resolveRowId({}, 0, () => "")).toThrow(RowIdContractError);
    expect(() => resolveRowId({}, 0, () => " spaced ")).toThrow(RowIdContractError);
    expect(() => resolveRowId({}, 0, () => 42 as unknown as string)).toThrow(
      RowIdContractError,
    );
  });

  it("throws with the offending index in the message", () => {
    try {
      resolveRowId({}, 5, () => "");
      expect.unreachable();
    } catch (error) {
      expect((error as RowIdContractError).message).toContain("index 5");
    }
  });
});
