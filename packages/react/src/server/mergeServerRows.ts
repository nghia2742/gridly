import type { GridColumnMeta } from "../components/types.js";
import { toCoreColumns } from "../data/writeCells.js";

export interface ServerDraft<TData> {
  /** The original rows. */
  base: TData[];
  /** The rows with every edit applied. */
  data: TData[];
}

type Fields = Record<string, unknown>;

/**
 * Takes over the rows the server sent and keeps the draft:
 *
 * - A row without edits becomes the server's row, or leaves when it is not loaded any more.
 * - An edited row stays, loaded or not. Its other cells become the server's. An edited cell
 *   keeps its draft value and its original value, the one the user saw: an undo then gives a
 *   cell without a change, never one that would write an old value over the server's.
 * - Added and deleted rows stay as they are.
 *
 * Returns null when nothing changes.
 */
export function mergeServerRows<TData>(
  { base, data }: ServerDraft<TData>,
  loaded: readonly TData[],
  columns: readonly GridColumnMeta[],
  getRowId: (row: TData, index: number) => string,
): ServerDraft<TData> | null {
  const fields = toCoreColumns(columns).map(({ id, accessorKey, equals }) => ({
    field: accessorKey ?? id,
    equals: equals ?? Object.is,
  }));
  const originals = new Map(base.map((row, index) => [getRowId(row, index), row]));
  const drafts = new Map(data.map((row, index) => [getRowId(row, index), row]));
  const editsOf = (original: TData, draft: TData) =>
    original === draft
      ? []
      : fields.filter(
          ({ field, equals }) => !equals((original as Fields)[field], (draft as Fields)[field]),
        );

  const nextBase: TData[] = [];
  const nextData: TData[] = [];
  const seen = new Set<string>();
  for (const [index, row] of loaded.entries()) {
    const id = getRowId(row, index);
    seen.add(id);
    const original = originals.get(id);
    const draft = drafts.get(id);
    if (original === undefined) {
      nextBase.push(row);
      nextData.push(draft ?? row);
    } else if (draft === undefined) {
      nextBase.push(original);
    } else {
      // Where the server got the same value meanwhile, there is nothing left to change.
      const edits = editsOf(original, draft).filter(
        ({ field, equals }) => !equals((row as Fields)[field], (draft as Fields)[field]),
      );
      if (edits.length === 0) {
        nextBase.push(row);
        nextData.push(row);
        continue;
      }
      const withValuesOf = (source: TData) =>
        reuse(source, {
          ...row,
          ...Object.fromEntries(edits.map(({ field }) => [field, (source as Fields)[field]])),
        });
      nextBase.push(withValuesOf(original));
      nextData.push(withValuesOf(draft));
    }
  }
  const added: TData[] = [];
  for (const [id, original] of originals) {
    if (seen.has(id)) continue;
    const draft = drafts.get(id);
    if (draft === undefined) nextBase.push(original);
    else if (editsOf(original, draft).length > 0) {
      nextBase.push(original);
      nextData.push(draft);
    }
  }
  for (const [id, draft] of drafts) {
    if (!originals.has(id) && !seen.has(id)) added.push(draft);
  }
  for (const row of added) nextData.push(row);

  if (sameRows(base, nextBase) && sameRows(data, nextData)) return null;
  // One array for both says that there is no draft, which saves comparing them.
  return { base: nextBase, data: sameRows(nextBase, nextData) ? nextBase : nextData };
}

/** The old object when the new one says the same, so nothing that shows it has to update. */
function reuse<TData>(before: TData, after: TData): TData {
  const a = before as Fields;
  const b = after as Fields;
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((key) => Object.is(a[key], b[key]))
    ? before
    : after;
}

function sameRows<TData>(a: readonly TData[], b: readonly TData[]): boolean {
  return a === b || (a.length === b.length && a.every((row, index) => row === b[index]));
}
