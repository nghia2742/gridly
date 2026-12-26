import { useId, type ReactNode } from "react";
import type { GridPaginationContext } from "../components/types.js";
import { useLabels } from "../labels.js";

const ICONS = {
  first: "M11 3.5 6.5 8l4.5 4.5M4.5 3.5v9",
  previous: "M10 3.5 5.5 8l4.5 4.5",
  next: "M6 3.5 10.5 8 6 12.5",
  last: "M5 3.5 9.5 8 5 12.5M11.5 3.5v9",
};

/** The bar under the grid: rows per page, the rows shown, errors elsewhere, and the page buttons. */
export function Pager({
  pagination,
  pageSizeOptions,
  start,
  end,
  onNextError,
  selectAll,
  ticked,
}: {
  pagination: GridPaginationContext;
  pageSizeOptions: readonly number[];
  start: number;
  end: number;
  onNextError: () => void;
  /** Given while every row of the page is selected, and rows on other pages are not. */
  selectAll: (() => void) | undefined;
  /** Given when nothing else says how many rows are ticked, also those on other pages. */
  ticked: { count: number; onClear: () => void } | undefined;
}): ReactNode {
  const { pagination: labels, rowSelection } = useLabels();
  const sizeId = useId();
  const { pageIndex, pageSize, pageCount, rowCount, errorCount, setPagination } = pagination;
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b);
  const button = (kind: keyof typeof ICONS, target: number, isOff: boolean) => (
    <button
      type="button"
      className="gridly-pagination-button"
      aria-label={labels[kind]}
      title={labels[kind]}
      // Not `disabled`: the button would lose the focus on the last press.
      aria-disabled={isOff}
      onClick={() => {
        if (!isOff) setPagination({ pageIndex: target });
      }}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d={ICONS[kind]}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
  return (
    <nav className="gridly-pagination" aria-label={labels.title}>
      <span className="gridly-pagination-size">
        <label htmlFor={sizeId}>{labels.pageSize}</label>
        <select
          id={sizeId}
          className="gridly-pagination-select"
          value={pageSize}
          onChange={(event) => setPagination({ pageSize: Number(event.target.value) })}
        >
          {sizes.map((size) => (
            <option key={size} value={size}>
              {size.toLocaleString("en-US")}
            </option>
          ))}
        </select>
      </span>
      <span role="status" className="gridly-pagination-range">
        {labels.range(rowCount === 0 ? 0 : start + 1, end, rowCount)}
      </span>
      {ticked !== undefined ? (
        // Always there, so that the count is read out.
        <span role="status" className="gridly-selection-count">
          {ticked.count > 0 ? rowSelection.count(ticked.count) : ""}
        </span>
      ) : null}
      {selectAll !== undefined ? (
        <button type="button" className="gridly-pagination-link" onClick={selectAll}>
          {labels.selectAll(rowCount)}
        </button>
      ) : null}
      {ticked !== undefined && ticked.count > 0 ? (
        <button type="button" className="gridly-pagination-link" onClick={ticked.onClear}>
          {labels.clearSelection}
        </button>
      ) : null}
      {errorCount > 0 ? (
        <button
          type="button"
          className="gridly-pagination-link gridly-pagination-errors"
          onClick={onNextError}
        >
          {labels.errorsElsewhere(errorCount)}
        </button>
      ) : null}
      <span className="gridly-pagination-pages">
        {button("first", 0, pageIndex === 0)}
        {button("previous", pageIndex - 1, pageIndex === 0)}
        <span className="gridly-pagination-page">{labels.page(pageIndex + 1, pageCount)}</span>
        {button("next", pageIndex + 1, pageIndex >= pageCount - 1)}
        {button("last", pageCount - 1, pageIndex >= pageCount - 1)}
      </span>
    </nav>
  );
}
