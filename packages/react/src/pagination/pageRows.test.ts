import { describe, expect, it } from "vitest";
import { pageBounds } from "./pageRows.js";

describe("pageBounds", () => {
  it("gives the rows of a page, also of a last page that is not full", () => {
    expect(pageBounds({ pageIndex: 1, pageSize: 50 }, 120)).toEqual({
      pageIndex: 1,
      pageSize: 50,
      pageCount: 3,
      start: 50,
      end: 100,
    });
    expect(pageBounds({ pageIndex: 2, pageSize: 50 }, 120)).toMatchObject({ start: 100, end: 120 });
  });

  it("falls back to the last page when the wanted one does not exist", () => {
    expect(pageBounds({ pageIndex: 9, pageSize: 50 }, 100)).toMatchObject({
      pageIndex: 1,
      pageCount: 2,
    });
    expect(pageBounds({ pageIndex: 3, pageSize: 50 }, 0)).toMatchObject({
      pageIndex: 0,
      pageCount: 1,
      start: 0,
      end: 0,
    });
  });

  it("survives numbers that are no page", () => {
    expect(pageBounds({ pageIndex: -1, pageSize: 0 }, 3)).toMatchObject({
      pageIndex: 0,
      pageSize: 1,
    });
    expect(pageBounds({ pageIndex: NaN, pageSize: NaN }, 3)).toMatchObject({
      pageIndex: 0,
      pageSize: 1,
    });
  });
});
