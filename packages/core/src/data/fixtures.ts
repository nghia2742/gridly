import type { GridRow } from "../types/row.js";
import { resolveRowId } from "../types/identity.js";

export type Person = { id: string; name: string; age: number };

export function buildPersonRows(): GridRow<Person>[] {
  const source = [
    { id: "r1", name: "alpha" },
    { id: "r2", name: "beta" },
  ];
  return source.map((row, index) => ({
    id: resolveRowId(row, index, (r) => r.id),
    data: { id: row.id, name: row.name, age: 30 + index },
  }));
}
