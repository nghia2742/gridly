"use client";

import { useState, type ReactNode } from "react";
import {
  Grid,
  GridErrorList,
  useGridForm,
  type GridAsyncValidate,
  type GridColumnDef,
  type GridForm,
  type GridSubmission,
  type GridSubmitResult,
} from "@niano/gridly";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";

export type Product = { id: string; sku: string; name: string; stock: number; price: number };

export const initialProducts: Product[] = [
  { id: "r1", sku: "TEA-001", name: "Green tea", stock: 120, price: 4.5 },
  { id: "r2", sku: "TEA-002", name: "Black tea", stock: 80, price: 4 },
  { id: "r3", sku: "CUP-010", name: "Ceramic cup", stock: 35, price: 12 },
  { id: "r4", sku: "CUP-011", name: "Glass cup", stock: 0, price: 9.5 },
  { id: "r5", sku: "POT-100", name: "Tea pot", stock: 14, price: 32 },
  { id: "r6", sku: "BAG-200", name: "Tote bag", stock: 60, price: 15 },
];

/** SKUs the pretend server already has in another catalog. */
export const takenSkus = new Set(["TEA-900", "CUP-900", "POT-900"]);

/** Waits like a request would, and stops when `signal` aborts. */
export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export const checkSkus: GridAsyncValidate<Product> = async (cells, { signal }) => {
  await wait(600, signal);
  return cells.map((cell) =>
    takenSkus.has(String(cell.value).toUpperCase()) ? "This SKU is already in use" : null,
  );
};

const money = (value: unknown) => (
  <span className="block text-right tabular-nums">
    {typeof value === "number" ? `$${value.toFixed(2)}` : String(value)}
  </span>
);

export const baseColumns: GridColumnDef<Product>[] = [
  {
    id: "sku",
    header: "SKU",
    width: 130,
    editable: true,
    filterable: true,
    validate: (value) =>
      typeof value === "string" && /^[A-Z]{3}-\d{3}$/.test(value) ? null : "Use the form ABC-123",
  },
  {
    id: "name",
    header: "Name",
    width: 170,
    editable: true,
    filterable: true,
    validate: (value) =>
      typeof value === "string" && value.trim().length > 0 ? null : "Name is required",
  },
  {
    id: "stock",
    header: "Stock",
    width: 110,
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && Number.isInteger(value) && value >= 0
        ? null
        : "Stock must be a whole number from 0",
  },
  {
    id: "price",
    header: "Price",
    width: 110,
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && value > 0 ? null : "Price must be more than 0",
    cell: ({ value }) => money(value),
  },
];

const asyncColumns: GridColumnDef<Product>[] = baseColumns.map((column) =>
  column.id === "sku" ? { ...column, validateAsync: checkSkus } : column,
);

/** The pretend server refuses prices over $100. */
async function save({ changedRows }: GridSubmission<Product>): Promise<void | GridSubmitResult> {
  await wait(500);
  const errors = changedRows
    .filter((row) => row.price > 100)
    .map((row) => ({ rowId: row.id, columnId: "price", message: "The server allows up to $100" }));
  return errors.length > 0 ? { errors } : undefined;
}

const getRowId = (row: Product) => row.id;

/**
 * A product list edited as a form. `errorList` adds the error list, `submit`
 * a Save button with a pretend server, `asyncSku` a server check on SKU,
 * `undoRedo` Undo and Redo buttons. `aside` is shown beside the table (above it
 * when narrow) and follows the form; `onSaved` and `onDiscard` report the
 * buttons.
 */
export function FormDemo({
  errorList = false,
  submit = false,
  asyncSku = false,
  undoRedo = false,
  aside,
  onSaved,
  onDiscard,
}: {
  errorList?: boolean;
  submit?: boolean;
  asyncSku?: boolean;
  /** Buttons wired to `form.undo()` and `form.redo()`. */
  undoRedo?: boolean;
  aside?: (form: GridForm<Product>) => ReactNode;
  onSaved?: () => void;
  onDiscard?: () => void;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const form = useGridForm({
    initialData: initialProducts,
    columns: asyncSku ? asyncColumns : baseColumns,
    getRowId,
    onSubmit: save,
  });

  const handleSubmit = async () => {
    setMessage(null);
    const outcome = await form.submit();
    const text: Record<typeof outcome.status, string> = {
      submitted: "Saved.",
      unchanged: "Nothing to save.",
      busy: "Still saving.",
      blocked: "Fix the errors first.",
      rejected: "The server rejected some cells.",
      partial: "Some rows were saved.",
      failed: "Saving failed. Try again.",
    };
    setMessage(text[outcome.status]);
    if (outcome.status === "submitted") onSaved?.();
  };

  const changed = form.changes.length;

  const table = (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <p role="status" className="mr-auto text-sm text-muted-foreground">
          {changed === 0 ? "No changes" : `${changed} changed ${changed === 1 ? "cell" : "cells"}`}
          {asyncSku && form.isValidating ? " · checking SKUs…" : ""}
          {message !== null ? ` · ${message}` : ""}
        </p>
        {undoRedo ? (
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={!form.canUndo}
              onClick={() => form.undo()}
            >
              Undo
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!form.canRedo}
              onClick={() => form.redo()}
            >
              Redo
            </Button>
          </>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            form.reset();
            setMessage(null);
            onDiscard?.();
          }}
        >
          <LineIcon name="undo" />
          Discard changes
        </Button>
        {submit ? (
          <Button type="button" disabled={form.isSubmitting} onClick={() => void handleSubmit()}>
            {form.isSubmitting ? "Saving…" : "Save"}
          </Button>
        ) : null}
      </div>
      <div data-ui className="site-ui-fragment min-w-0 bg-background p-2">
        <Grid<Product>
          {...form.gridProps}
          aria-label="Products"
          className="demo-grid"
          // Room for the six rows, without an empty area under them.
          height={280}
        />
      </div>
      {errorList ? <GridErrorList form={form} className="rounded-lg bg-secondary p-3" /> : null}
    </div>
  );

  if (!aside) return table;
  return (
    <div className="@container">
      <div className="grid items-start gap-x-6 gap-y-4 @3xl:grid-cols-[240px_minmax(0,1fr)]">
        {aside(form)}
        {table}
      </div>
    </div>
  );
}
