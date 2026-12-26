import type { Adapter, GridlyAdapter } from "./adapters/types.js";
import { typeInto, query, type Setup } from "./adapters/types.js";
import { columnId, isNumberColumn, type Row } from "./data.js";
import { frame, measure, sleep, waitFor, watchLongTasks, type Sample } from "./measure.js";

const SCROLL_MS = 3000;
const FILTER_TEXT = "ab";

export type ScrollSample = {
  fps: number;
  framesOver20: number;
  longTasks: number;
  longestTask: number;
  tbt: number;
  /** Frames painted with part of the viewport empty. */
  blankFrames: number;
};

function assert(ok: boolean, message: string): asserts ok {
  if (!ok) throw new Error(`check failed: ${message}`);
}

/** The `window.bench` interface. Every operation checks the text it should have produced. */
export function createOps(adapter: Adapter | GridlyAdapter, setup: Setup, render: () => void) {
  const { rows } = setup;
  const gridly = adapter as GridlyAdapter;
  const value = (row: Row, column: number) => String(row[columnId(column)]);
  const text = (row: number, column: number) => adapter.cell(row, column)?.textContent ?? null;
  const shows = (expected: Row[], column = 0) =>
    expected.every((row, index) => text(index, column) === value(row, column));
  const check = (expected: Row[], column: number, what: string) =>
    assert(
      shows(expected, column),
      `${what}: shows ${expected.map((_, index) => text(index, column))}, ` +
        `expected ${expected.map((row) => value(row, column))}`,
    );
  const compare = (column: number) => (a: Row, b: Row) => {
    const [x, y] = [a[columnId(column)]!, b[columnId(column)]!];
    return x < y ? -1 : x > y ? 1 : 0;
  };
  const visibleInViewport = (row: number) => {
    const cell = adapter.cell(row, 0);
    if (!cell) return false;
    const box = cell.getBoundingClientRect();
    const view = adapter.scroller().getBoundingClientRect();
    return box.bottom > view.top && box.top < view.bottom;
  };

  /** Whether part of the viewport has no row, or no cell, with text. */
  function blank(axis: "x" | "y") {
    const scroller = adapter.scroller();
    const view = scroller.getBoundingClientRect();
    const elements = adapter.rowElements();
    const covered = (boxes: DOMRect[], from: number, to: number, step: number) => {
      const start = axis === "y" ? "top" : "left";
      const end = axis === "y" ? "bottom" : "right";
      for (let at = from; at < to; at += step) {
        if (!boxes.some((box) => box[start] <= at && box[end] >= at)) return false;
      }
      return true;
    };
    if (axis === "y") {
      const boxes = elements
        .filter((element) => element.textContent)
        .map((element) => element.getBoundingClientRect());
      const bottom = view.top + scroller.clientHeight - 2;
      return !covered(boxes, adapter.bodyTop() + 2, bottom, 17);
    }
    const top = adapter.bodyTop();
    const boxes = elements
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return box.bottom > top + 2 && box.top <= top + 2;
      })
      .flatMap((element) => [...element.querySelectorAll<HTMLElement>("td, .ag-cell")])
      .filter((cell) => cell.textContent)
      .map((cell) => cell.getBoundingClientRect());
    return !covered(boxes, view.left + 2, view.left + scroller.clientWidth - 2, 40);
  }

  async function scroll(axis: "x" | "y"): Promise<ScrollSample> {
    const scroller = adapter.scroller();
    const property = axis === "y" ? "scrollTop" : "scrollLeft";
    const max =
      axis === "y"
        ? scroller.scrollHeight - scroller.clientHeight
        : scroller.scrollWidth - scroller.clientWidth;
    let step = axis === "y" ? 300 : 100;
    const longTasks = watchLongTasks();
    await sleep();
    const started = await frame();
    let previous = started;
    let [frames, framesOver20, blankFrames, position] = [0, 0, 0, 0];
    while (previous - started < SCROLL_MS) {
      // Scrolled between frames, as input is: the scroll event then comes before the paint.
      await sleep();
      position += step;
      if (position >= max || position <= 0) step = -step;
      scroller[property] = position;
      const now = await frame();
      frames++;
      if (now - previous > 20) framesOver20++;
      previous = now;
      // After the paint of that frame: what the user saw.
      await sleep();
      if (blank(axis)) blankFrames++;
    }
    const { count, longestTask, tbt } = await longTasks(started);
    assert(scroller[property] > 0, "the grid did not scroll");
    const fps = (frames * 1000) / (previous - started);
    return { fps, framesOver20, longTasks: count, longestTask, tbt, blankFrames };
  }

  /** Opens, types and commits, as one edit. Returns the time from commit to DOM. */
  async function edit(row: number, column: number, next: string) {
    await adapter.openEditor(row, column, next);
    const started = performance.now();
    adapter.commitEdit();
    await waitFor(() => text(row, column) === next, `cell ${row},${column} shows ${next}`);
    return performance.now() - started;
  }

  const pasted = (row: number, column: number) =>
    isNumberColumn(column) ? String(row * 10 + column) : `p${row}x${column}`;
  const block = (count: number) =>
    Array.from({ length: count }, (_, row) =>
      Array.from({ length: 5 }, (_, column) => pasted(row, column)).join("\t"),
    ).join("\n");
  /**
   * Scrolls in steps: in a table past the browser's height limit one far jump of the scroll
   * position is a drag of the scrollbar, which moves in proportion and not by pixels.
   */
  async function scrollNear(top: number) {
    const scroller = adapter.scroller();
    while (Math.abs(scroller.scrollTop - top) > 10_000) {
      scroller.scrollTop += Math.sign(top - scroller.scrollTop) * 10_000;
      await frame();
    }
    scroller.scrollTop = top;
  }
  /** The corners of the pasted block; the far end needs a scroll. */
  async function checkPaste(count: number, expected: (row: number, column: number) => string) {
    for (const row of [0, count - 1]) {
      await scrollNear(row * 35);
      await waitFor(() => adapter.cell(row, 4) !== null, `row ${row} mounted`);
      for (const column of [0, 1, 4]) {
        assert(text(row, column) === expected(row, column), `cell ${row},${column} after paste`);
      }
    }
    await scrollNear(0);
  }
  async function paste(cells: number) {
    const count = cells / 5;
    assert(count <= rows.length, "not enough rows to paste into");
    const tsv = block(count);
    await gridly.focusCell(0, 0);
    const sample = await measure(
      () => gridly.paste(tsv),
      () => text(0, 0) === pasted(0, 0) && text(10, 4) === pasted(10, 4),
      "pasted cells show",
    );
    await checkPaste(count, pasted);
    return sample;
  }

  return {
    ready: true,
    async mount(): Promise<Sample> {
      const sample = await measure(
        render,
        () => shows(rows.slice(0, 1)),
        "first row shows",
        120_000,
      );
      check(rows.slice(0, 5), 0, "mount");
      check(rows.slice(0, 5), 1, "mount");
      return sample;
    },
    async sort(column: number) {
      const expected = [...rows].sort(compare(column)).slice(0, 5);
      assert(!shows(expected.slice(0, 1), column), "rows were already in order");
      const sample = await measure(
        () => adapter.sort(column),
        () => shows(expected.slice(0, 1), column),
        "sorted first row",
      );
      check(expected, column, "sort");
      return sample;
    },
    async filter(column = 0, needle = FILTER_TEXT) {
      const matching = rows.filter((row) => value(row, column).includes(needle));
      const sample = await measure(
        () => adapter.filter(column, needle),
        () => adapter.rowCount() === matching.length && shows(matching.slice(0, 1), column),
        `filtered to ${matching.length} rows`,
      );
      check(matching.slice(0, 5), column, "filter");
      return sample;
    },
    async clearFilter() {
      return measure(
        () => adapter.clearFilter(),
        () => adapter.rowCount() === rows.length && shows(rows.slice(0, 1)),
        "filter cleared",
      );
    },
    async editCell(row: number, column: number, next: string) {
      await adapter.openEditor(row, column, next);
      const sample = await measure(
        () => adapter.commitEdit(),
        () => text(row, column) === next,
        "edited cell shows",
      );
      assert(text(row, column) === next, "edited cell");
      return sample;
    },
    /** `ms`: a whole edit on average; `domMs`: from commit to DOM on average. */
    async editMany(count: number): Promise<Sample> {
      const longTasks = watchLongTasks();
      await sleep();
      const started = performance.now();
      const last = new Map<string, [number, number, string]>();
      let commits = 0;
      for (let index = 0; index < count; index++) {
        const row = index % 15;
        const column = 2 * (Math.floor(index / 15) % 3);
        commits += await edit(row, column, `e${index}`);
        last.set(`${row},${column}`, [row, column, `e${index}`]);
      }
      const total = performance.now() - started;
      await frame();
      await frame();
      for (const [row, column, next] of last.values()) {
        assert(text(row, column) === next, `cell ${row},${column} after many edits`);
      }
      const { longestTask, tbt } = await longTasks(started);
      return { ms: total / count, domMs: commits / count, longestTask, tbt };
    },
    scrollVertical: () => scroll("y"),
    scrollHorizontal: () => scroll("x"),
    scrollTo(row: number) {
      adapter.scroller().scrollTop = row * 35;
    },
    async jumpToLastRow() {
      const last = rows.length - 1;
      const sample = await measure(
        () => adapter.jumpToRow(last),
        () => text(last, 0) === value(rows[last]!, 0) && visibleInViewport(last),
        "true last row in view",
        10_000,
      );
      return sample;
    },
    getCellText: text,

    // Gridly only from here on.
    paste,
    async undo(cells = 5000) {
      await paste(cells);
      await gridly.focusCell(0, 0);
      const sample = await measure(
        () => gridly.press("z"),
        () => text(0, 0) === value(rows[0]!, 0),
        "paste undone",
      );
      await checkPaste(cells / 5, (row, column) => value(rows[row]!, column));
      return sample;
    },
    async selectAll() {
      await gridly.focusCell(0, 0);
      return measure(
        () => gridly.press("a"),
        () => adapter.cell(5, 3)?.getAttribute("aria-selected") === "true",
        "cells selected",
      );
    },
    async find() {
      // The last row's first value: the whole table is searched to find it.
      const needle = value(rows.at(-1)!, 0);
      let matches = 0;
      for (const row of rows) {
        for (let column = 0; column < setup.columns; column++) {
          if (value(row, column).toLowerCase().includes(needle)) matches++;
        }
      }
      await gridly.focusCell(0, 0);
      gridly.press("f");
      const input = () => query<HTMLInputElement>(".gridly-find-field input");
      await waitFor(() => input() !== null, "find bar opened");
      const expected = new RegExp(`(^| of )${matches}( match|$)`);
      const sample = await measure(
        () => typeInto(input()!, needle),
        () => expected.test(query(".gridly-find-status")?.textContent ?? ""),
        `${matches} matches reported`,
      );
      return sample;
    },
  };
}
