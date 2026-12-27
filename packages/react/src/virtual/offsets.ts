/**
 * Where items start along one axis: `index * estimate` plus, in a Fenwick tree, how much the
 * items before it differ from the estimate. No object per item, and no tree until one differs.
 */
export interface Offsets {
  readonly count: number;
  readonly total: number;
  startOf: (index: number) => number;
  sizeOf: (index: number) => number;
  /** The last item that starts at or before this offset; 0 without items. */
  indexAt: (offset: number) => number;
  setSize: (index: number, size: number) => void;
}

export function createOffsets(count: number, estimate: number): Offsets {
  let tree: Float64Array | null = null;
  const deltas = new Map<number, number>();
  let extra = 0;
  const sumBefore = (index: number): number => {
    let sum = 0;
    if (tree !== null) {
      for (let at = index; at > 0; at &= at - 1) sum += tree[at]!;
    }
    return sum;
  };
  const sizeOf = (index: number) => estimate + (deltas.get(index) ?? 0);
  return {
    count,
    get total() {
      return count * estimate + extra;
    },
    startOf: (index) => index * estimate + sumBefore(index),
    sizeOf,
    indexAt: (offset) => {
      if (count === 0 || offset <= 0) return 0;
      if (tree === null) {
        return estimate > 0 ? Math.min(count - 1, Math.floor(offset / estimate)) : count - 1;
      }
      let index = 0;
      let sum = 0;
      for (let step = 2 ** Math.floor(Math.log2(count)); step >= 1; step /= 2) {
        const next = index + step;
        if (next <= count && sum + tree[next]! + next * estimate <= offset) {
          index = next;
          sum += tree[next]!;
        }
      }
      return Math.min(index, count - 1);
    },
    setSize: (index, size) => {
      if (index < 0 || index >= count) return;
      const change = size - sizeOf(index);
      if (change === 0) return;
      if (size === estimate) deltas.delete(index);
      else deltas.set(index, size - estimate);
      tree ??= new Float64Array(count + 1);
      for (let at = index + 1; at <= count; at += at & -at) tree[at]! += change;
      extra += change;
    },
  };
}

/** The items in view; null without items or without a view to show them in. */
export function visibleRange(
  offsets: Offsets,
  offset: number,
  size: number,
): { startIndex: number; endIndex: number } | null {
  if (offsets.count === 0 || size <= 0) return null;
  const from = Math.max(0, Math.min(offset, offsets.total - size));
  const startIndex = offsets.indexAt(from);
  let endIndex = startIndex;
  let end = offsets.startOf(startIndex) + offsets.sizeOf(startIndex);
  while (endIndex < offsets.count - 1 && end < from + size) {
    endIndex += 1;
    end += offsets.sizeOf(endIndex);
  }
  return { startIndex, endIndex };
}

/** The indexes to mount: the range with its overscan, and those that must stay, in order. */
export function mountedIndexes(
  range: { startIndex: number; endIndex: number },
  overscan: number,
  count: number,
  always: readonly number[],
): number[] {
  const first = Math.max(0, range.startIndex - overscan);
  const last = Math.min(count - 1, range.endIndex + overscan);
  const before: number[] = [];
  const after: number[] = [];
  for (const index of [...new Set(always)].sort((a, b) => a - b)) {
    if (index >= 0 && index < first) before.push(index);
    else if (index > last && index < count) after.push(index);
  }
  for (let index = first; index <= last; index += 1) before.push(index);
  return before.concat(after);
}
