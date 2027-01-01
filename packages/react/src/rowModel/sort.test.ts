import { expect, test } from "vitest";
import { finish, rowComparator, sortColumns, sortRows } from "./sort.js";

const sorted = (values: unknown[], locale?: string) => {
  const data = values.map((a) => ({ a }));
  const columns = sortColumns([{ id: "a", desc: false }], [{ id: "a", ...(locale && { locale }) }], data);
  const rows = Uint32Array.from(data.keys());
  const order = [...finish(sortRows(data, rows, columns)).order];
  // Edits place single rows by comparing; that has to agree with the ranks.
  expect([...rows].sort(rowComparator(data, columns))).toEqual(order);
  return order.map((row) => data[row]!.a);
};

test("accented text sorts beside the plain letters", () => {
  const names = ["An", "Ánh", "Ân", "Dũng", "Đạt", "Zung"];
  expect(sorted([...names].reverse(), "vi-VN")).toEqual(names);
});

test("words compare one by one", () => {
  const names = ["Le An", "Lê An", "Lê Văn An", "Lê Văn Ân", "Lên An"];
  expect(sorted([...names].reverse(), "vi-VN")).toEqual(names);
});

test("text without digits agrees with comparing it in pairs", () => {
  sorted(["b a", "a  b", "a b", "ab", "a", "", "a b c d e f g h", "á b"], "vi-VN");
  sorted(["b a", "a  b", "a b", "ab", "a", ""]);
});

test("text with numbers agrees with comparing it in pairs", () => {
  let seed = 7;
  const next = (to: number) => (seed = (seed * 48271) % 2147483647) % to;
  const parts = ["a", "á", "B", "b", " ", ".", "@", "_", "-", "1", "2", "10", "007", "đ", "z"];
  for (let table = 0; table < 300; table += 1) {
    const values = Array.from({ length: 2 + next(30) }, () =>
      next(8) === 0
        ? undefined
        : "x1" + Array.from({ length: next(12) }, () => parts[next(parts.length)]).join(""),
    );
    values.unshift("x1");
    sorted(values, table % 2 ? "vi-VN" : undefined);
  }
});

test("sorting in slices gives the order of sorting at once", () => {
  let seed = 3;
  const next = (to: number) => (seed = (seed * 48271) % 2147483647) % to;
  const word = () => String.fromCharCode(97 + next(26), 97 + next(26), 97 + next(26));
  const many = <T>(make: () => T) => Array.from({ length: 30_000 }, make);
  // Distinct texts, accented texts, numbers and emails, each longer than a run.
  for (const values of [
    many(word),
    many(() => `${word()}-á`),
    many(() => next(1_000_000)),
    many(() => `${word()}${next(100_000)}@x.com`),
  ]) {
    const data = values.map((a) => ({ a }));
    const columns = sortColumns([{ id: "a", desc: false }], [{ id: "a" }], data);
    const rows = Uint32Array.from(data.keys());
    let pauses = 0;
    const work = sortRows(data, rows, columns, true);
    let step = work.next();
    for (; step.done !== true; step = work.next()) pauses += 1;
    expect(pauses).toBeGreaterThan(5);
    expect(step.value.order).toEqual(finish(sortRows(data, rows, columns)).order);
  }
});
