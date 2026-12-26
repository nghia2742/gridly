import { describe, expect, it } from "vitest";
import { createRowWindow, type RowWindowOptions } from "./rowWindow.js";
import { MAX_HEIGHT } from "./scale.js";

const ROW = 35;
const VIEW = 400;

/** A scroll container as far as the row window reads one; its rows are never taller than the cap. */
function element(rows: () => number) {
  const listeners = new Map<string, () => void>();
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
    addEventListener: (name: string, listener: () => void) => listeners.set(name, listener),
    removeEventListener: (name: string) => listeners.delete(name),
    fire: (name: string) => listeners.get(name)?.(),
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
    node.fire("wheel");
    node.scroll(node.scrollTop + 1000 * ROW);
    expect(first()).toBe(before + 1000);
    node.fire("pointerdown");
    node.scroll(node.scrollTop + 1000 * ROW);
    expect(first()).toBeGreaterThan(before + 3000);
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
