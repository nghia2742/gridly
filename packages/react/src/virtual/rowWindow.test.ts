import { describe, expect, it, vi } from "vitest";
import { createRowWindow, type RowWindowOptions } from "./rowWindow.js";
import { JUMP, MAX_HEIGHT } from "./scale.js";

const ROW = 35;
const VIEW = 400;

/** A scroll container as far as the row window reads one; its rows are never taller than the cap. */
function element(rows: () => number) {
  const listeners = new Map<string, (event?: object) => void>();
  let top = 0;
  const node = {
    get scrollTop() {
      return top;
    },
    set scrollTop(value: number) {
      top = Math.max(0, Math.min(value, node.scrollHeight - VIEW));
    },
    get scrollHeight() {
      return Math.min(rows() * ROW, MAX_HEIGHT);
    },
    scrollLeft: 0,
    clientHeight: VIEW,
    clientWidth: 800,
    ownerDocument: { defaultView: null },
    addEventListener: (name: string, listener: (event?: object) => void) => listeners.set(name, listener),
    removeEventListener: (name: string) => listeners.delete(name),
    fire: (name: string, event?: object) => listeners.get(name)?.(event),
    scroll: (value: number) => {
      node.scrollTop = value;
      node.fire("scroll");
    },
  };
  return node;
}

function setup(count: number) {
  let rows = count;
  const options = (): RowWindowOptions => ({
    count: rows,
    rowHeight: ROW,
    overscan: 5,
    pinned: [],
    layout: [],
    rowOf: () => undefined,
    positionOf: () => -1,
    isUnloaded: () => false,
  });
  const window = createRowWindow(VIEW, () => {});
  const node = element(() => rows);
  window.update(options());
  const attach = () => window.attach(node as unknown as HTMLElement);
  const first = () => window.compute().range!.startIndex;
  const setCount = (next: number) => {
    rows = next;
    window.update(options());
    window.compute();
    window.sync();
  };
  return { window, node, attach, first, setCount };
}

describe("a table above the height cap", () => {
  it("goes on from the same rows after it was detached, as with React's Activity", () => {
    const { node, attach, first } = setup(1_000_000);
    const detach = attach();
    node.scroll(MAX_HEIGHT / 2);
    const before = first();
    detach();
    attach();
    node.scroll(node.scrollTop + 10 * ROW);
    expect(first()).toBe(before + 10);
  });

  it("takes a far scroll by the wheel as scrolling, and one after a press as a jump", () => {
    const { node, attach, first } = setup(1_000_000);
    attach();
    node.scroll(MAX_HEIGHT / 2);
    const before = first();
    node.fire("wheel", { deltaMode: 0, deltaY: 1000 * ROW });
    node.scroll(node.scrollTop + 1000 * ROW);
    expect(first()).toBe(before + 1000);
    node.fire("pointerdown");
    node.scroll(node.scrollTop + 1000 * ROW);
    expect(first()).toBeGreaterThan(before + 3000);
  });

  it.each([
    ["pixels", 0, 100],
    ["lines", 1, 3],
    ["pages", 2, 1],
  ])("takes a scroll further than a wheel in %s explains as a jump", (_, deltaMode, deltaY) => {
    const { node, attach, first } = setup(1_000_000);
    attach();
    node.scroll(MAX_HEIGHT / 4);
    const before = first();
    node.fire("wheel", { deltaMode, deltaY });
    // The scrollbar, with no press reported.
    node.scroll(node.scrollHeight / 2);
    expect(first()).toBeGreaterThan(499_000);
    expect(first()).toBeLessThan(501_000);
    expect(before).toBeLessThan(300_000);
  });

  it.each([
    ["pixels", 0, 500],
    ["lines", 1, 30],
    ["pages", 2, 3],
  ])("counts a wheel in %s on top of what any scroll may go", (_, deltaMode, deltaY) => {
    const { node, attach, first } = setup(1_000_000);
    attach();
    node.scroll(MAX_HEIGHT / 2);
    const before = first();
    node.fire("wheel", { deltaMode, deltaY: -deltaY });
    node.scroll(node.scrollTop - (JUMP + 400));
    expect(first()).toBe(before - Math.round((JUMP + 400) / ROW));
  });

  it("adds up the turns of the wheel, and forgets old ones", () => {
    vi.useFakeTimers();
    const { node, attach, first } = setup(1_000_000);
    attach();
    node.scroll(MAX_HEIGHT / 2);
    const turn = () => node.fire("wheel", { deltaMode: 0, deltaY: 300 });
    const before = first();
    turn();
    turn();
    node.scroll(node.scrollTop + JUMP + 600);
    expect(first()).toBe(before + (JUMP + 600) / ROW);
    vi.advanceTimersByTime(600);
    const then = first();
    turn();
    node.scroll(node.scrollTop + JUMP + 600);
    expect(first()).toBeGreaterThan(then + 2 * ((JUMP + 600) / ROW) - 1);
    vi.useRealTimers();
  });

  it("moves the scrollbar to where the rows are when a filter is cleared", () => {
    const { node, attach, first, setCount } = setup(1_000_000);
    attach();
    setCount(100_000);
    node.scroll(50_000 * ROW);
    setCount(1_000_000);
    expect(first()).toBe(50_000);
    const atThumb = node.scrollTop / (node.scrollHeight - VIEW);
    expect(atThumb).toBeCloseTo(0.05, 2);
  });
});
