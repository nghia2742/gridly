import { useState } from "react";
import type { CellAddress } from "@niano/gridly-core";
import type { GridLabels } from "../labels.js";

export interface PasteReport {
  /** The cells a value went into. */
  cells: CellAddress[];
  /** The rows as the paste left them; while they stand, it is the last edit. */
  data: readonly unknown[] | null;
  droppedRows: number;
  droppedColumns: number;
  readOnlyCells: number;
  /** What else there is to say, such as a header row that was left out. */
  notes: string[];
}

/** What a paste did, shown only when it left errors or lost a part of the block. */
export function PasteBar({
  report,
  errors,
  labels,
  onError,
  onUndo,
  onClose,
}: {
  report: PasteReport;
  /** Pasted cells that have an error now. */
  errors: readonly CellAddress[];
  labels: GridLabels;
  onError: (cell: CellAddress) => void;
  onUndo: (() => void) | undefined;
  onClose: () => void;
}) {
  const [next, setNext] = useState(0);
  const text = labels.pasteReport;
  const { droppedRows, droppedColumns, readOnlyCells } = report;
  const parts = [
    text.pasted(report.cells.length),
    errors.length > 0 ? text.errors(errors.length) : "",
    droppedRows > 0 ? text.rowsLeftOut(droppedRows) : "",
    droppedColumns > 0 ? text.columnsLeftOut(droppedColumns) : "",
    readOnlyCells > 0 ? text.readOnlyLeftOut(readOnlyCells) : "",
    ...report.notes,
  ].filter(Boolean);
  const button = (label: string, onClick: () => void) => (
    <button type="button" className="gridly-paste-bar-button" onClick={onClick}>
      {label}
    </button>
  );
  return (
    <div className="gridly-paste-bar">
      <span role="status" className="gridly-paste-bar-text">
        {parts.join(" · ")}
      </span>
      {errors.length > 0
        ? button(text.nextError, () => {
            onError(errors[next % errors.length]!);
            setNext(next + 1);
          })
        : null}
      {onUndo === undefined ? null : button(text.undo, onUndo)}
      <button
        type="button"
        className="gridly-paste-bar-button"
        aria-label={text.close}
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
}
