import { act } from "@testing-library/react";
import type { GridColumnDef } from "../components/types.js";
import { conditionTest, isFilterCondition } from "../filter/condition.js";
import type { GridServerRequest, GridServerResult } from "../server/types.js";

export type Item = { id: string; name: string; qty: number; kind: string };

export const itemColumns: GridColumnDef<Item>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "qty", header: "Qty", editable: true, filterable: true },
  { id: "kind", header: "Kind", filterable: true },
];

export const makeItems = (count: number): Item[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `r${index}`,
    name: `Item ${index}`,
    qty: index,
    kind: index % 2 === 0 ? "even" : "odd",
  }));

/** One call of `getRows`, answered by the test when it wants to. */
export interface OpenRequest extends GridServerRequest {
  answer: (change?: Partial<GridServerResult<Item>>) => Promise<void>;
  fail: (error?: unknown) => Promise<void>;
}

/** A server whose rows can change, and that answers at once or in any order the test picks. */
export function fakeServer(count: number, { manual = false } = {}) {
  const server = {
    rows: makeItems(count),
    calls: [] as OpenRequest[],
    manual,
    /** Answers the next automatic requests with an error. */
    broken: false,
    query: ({ start, end, sorting, filters }: GridServerRequest): GridServerResult<Item> => {
      const found = server.rows.filter((row) =>
        filters.every(({ id, value }) => {
          const cell = row[id as keyof Item];
          return isFilterCondition(value)
            ? conditionTest(value)(cell)
            : String(cell).toLowerCase().includes(String(value).toLowerCase());
        }),
      );
      for (const { id, desc } of [...sorting].reverse()) {
        const key = id as keyof Item;
        found.sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0) * (desc ? -1 : 1));
      }
      return { rows: found.slice(start, end).map((row) => ({ ...row })), rowCount: found.length };
    },
    getRows: (request: GridServerRequest) =>
      new Promise<GridServerResult<Item>>((resolve, reject) => {
        // Read when the request comes in, as a database would.
        const result = server.broken ? null : server.query(request);
        const settle = (run: () => void) => act(async () => run());
        server.calls.push({
          ...request,
          answer: (change) =>
            settle(() => resolve({ ...(result ?? server.query(request)), ...change })),
          fail: (error = new Error("offline")) => settle(() => reject(error)),
        });
        if (server.manual) return;
        if (result === null) reject(new Error("offline"));
        else resolve(result);
      }),
    /** The ranges asked for so far. */
    ranges: () => server.calls.map(({ start, end }) => [start, end]),
  };
  return server;
}
