import { useRef } from "react";
import type { GridColumnMeta } from "../components/types.js";
import { changedBetween } from "../data/rowIndex.js";
import type { RowView } from "../rowModel/view.js";
import { columnValues, summarize } from "./summarize.js";

interface Total {
  column: GridColumnMeta;
  summary: GridColumnMeta["summary"];
  value: unknown;
}

/** Whether a total over `view` may differ from the one over `before`, given the edited rows. */
function mayDiffer(
  total: Total,
  before: RowView,
  view: RowView,
  touched: readonly number[],
): boolean {
  const field = total.column.accessorKey ?? total.column.id;
  return touched.some((source) => {
    if (view.positionOfSource(source) === -1) return false;
    // A function may read any field of the row.
    if (typeof total.summary === "function") return true;
    const read = (rows: RowView) => (rows.data[source] as Record<string, unknown>)[field];
    return !Object.is(read(before), read(view));
  });
}

/**
 * The totals of the columns that have one, by column ID: a number, or what a `summary` function
 * returns. Columns with a total in `given` are left out. A total is worked out again only when
 * the rows of the view, their order or their values in that column changed.
 */
export function useTotals(
  view: RowView,
  columns: readonly GridColumnMeta[],
  given: Readonly<Record<string, unknown>> | undefined,
): ReadonlyMap<string, unknown> {
  const cache = useRef<{ view: RowView; totals: Map<string, Total> } | null>(null);
  const last = cache.current;
  const sameRows =
    last !== null && last.view.order === view.order && last.view.count === view.count;
  const touched = !sameRows
    ? null
    : last.view.data === view.data
      ? []
      : changedBetween(last.view.data, view.data);
  const totals = new Map<string, Total>();
  let data: unknown[] | undefined;
  const rows = () =>
    (data ??= Array.from({ length: view.count }, (_, position) => view.rowAt(position)));

  for (const column of columns) {
    const { summary } = column;
    if (summary === undefined || (given !== undefined && Object.hasOwn(given, column.id))) continue;
    const before = last?.totals.get(column.id);
    if (
      before !== undefined &&
      touched !== null &&
      before.column === column &&
      before.summary === summary &&
      !mayDiffer(before, last!.view, view, touched)
    ) {
      totals.set(column.id, before);
      continue;
    }
    const value =
      typeof summary === "function"
        ? (summary as (rows: unknown[]) => unknown)(rows())
        : summarize(summary, columnValues(column, rows()));
    totals.set(column.id, { column, summary, value });
  }
  cache.current = { view, totals };
  return new Map([...totals].map(([id, total]) => [id, total.value]));
}
