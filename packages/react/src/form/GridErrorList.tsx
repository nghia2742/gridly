"use client";

import type { ReactNode } from "react";
import { columnName } from "../columns/HeaderCell.js";
import { mergeLabels, useLabels, type GridLabelOverrides } from "../labels.js";
import { readServerBinding } from "../server/types.js";
import type { GridForm } from "./useGridForm.js";

/** Errors listed when `limit` is not given. */
const DEFAULT_LIMIT = 100;

export interface GridErrorListProps<TData> {
  /** The form returned by `useGridForm`. */
  form: GridForm<TData>;
  /** Most errors listed; the count still covers all of them. Default 100. */
  limit?: number;
  className?: string;
  /** Texts to use instead of the English ones. Inside `Grid` it follows the grid's `labels`. */
  labels?: GridLabelOverrides;
}

/**
 * Every error in a form, with a button per error that goes to its cell, also
 * when a filter hides its row. Errors are in data order, then column order.
 */
export function GridErrorList<TData>({
  form,
  limit = DEFAULT_LIMIT,
  className,
  labels: overrides,
}: GridErrorListProps<TData>): ReactNode {
  const inherited = useLabels();
  const labels = (overrides === undefined ? inherited : mergeLabels(overrides)).errors;
  const { errors, data, gridProps } = form;
  const server = readServerBinding(gridProps.server)?.view;
  const rowNumbers = new Map(
    server === undefined
      ? data.map((row, index) => [gridProps.getRowId(row, index), index + 1])
      : server.ids.map((id, index) => [id, (server.positions[index] ?? 0) + 1]),
  );
  const names = new Map(
    gridProps.columns.map((column) => [column.id, columnName(column.header, column.id)]),
  );
  const shown = errors.slice(0, Math.max(0, limit));
  const count = errors.length;
  return (
    <section
      className={["gridly-error-list", className].filter(Boolean).join(" ")}
      aria-label={labels.title}
    >
      <p role="status" className="gridly-error-list-summary">
        {labels.count(count)}
      </p>
      {shown.length > 0 ? (
        <ul className="gridly-error-list-items">
          {shown.map((error) => (
            <li key={JSON.stringify([error.rowId, error.columnId])}>
              <button
                type="button"
                className="gridly-error-list-item"
                onClick={() => form.goToCell({ rowId: error.rowId, columnId: error.columnId })}
              >
                {labels.item(
                  rowNumbers.get(error.rowId) ?? "?",
                  names.get(error.columnId) ?? error.columnId,
                  error.message,
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {count > shown.length ? (
        <p className="gridly-error-list-more">{labels.more(count - shown.length)}</p>
      ) : null}
    </section>
  );
}
