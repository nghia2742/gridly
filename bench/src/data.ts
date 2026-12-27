export type Row = { id: string; [column: string]: string | number };

export const ROW_HEIGHT = 35;
export const COLUMN_WIDTH = 160;

/** Even columns hold text, odd ones numbers. */
export const isNumberColumn = (column: number) => column % 2 === 1;
export const columnId = (column: number) => `c${column}`;

/** mulberry32: a small seeded generator, so every page gets the same rows. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Text is 8 lowercase letters: every collation the grids might use (code points, locale,
 * alphanumeric) sorts it the same way, so one expected order holds for all of them.
 */
export function createRows(count: number, columns: number): Row[] {
  const next = random(20260101);
  const rows = new Array<Row>(count);
  for (let index = 0; index < count; index++) {
    const row: Row = { id: `row-${index}` };
    for (let column = 0; column < columns; column++) {
      if (isNumberColumn(column)) row[columnId(column)] = Math.floor(next() * 1_000_000_000);
      else {
        let text = "";
        for (let letter = 0; letter < 8; letter++) text += String.fromCharCode(97 + next() * 26);
        row[columnId(column)] = text;
      }
    }
    rows[index] = row;
  }
  return rows;
}
