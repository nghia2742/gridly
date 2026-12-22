import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, Keys } from "@/components/docs/docs-page";
import { FormDemo } from "@/components/demos/form-demo";

export const metadata: Metadata = {
  title: "Build a bulk-edit table",
  description:
    "Step by step: a product table users paste into, fix errors in and save once, built with useGridForm, GridErrorList and async validation.",
};

const columnsCode = `"use client";

import type { GridColumnDef } from "@niano/gridly";

export type Product = { id: string; sku: string; name: string; stock: number; price: number };

// Defined once, outside the component.
export const columns: GridColumnDef<Product>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    filterable: true,
    validate: (value) =>
      typeof value === "string" && /^[A-Z]{3}-\\d{3}$/.test(value) ? null : "Use the form ABC-123",
  },
  { id: "name", header: "Name", editable: true, filterable: true },
  {
    id: "stock",
    header: "Stock",
    editable: true,
    editor: "number",
    validate: (value) =>
      typeof value === "number" && Number.isInteger(value) && value >= 0
        ? null
        : "Stock must be a whole number from 0",
  },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export const getRowId = (row: Product) => row.id;`;

const formCode = `import { Grid, useGridForm } from "@niano/gridly";
import { columns, getRowId, type Product } from "./columns";

export function ProductTable({ products }: { products: Product[] }) {
  const form = useGridForm({ initialData: products, columns, getRowId });

  return <Grid {...form.gridProps} />;
}`;

const errorListCode = `import { Grid, GridErrorList, useGridForm } from "@niano/gridly";

export function ProductTable({ products }: { products: Product[] }) {
  const form = useGridForm({ initialData: products, columns, getRowId });

  return (
    <>
      <Grid {...form.gridProps} />
      {/* One button per error. It goes to the cell, even through a filter. */}
      <GridErrorList form={form} />
    </>
  );
}`;

const submitCode = `import type { GridSubmission, GridSubmitResult } from "@niano/gridly";

async function save({ changedRows }: GridSubmission<Product>): Promise<void | GridSubmitResult> {
  const response = await fetch("/api/products", {
    method: "PATCH",
    body: JSON.stringify(changedRows),
  });
  if (response.status === 422) {
    // Errors for cells, in the shape the grid shows.
    return { errors: await response.json() };
  }
  if (!response.ok) throw new Error("Saving failed");
}

const form = useGridForm({ initialData: products, columns, getRowId, onSubmit: save });

// Wire it to your own button:
const outcome = await form.submit();
// outcome.status: "submitted" | "unchanged" | "busy" | "blocked" | "rejected" | "failed"`;

const undoCode = `const form = useGridForm({ initialData: products, columns, getRowId });

<button disabled={!form.canUndo} onClick={() => form.undo()}>Undo</button>
<button disabled={!form.canRedo} onClick={() => form.redo()}>Redo</button>

// undo() and redo() return { status } : "applied" | "empty" | "conflict" | "unmounted"`;

const asyncCode = `const checkSkus: GridAsyncValidate<Product> = async (cells, { signal }) => {
  const response = await fetch("/api/skus/check", {
    method: "POST",
    body: JSON.stringify(cells.map((cell) => cell.value)),
    signal,
  });
  const taken: boolean[] = await response.json();
  return taken.map((isTaken) => (isTaken ? "This SKU is already in use" : null));
};

// In the SKU column:
{ id: "sku", header: "SKU", editable: true, validateAsync: checkSkus }`;

export default function BulkEditWalkthroughPage() {
  return (
    <DocsPage
      title="Build a bulk-edit table"
      lead="Build a product table users paste a block into, find the errors in, fix and save once. Five steps, each short enough to read in a minute. Everything comes from @niano/gridly."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          This is the table you build below, with a price rule and a currency format added to the price column. Paste a block with a bad SKU or a stock of{" "}
          <code>abc</code>, press <Keys>Tab</Keys> to the error list, <Keys>Enter</Keys> on an error
          to jump to its cell, fix it, then Save. A price over $100 comes back from the pretend
          server as an error.
        </DemoCaption>
        <FormDemo errorList submit asyncSku undoRedo />
      </DocsSection>

      <DocsSection title="Step 1: Describe the columns">
        <p>
          A column is editable with <code>editable</code>. Its <code>validate</code> runs on every
          change, including pastes. Give the grid <code>getRowId</code>: changes and errors are
          matched to rows by ID, so they survive sorting and filtering. For other kinds of rules,
          such as a Zod <code>schema</code>, see{" "}
          <Link href="/docs/validation">Validation examples</Link>.
        </p>
        <CodeBlock title="columns.ts" code={columnsCode} />
      </DocsSection>

      <DocsSection title="Step 2: Run the form">
        <p>
          <code>useGridForm</code> keeps a draft of the table. Spread its <code>gridProps</code>{" "}
          onto <code>Grid</code>. Typing, pasting, filling and undo now edit the draft, and changed
          cells get a mark. Invalid values stay in their cells instead of rejecting the paste; see{" "}
          <Link href="/docs/forms">Bulk-edit forms</Link>.
        </p>
        <CodeBlock title="product-table.tsx" code={formCode} />
      </DocsSection>

      <DocsSection title="Step 3: List the errors">
        <p>
          After a paste of 200 rows, nobody wants to scroll for the red cells.{" "}
          <code>GridErrorList</code> lists every error with a button that moves focus to the cell,
          scrolling to it. It also finds rows a filter hides: the grid clears the column filters to show the cell.
        </p>
        <CodeBlock title="product-table.tsx" code={errorListCode} />
      </DocsSection>

      <DocsSection title="Step 4: Save once">
        <p>
          <code>onSubmit</code> receives every changed row in one call. Submit is blocked while any
          cell has an error. If the server refuses cells, return them as <code>errors</code>: they
          appear on the cells like local errors, and the rest stays as the user left it. See{" "}
          <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>.
        </p>
        <CodeBlock title="save.ts" code={submitCode} />
      </DocsSection>

      <DocsSection title="Step 5: Check on the server">
        <p>
          Some rules only the server knows, such as a unique SKU. Add <code>validateAsync</code> to
          the column. It gets every changed cell of the column in one batch and an{" "}
          <code>AbortSignal</code> for results that are no longer wanted. Cells show as pending
          until the check returns. See <Link href="/docs/async-validation">Async validation</Link>.
        </p>
        <CodeBlock title="async-sku.ts" code={asyncCode} />
      </DocsSection>

      <DocsSection title="Undo and redo buttons">
        <p>
          <Keys>Ctrl/Cmd + Z</Keys> already undoes edits in the grid. To offer buttons, call{" "}
          <code>form.undo()</code> and <code>form.redo()</code>; <code>canUndo</code> and{" "}
          <code>canRedo</code> say when to enable them. They step through the same history as the
          shortcuts. The demo above has both buttons.
        </p>
        <CodeBlock title="undo-redo.tsx" code={undoCode} />
      </DocsSection>

      <DocsSection title="Large pastes">
        <p>
          In the playground, a paste of 5,000 cells into 10,000 rows shows its result in under half a
          second on a laptop. See the{" "}
          <a
            href="https://github.com/nghia2742/gridly/blob/main/docs/performance.md"
            target="_blank"
            rel="noreferrer"
          >
            performance report
          </a>{" "}
          for the method and all results.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
