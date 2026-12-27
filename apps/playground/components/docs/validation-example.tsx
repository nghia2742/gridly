"use client";

import { type ReactNode } from "react";
import {
  Grid,
  useGridForm,
  type GridCellError,
  type GridColumnDef,
  type GridSubmission,
  type GridSubmitResult,
  type GridValidateRows,
} from "@niano/gridly";
import { DemoTabsView, type DemoCodeFile } from "@/components/docs/demo-tabs-view";
import { Badge } from "@/components/ui/badge";

const SOURCE_VARIANT = {
  validation: "destructive",
  async: "secondary",
  server: "outline",
} as const satisfies Record<GridCellError["source"], string>;

export interface ValidationExampleProps<TData extends object> {
  /** Accessible name of the example, such as "Zod schema example". */
  label: string;
  /** What to try, shown above the grid. */
  hint: ReactNode;
  initialData: TData[];
  columns: GridColumnDef<TData>[];
  getRowId: (row: TData) => string;
  /** The code of the Code tab, highlighted on the server. */
  files: DemoCodeFile[];
  /** What Save calls. Without one the pretend server accepts every change. */
  onSubmit?: (
    submission: GridSubmission<TData>,
  ) => void | GridSubmitResult | Promise<void | GridSubmitResult>;
  /** Rules over all rows. */
  validateRows?: GridValidateRows<TData>;
  /** Shown under the grid, such as text to paste. */
  children?: ReactNode;
}

/**
 * Just tall enough for the header and a few rows, plus room under the last one
 * for an editor's error message. Sized for 44px rows, as on touch screens.
 */
const gridHeight = (rows: number) => 44 * (rows + 1) + 28;

/** One validation rule at work: a small form grid, its current errors and its code. */
export function ValidationExample<TData extends object>({
  label,
  hint,
  initialData,
  columns,
  getRowId,
  files,
  onSubmit,
  validateRows,
  children,
}: ValidationExampleProps<TData>) {
  const form = useGridForm({
    initialData,
    columns,
    getRowId,
    validateRows,
    onSubmit: onSubmit ?? (() => {}),
  });

  const rowNumbers = new Map(form.data.map((row, index) => [getRowId(row), index + 1]));
  const names = new Map(
    columns.map((column) => [
      column.id,
      typeof column.header === "string" ? column.header : column.id,
    ]),
  );

  const count = form.errors.length;
  const summary = [
    count === 0 ? "No errors" : count === 1 ? "1 error" : `${count} errors`,
    form.isValidating ? "checking…" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-col gap-2">
      <p className="text-sm">
        <strong>Try this:</strong> {hint}
      </p>
      <DemoTabsView label={label} files={files}>
        <div className="flex min-w-0 flex-col gap-3">
          <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
            <Grid<TData>
              {...form.gridProps}
              toolbar
              aria-label={`${label} grid`}
              className="demo-grid"
              height={gridHeight(initialData.length)}
            />
          </div>
          {children}
          <section aria-label="Current errors" className="flex min-w-0 flex-col gap-1.5">
            <p role="status" className="text-sm text-muted-foreground">
              {summary}
            </p>
            {count > 0 ? (
              <ul className="flex flex-col gap-1 text-sm">
                {form.errors.map((error) => (
                  <li key={JSON.stringify([error.rowId, error.columnId])}>
                    <button
                      type="button"
                      className="flex flex-wrap items-center gap-2 rounded-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      onClick={() => form.goToCell({ rowId: error.rowId, columnId: error.columnId })}
                    >
                      <Badge variant={SOURCE_VARIANT[error.source]}>{error.source}</Badge>
                      <span>
                        {`Row ${rowNumbers.get(error.rowId) ?? "?"}, ${names.get(error.columnId) ?? error.columnId}: ${error.message}`}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>
      </DemoTabsView>
    </div>
  );
}
