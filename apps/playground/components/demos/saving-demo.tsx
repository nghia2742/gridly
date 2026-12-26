"use client";

import {
  Grid,
  type GridDraftOptions,
  type GridServerError,
  type GridSubmission,
} from "@niano/gridly";
import { baseColumns, initialProducts, wait, type Product } from "@/components/demos/form-demo";

const getRowId = (row: Product) => row.id;

/** The draft of this demo, under `gridly-draft:docs-saving` in localStorage. */
const draft: GridDraftOptions = { key: "docs-saving" };

/** Refuses prices over $100 and every change to the glass cup, and saves the other rows. */
async function save({ changedRows }: GridSubmission<Product>) {
  await wait(400);
  const errors = changedRows.flatMap((row): GridServerError[] => {
    if (row.id === "r4") return [{ rowId: row.id, message: "Someone is counting this product" }];
    if (row.price <= 100) return [];
    return [{ rowId: row.id, columnId: "price", message: "The server allows up to $100" }];
  });
  return { errors, saved: "others" as const };
}

/** A product list that saves row by row and keeps its draft over a reload. */
export function SavingDemo() {
  return (
    <div data-ui className="site-ui-fragment flex min-w-0 flex-col gap-2 bg-background p-2">
      <Grid<Product>
        data={initialProducts}
        columns={baseColumns}
        getRowId={getRowId}
        onSubmit={save}
        persistDraft={draft}
        aria-label="Products to save"
        className="demo-grid"
        height={270}
      />
    </div>
  );
}
