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

/** What column 0 holds: the letters of the other text columns, unless a sort asks for these. */
export type Kind = "email" | "name";

const FIRST = ["an", "binh", "chi", "dung", "hoa", "khanh", "linh", "maya", "minh", "noah"];
const LAST = ["chen", "diaz", "ho", "khan", "le", "nguyen", "okafor", "pham", "silva", "tran"];
const SYLLABLES = (
  "An Ân Ánh Bảo Bích Châu Chí Cường Dạ Diệu Dung Dũng Duy Đan Đạt Điền Đức Gia Giang Hà Hải Hân " +
  "Hiền Hiếu Hoà Hoàng Huệ Hùng Hương Khải Khánh Khôi Kiên Lâm Lan Lệ Linh Lộc Long Mai Mẫn Minh " +
  "My Nam Nga Ngân Ngọc Nhã Nhi Như Oanh Phát Phúc Quân Quế Sơn Tâm Thảo Thắng Thư Trí Trúc Tú Uyên"
).split(" ");

/**
 * Emails like `maya.chen0000123@example.com`, and Vietnamese names that hardly repeat. Both sort
 * the same at the top by code points and by locale: the numbers are padded, and five names start
 * with "A ".
 */
function valueOf(kind: Kind, index: number, count: number, next: () => number): string {
  const pick = (list: string[]) => list[Math.floor(next() * list.length)]!;
  if (kind === "email")
    return `${pick(FIRST)}.${pick(LAST)}${String(index).padStart(7, "0")}@example.com`;
  const step = Math.floor(count / 5);
  if (index % step === step - 1) return `A ${String(count - index).padStart(7, "0")}`;
  return `${pick(SYLLABLES)} ${pick(SYLLABLES)} ${pick(SYLLABLES)} ${pick(SYLLABLES)}`;
}

/**
 * Text is 8 lowercase letters: every collation the grids might use (code points, locale,
 * alphanumeric) sorts it the same way, so one expected order holds for all of them.
 */
export function createRows(count: number, columns: number, kind?: Kind): Row[] {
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
    if (kind) row[columnId(0)] = valueOf(kind, index, count, next);
    rows[index] = row;
  }
  return rows;
}
