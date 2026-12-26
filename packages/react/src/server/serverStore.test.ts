import { afterEach, describe, expect, it, vi } from "vitest";
import { ServerStore, SPARE_ROWS } from "./serverStore.js";
import type { GridServerRequest, GridServerResult } from "./types.js";

type Row = { id: string };
type Call = GridServerRequest & {
  resolve: (result: GridServerResult<Row>) => void;
  reject: (error: unknown) => void;
};

const rowsFrom = (start: number, count: number, prefix = "r"): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: `${prefix}${start + index}` }));
const settle = async () => {
  for (let turn = 0; turn < 5; turn += 1) await Promise.resolve();
};

function setup(pageSize = 10) {
  const calls: Call[] = [];
  const getRows = (request: GridServerRequest) =>
    new Promise<GridServerResult<Row>>((resolve, reject) => {
      calls.push({ ...request, resolve, reject });
    });
  const store = new ServerStore<Row>({ getRows, getRowId: (row) => row.id }, pageSize, "a", {
    sorting: [],
    filters: [],
  });
  const answer = async (index: number, rowCount = 100, prefix?: string) => {
    const { start, end } = calls[index]!;
    calls[index]!.resolve({
      rows: rowsFrom(start, Math.min(end, rowCount) - start, prefix),
      rowCount,
    });
    await settle();
  };
  const starts = () => calls.map(({ start }) => start);
  return { store, calls, answer, starts };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ServerStore", () => {
  it("asks once for the first block, also when it is stopped and started again", async () => {
    const { store, calls, answer } = setup();
    expect(store.getView().loading).toBe(true);
    store.start();
    store.stop();
    store.start();
    await settle();
    expect(calls.map(({ start, end }) => [start, end])).toEqual([[0, 10]]);
    await answer(0);
    expect(store.getView()).toMatchObject({ rowCount: 100, loading: false, failure: null });
    expect(store.getView().ids).toHaveLength(10);
  });

  it("ignores an old answer that comes after the new one, or before it", async () => {
    for (const order of [
      [1, 0],
      [0, 1],
    ]) {
      const { store, calls, answer } = setup();
      store.start();
      await settle();
      store.setQuery("b", { sorting: [{ id: "id", desc: true }], filters: [] });
      expect(calls[0]!.signal.aborted).toBe(true);
      expect(calls[1]!.sorting).toEqual([{ id: "id", desc: true }]);
      for (const index of order) await answer(index, 100, index === 0 ? "old" : "new");
      expect(store.getView().ids[0]).toBe("new0");
      expect(store.getView().version).toBe(1);
    }
  });

  it("loads what is in view, drops what scrolled by, and never asks twice", async () => {
    vi.useFakeTimers();
    const { store, calls, answer, starts } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setRange(15, 25);
    expect(starts()).toEqual([0, 10, 20]);
    // While scrolling on, only the last place counts.
    store.setRange(40, 45);
    store.setRange(80, 85);
    expect(starts()).toHaveLength(3);
    vi.advanceTimersByTime(100);
    expect(starts()).toEqual([0, 10, 20, 80]);
    expect(calls.map(({ signal }) => signal.aborted)).toEqual([false, true, true, false]);
    store.setRange(81, 86);
    vi.advanceTimersByTime(100);
    await answer(3);
    store.setRange(80, 84);
    vi.advanceTimersByTime(100);
    expect(starts()).toHaveLength(4);
    expect(store.getView().positions).toEqual([
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      ...rowsFrom(80, 10).map((_, i) => 80 + i),
    ]);
  });

  it("reports a failure once, keeps the other rows, and loads again on retry only", async () => {
    vi.useFakeTimers();
    const { store, calls, answer, starts } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setRange(10, 15);
    const error = new Error("offline");
    calls[1]!.reject(error);
    await settle();
    expect(store.getView().failure).toEqual({ error });
    expect(store.getView().loading).toBe(false);
    expect(store.getView().ids).toHaveLength(10);
    store.setRange(11, 16);
    vi.advanceTimersByTime(200);
    expect(starts()).toHaveLength(2);
    store.retry();
    expect(store.getView().failure).toBeNull();
    expect(starts()).toEqual([0, 10, 10]);
    await answer(2);
    expect(store.getView().ids).toHaveLength(20);
  });

  it("treats a throw and a wrong result as a failure", async () => {
    const { store, calls } = setup();
    store.start();
    await settle();
    calls[0]!.resolve({ rows: [], rowCount: NaN });
    await settle();
    expect(String((store.getView().failure as { error: unknown }).error)).toContain("rowCount");
    store.options = {
      ...store.options,
      getRows: () => {
        throw new Error("sync");
      },
    };
    store.retry();
    await settle();
    expect(store.getView().failure).toEqual({ error: new Error("sync") });
  });

  it("refreshes what is in view, keeps the old rows until then, and forgets the rest", async () => {
    vi.useFakeTimers();
    const { store, answer, starts } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setRange(10, 25);
    await answer(1);
    await answer(2);
    store.refresh();
    expect(starts().slice(3)).toEqual([10, 20]);
    await answer(3, 100, "new");
    expect(store.getView().ids).toHaveLength(30);
    expect(store.getView().ids).not.toContain("new10");
    await answer(4, 100, "new");
    expect(store.getView().ids).toEqual(rowsFrom(10, 20, "new").map(({ id }) => id));
    expect(store.getView().version).toBe(0);
  });

  it("holds a refresh back while asked to", async () => {
    const { store, answer } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setHeld(true);
    store.refresh();
    await answer(1, 100, "new");
    expect(store.getView().ids[0]).toBe("r0");
    store.setHeld(false);
    expect(store.getView().ids[0]).toBe("new0");
  });

  it("follows a row count that shrinks below the rows in view", async () => {
    vi.useFakeTimers();
    const { store, answer, starts } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setRange(90, 100);
    await answer(1);
    store.refresh();
    await answer(2, 5);
    // Block 9 is gone, so the last block there is takes its place.
    expect(starts()).toEqual([0, 90, 90, 0]);
    await answer(3, 5);
    expect(store.getView()).toMatchObject({ rowCount: 5, loading: false });
    expect(store.getView().positions).toEqual([0, 1, 2, 3, 4]);
  });

  it("forgets blocks out of view when rows came or went meanwhile", async () => {
    const { store, answer } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setRange(50, 55);
    await answer(1, 101);
    expect(store.getView().rowCount).toBe(101);
    expect(store.getView().positions[0]).toBe(50);
  });

  it("loads the blocks in view again when the row count moved, and keeps the old rows until then", async () => {
    const { store, answer, starts } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setRange(5, 15);
    // One row left the first block, so its last place now belongs to another row.
    await answer(1, 99, "new");
    expect(starts()).toEqual([0, 10, 0]);
    expect(store.getView().ids).toEqual(rowsFrom(0, 10).map(({ id }) => id));
    expect(store.getView().rowCount).toBe(100);
    await answer(2, 99, "new");
    expect(store.getView().ids).toEqual(rowsFrom(0, 20, "new").map(({ id }) => id));
    expect(store.getView()).toMatchObject({ rowCount: 99, loading: false });
  });

  it("does not load forever while the row count moves with every answer", async () => {
    const { store, answer, calls } = setup();
    store.start();
    await settle();
    await answer(0);
    store.setRange(5, 15);
    let asked = 1;
    for (; asked < calls.length && asked < 50; asked += 1) await answer(asked, 100 + asked);
    expect(asked).toBeLessThan(10);
    expect(store.getView()).toMatchObject({ loading: false, rowCount: 100 + asked - 1 });
    expect(store.getView().ids).toHaveLength(20);
  });

  it("shows a row once when two blocks have it, without asking forever", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const { store, calls, answer } = setup(2);
    store.start();
    await settle();
    await answer(0, 4);
    store.setRange(0, 4);
    calls[1]!.resolve({ rows: [{ id: "r1" }, { id: "r3" }], rowCount: 4 });
    await settle();
    expect(store.getView().positions).toEqual([0, 2, 3]);
    expect(store.getView().ids).toEqual(["r0", "r1", "r3"]);
    expect(report).toHaveBeenCalledWith(expect.stringContaining("at two places"));
    expect(calls).toHaveLength(2);
  });

  describe("with many rows loaded", () => {
    const PAGE = 1000;
    const spare = SPARE_ROWS / PAGE;
    /** Blocks that are loaded. */
    const loaded = (store: ServerStore<Row>) => [
      ...new Set(store.getView().positions.map((position) => Math.floor(position / PAGE))),
    ];
    async function visit(blocks: number[], setUp?: (store: ServerStore<Row>) => void) {
      vi.useFakeTimers();
      const { store, calls, answer } = setup(PAGE);
      setUp?.(store);
      store.start();
      await settle();
      await answer(0, 100_000);
      for (const block of blocks) {
        const asked = calls.length;
        store.setRange(block * PAGE, block * PAGE + 20);
        vi.advanceTimersByTime(100);
        if (calls.length > asked) await answer(asked, 100_000);
      }
      return { store, calls };
    }
    const upTo = (last: number) => Array.from({ length: last }, (_, index) => index + 1);

    it("drops those that were in view the longest time ago, and loads them again", async () => {
      const { store, calls } = await visit([1, 2, 3, 0, 4, 5, 6, 7]);
      expect(loaded(store)).toEqual([0, 3, 4, 5, 6, 7]);
      expect(loaded(store)).toHaveLength(spare + 1);
      const asked = calls.length;
      store.setRange(1000, 1020);
      expect(calls.slice(asked).map(({ start }) => start)).toEqual([1000]);
      expect(store.getView().rowCount).toBe(100_000);
    });

    it("keeps the blocks the grid needs, and all between the ends of a range", async () => {
      const { store } = await visit(upTo(30), (store) =>
        store.setKeeper(() => ({ has: (id) => id === "r1500", ranges: [["r7010", "r4990"]] })),
      );
      expect(loaded(store)).toEqual([1, 4, 5, 6, 7, 25, 26, 27, 28, 29, 30]);
    });
  });

  it("aborts everything when it stops", async () => {
    const { store, calls, answer } = setup();
    store.start();
    await settle();
    store.stop();
    expect(calls[0]!.signal.aborted).toBe(true);
    await answer(0);
    expect(store.getView().rowCount).toBeNull();
  });
});
