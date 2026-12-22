"use client";

import { useState, type ReactNode } from "react";
import {
  Grid,
  useGridForm,
  type GridCellError,
  type GridColumnDef,
  type GridSubmission,
  type GridSubmitOutcome,
  type GridSubmitResult,
} from "@niano/gridly";
import { Details } from "@/components/docs/details";
import { LiveCodeBlock } from "@/components/docs/live-code-block";
import { LineIcon } from "@/components/line-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SOURCE_VARIANT = {
  validation: "destructive",
  async: "secondary",
  server: "outline",
} as const satisfies Record<GridCellError["source"], string>;

const OUTCOME_TEXT: Record<GridSubmitOutcome["status"], string> = {
  submitted: "Saved.",
  unchanged: "Nothing to save.",
  busy: "Still saving.",
  blocked: "Save blocked: fix the errors first.",
  rejected: "The server rejected some cells.",
  failed: "Saving failed. Try again.",
};

export interface ValidationExampleProps<TData extends object> {
  /** Accessible name of the example, such as "Zod schema example". */
  label: string;
  /** What to try, shown above the grid. */
  hint: ReactNode;
  initialData: TData[];
  columns: GridColumnDef<TData>[];
  getRowId: (row: TData) => string;
  /** The column code the grid runs. */
  code: string;
  codeTitle: string;
  /** The part of `code` that matters, shown instead of it; `code` stays one click away. */
  excerpt?: string;
  /** Adds a Save button that submits the form to this handler. */
  onSubmit?: (
    submission: GridSubmission<TData>,
  ) => void | GridSubmitResult | Promise<void | GridSubmitResult>;
  /** Shown between the grid and the code, such as text to paste. */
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
  code,
  codeTitle,
  excerpt,
  onSubmit,
  children,
}: ValidationExampleProps<TData>) {
  const [outcome, setOutcome] = useState<string | null>(null);
  const form = useGridForm({
    initialData,
    columns,
    getRowId,
    ...(onSubmit !== undefined ? { onSubmit } : {}),
  });

  const rowNumbers = new Map(form.data.map((row, index) => [getRowId(row), index + 1]));
  const names = new Map(
    columns.map((column) => [
      column.id,
      typeof column.header === "string" ? column.header : column.id,
    ]),
  );

  const submit = async () => {
    setOutcome(null);
    const result = await form.submit();
    setOutcome(OUTCOME_TEXT[result.status]);
  };

  const count = form.errors.length;
  const summary = [
    count === 0 ? "No errors" : count === 1 ? "1 error" : `${count} errors`,
    form.isValidating ? "checking…" : null,
    outcome,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="group"
      aria-label={label}
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-border p-3 sm:p-4"
    >
      <p className="text-sm">
        <strong>Try this:</strong> {hint}
      </p>
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<TData>
          {...form.gridProps}
          aria-label={`${label} grid`}
          className="demo-grid"
          height={gridHeight(initialData.length)}
        />
      </div>
      {children}
      <div className="flex flex-wrap items-start gap-2">
        <section aria-label="Current errors" className="mr-auto flex min-w-0 flex-col gap-1.5">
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
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            form.reset();
            setOutcome(null);
          }}
        >
          <LineIcon name="undo" />
          Discard changes
        </Button>
        {onSubmit !== undefined ? (
          <Button type="button" disabled={form.isSubmitting} onClick={() => void submit()}>
            {form.isSubmitting ? "Saving…" : "Save"}
          </Button>
        ) : null}
      </div>
      {excerpt === undefined ? (
        <LiveCodeBlock title={codeTitle} code={code} />
      ) : (
        <div className="min-w-0">
          <LiveCodeBlock title={codeTitle} code={excerpt} />
          <Details summary="Full sample" className="max-w-none min-w-0">
            <LiveCodeBlock title={`${codeTitle}, full`} code={code} />
          </Details>
        </div>
      )}
    </div>
  );
}
