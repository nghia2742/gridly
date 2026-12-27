/**
 * The order with some rows moved: `removed` are taken out, and `added`, sorted by `compare`,
 * are put where they belong among the rest.
 */
export function moveRows(
  order: Uint32Array,
  length: number,
  removed: readonly number[],
  added: number[],
  compare: (a: number, b: number) => number,
): Uint32Array {
  const gone = new Uint8Array(length);
  for (const row of removed) gone[row] = 1;
  const kept = new Uint32Array(order.length);
  let count = 0;
  for (let index = 0; index < order.length; index += 1) {
    const row = order[index]!;
    if (gone[row] === 0) kept[count++] = row;
  }
  added.sort(compare);
  const result = new Uint32Array(count + added.length);
  let from = 0;
  let at = 0;
  for (const row of added) {
    let low = from;
    let high = count;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (compare(kept[middle]!, row) < 0) low = middle + 1;
      else high = middle;
    }
    result.set(kept.subarray(from, low), at);
    at += low - from;
    from = low;
    result[at++] = row;
  }
  result.set(kept.subarray(from, count), at);
  return result;
}

/** Whether a sorted list of places holds one. */
export function holdsRow(rows: Uint32Array, row: number): boolean {
  let low = 0;
  let high = rows.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const found = rows[middle]!;
    if (found === row) return true;
    if (found < row) low = middle + 1;
    else high = middle - 1;
  }
  return false;
}
