import type { Transaction } from "@niano/gridly-core";
import { writeCells } from "../data/writeCells.js";
import type { GridCellChange } from "./useGridForm.js";

/** Marks the step of a discard, so that its redo does not treat the returning rows as new ones. */
export const DISCARD_STEP = "discard";

/**
 * Describes a discard, from the draft `data` back to the original `base`, as one history step,
 * so that one undo brings every change back. `changes`, `addedIds` and `deletedIds` are what
 * the draft has over the original rows.
 */
export function discardStep<TData>(
  { base, data }: { base: TData[]; data: TData[] },
  {
    changes,
    addedIds,
    deletedIds,
  }: { changes: GridCellChange[]; addedIds: string[]; deletedIds: string[] },
  getRowId: (row: TData, index: number) => string,
): Transaction {
  // Where rows stand, in the words of the history: as if they were deleted on their own.
  const placesOf = (rows: TData[], ids: string[]) => {
    const source = rows.map((original, index) => ({ id: getRowId(original, index), original }));
    return writeCells(source, [], [], { remove: ids })!.transaction.deletedRows;
  };
  const insertedRows = deletedIds.length > 0 ? placesOf(base, deletedIds) : undefined;
  const deletedRows = addedIds.length > 0 ? placesOf(data, addedIds) : undefined;
  return {
    id: DISCARD_STEP,
    changes: changes.map(({ rowId, columnId, previous, next }) => ({
      address: { rowId, columnId },
      previous: next,
      next: previous,
    })),
    ...(insertedRows && { insertedRows }),
    ...(deletedRows && { deletedRows }),
  };
}
