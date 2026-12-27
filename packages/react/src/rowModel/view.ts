import type { RowIndex } from "../data/rowIndex.js";

/** The rows shown, by position, without an object per row. */
export interface RowView<TData = unknown> {
  readonly count: number;
  /** The array the rows are in. */
  readonly data: readonly TData[];
  /** Places in `data` in the order shown; null for all rows in the order of the data. */
  readonly order: Uint32Array | null;
  /** Where the view starts in `order`, or in `data` without one. */
  readonly from: number;
  /** Place in `data` of the row at a position; -1 outside the view. */
  sourceIndexAt: (position: number) => number;
  idAt: (position: number) => string | undefined;
  rowAt: (position: number) => TData | undefined;
  /** -1 when the row is not in the view. */
  positionOf: (id: string) => number;
  /** The same for the place of a row in `data`. */
  positionOfSource: (sourceIndex: number) => number;
  /** Says that the row is likely to be asked for by its ID. */
  note: (position: number) => void;
}

/** Positions by place in `data`, from 1; made when first asked for. */
const inverses = new WeakMap<Uint32Array, Uint32Array>();

function inverseOf(order: Uint32Array, length: number): Uint32Array {
  let inverse = inverses.get(order);
  if (inverse === undefined) {
    inverse = new Uint32Array(length);
    for (let index = 0; index < order.length; index += 1) inverse[order[index]!] = index + 1;
    inverses.set(order, inverse);
  }
  return inverse;
}

/**
 * The rows of `index` in `order`, or all of them in the order of the data when it is null; `from`
 * and `to` cut out one page.
 */
export function rowView<TData>(
  index: RowIndex<TData>,
  order: Uint32Array | null,
  from = 0,
  to = order?.length ?? index.count,
): RowView<TData> {
  const count = to - from;
  const sourceIndexAt = (position: number) => {
    if (position < 0 || position >= count || !Number.isInteger(position)) return -1;
    return order === null ? from + position : order[from + position]!;
  };
  const positionOfSource = (source: number) => {
    if (source < 0 || source >= index.count) return -1;
    const at = order === null ? source : (inverseOf(order, index.count)[source] ?? 0) - 1;
    return at >= from && at < to ? at - from : -1;
  };
  return {
    count,
    data: index.data,
    order,
    from,
    sourceIndexAt,
    positionOfSource,
    idAt: (position) => {
      const source = sourceIndexAt(position);
      return source === -1 ? undefined : index.idAt(source);
    },
    rowAt: (position) => {
      const source = sourceIndexAt(position);
      return source === -1 ? undefined : index.rowAt(source);
    },
    positionOf: (id) => positionOfSource(index.indexOf(id)),
    note: (position) => index.note(sourceIndexAt(position)),
  };
}

/** The IDs of the rows of a view, in order. Reads every one. */
export function viewIds(view: RowView): string[] {
  return Array.from({ length: view.count }, (_, position) => view.idAt(position)!);
}

/** The ID of the row shown first among these, if one is shown. */
export function firstShown(view: RowView, ids: Iterable<string>): string | undefined {
  let first = Infinity;
  for (const id of ids) {
    const position = view.positionOf(id);
    if (position !== -1 && position < first) first = position;
  }
  return view.idAt(first);
}

/** These rows that are in the view, in the order of the view. */
export function shownOf(view: RowView, ids: Iterable<string>): string[] {
  const found: { id: string; position: number }[] = [];
  for (const id of ids) {
    const position = view.positionOf(id);
    if (position !== -1) found.push({ id, position });
  }
  return found.sort((a, b) => a.position - b.position).map(({ id }) => id);
}
