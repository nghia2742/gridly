/** A row with the ID it resolved to. */
export interface IdRow<TData> {
  id: string;
  row: TData;
}

/** A row that stands after another one, or at the start (`null`). */
export interface PlacedRow<TData> extends IdRow<TData> {
  after: string | null;
}

export function idRows<TData>(
  rows: readonly TData[],
  getRowId: (row: TData, index: number) => string,
): IdRow<TData>[] {
  return rows.map((row, index) => ({ id: getRowId(row, index), row }));
}

/** The rows that are not anchors, each with the nearest anchor before it. */
export function placesOf<TData>(
  rows: readonly IdRow<TData>[],
  isAnchor: (id: string) => boolean,
): PlacedRow<TData>[] {
  const placed: PlacedRow<TData>[] = [];
  let after: string | null = null;
  for (const { id, row } of rows) {
    if (isAnchor(id)) after = id;
    else placed.push({ id, row, after });
  }
  return placed;
}

/** Puts rows back in their places among `rows`; at the end when the row before them is gone. */
export function placeRows<TData>(
  rows: readonly IdRow<TData>[],
  placed: readonly PlacedRow<TData>[],
): IdRow<TData>[] {
  if (placed.length === 0) return [...rows];
  const ids = new Set(rows.map((row) => row.id));
  const start: IdRow<TData>[] = [];
  const end: IdRow<TData>[] = [];
  const following = new Map<string, IdRow<TData>[]>();
  for (const { id, row, after } of placed) {
    if (after === null) start.push({ id, row });
    else if (!ids.has(after)) end.push({ id, row });
    else {
      const group = following.get(after);
      if (group === undefined) following.set(after, [{ id, row }]);
      else group.push({ id, row });
    }
  }
  return [...start, ...rows.flatMap((row) => [row, ...(following.get(row.id) ?? [])]), ...end];
}
