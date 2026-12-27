export type { CellAddress, RowId, ColumnId, GetRowId } from "./types/identity.js";
export {
  cellAddress,
  isSameCell,
  isValidRowId,
  isValidColumnId,
  resolveRowId,
  RowIdContractError,
  DEFAULT_ROW_ID_PREFIX,
} from "./types/identity.js";
export type { GridColumnMeta, GridColumn } from "./types/column.js";
export type { GridRow } from "./types/row.js";
export type {
  UpdateRejectReason,
  RejectedUpdate,
  UpdatedRows,
  UpdateResult,
} from "./data/update.js";
export { updateCell, updateRowData, updateRowFields } from "./data/update.js";
export type {
  BatchCellEdit,
  BatchEditError,
  RejectedBatch,
  AppliedBatch,
  BatchResult,
} from "./data/batch.js";
export { applyBatch } from "./data/batch.js";
export type { EditsRejectReason, EditsResult, GridEdits, RowInsertion } from "./data/rowEdits.js";
export { applyEdits } from "./data/rowEdits.js";
export type { CellChange, RowPlacement, Transaction } from "./data/transaction.js";
export { invertTransaction, applyTransaction } from "./data/transaction.js";
export type { HistoryStep } from "./history/history.js";
export { TransactionHistory } from "./history/history.js";
export type { HistoryDirection, ReplayResult } from "./history/replay.js";
export { replayHistory } from "./history/replay.js";
export type { TsvDocument } from "./clipboard/tsv.js";
export { parseTsv, serializeTsv } from "./clipboard/tsv.js";
export type { CsvDocument } from "./clipboard/csv.js";
export { parseCsv, serializeCsv } from "./clipboard/csv.js";
export type { RangeBounds } from "./selection/range.js";
export { rangeBounds, rangeAddresses, rangeContains } from "./selection/range.js";
export type { CellPosition } from "./selection/fill.js";
export { fillSourceCell, fillTarget } from "./selection/fill.js";
export { diffRows, createRowDiff } from "./data/diff.js";
export type { DataResult, RowLookup } from "./data/dataEdits.js";
export { applyDataEdits, applyDataTransaction } from "./data/dataEdits.js";
export type { ReplayDataResult } from "./history/replay.js";
export { replayData } from "./history/replay.js";
