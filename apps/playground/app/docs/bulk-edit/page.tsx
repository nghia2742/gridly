import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { BulkEditTour } from "@/components/docs/bulk-edit-tour";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import { ErrorLines, ServerBox, Stack } from "@/components/docs/sketch-parts";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { bulkEditCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Build a bulk-edit table",
  description:
    "Step by step: a product table users paste into, fix errors in and save once, built with useGridForm, GridErrorList and async validation.",
};

const columnsCode = `"use client";

import type { GridColumnDef } from "@niano/gridly";

export type Product = {
  id: string;
  sku: string;
  name: string;
  stock: number;
  price: number;
};

export const columns: GridColumnDef<Product>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    filterable: true,
    validate: (value) =>
      /^[A-Z]{3}-\\d{3}$/.test(String(value))
        ? null
        : "Use the form ABC-123",
  },
  { id: "name", header: "Name", editable: true, filterable: true },
  {
    id: "stock",
    header: "Stock",
    editable: true,
    editor: "number",
    validate: (value) =>
      Number.isInteger(value) && Number(value) >= 0
        ? null
        : "Stock must be a whole number from 0",
  },
  { id: "price", header: "Price", editable: true, editor: "number" },
];

export const getRowId = (row: Product) => row.id;`;

const formCode = `import { Grid, useGridForm } from "@niano/gridly";
import { columns, getRowId, type Product } from "./columns";

export function ProductTable({ products }: { products: Product[] }) {
  const form = useGridForm({
    initialData: products,
    columns,
    getRowId,
  });

  return <Grid {...form.gridProps} />;
}`;

const errorListCode = `import { Grid, GridErrorList, useGridForm } from "@niano/gridly";
import { columns, getRowId, type Product } from "./columns";

export function ProductTable({ products }: { products: Product[] }) {
  const form = useGridForm({
    initialData: products,
    columns,
    getRowId,
  });

  return (
    <>
      <Grid {...form.gridProps} />
      <GridErrorList form={form} />
    </>
  );
}`;

const submitCode = `import {
  useGridForm,
  type GridSubmission,
  type GridSubmitResult,
} from "@niano/gridly";

async function save({
  changedRows,
}: GridSubmission<Product>): Promise<void | GridSubmitResult> {
  const response = await fetch("/api/products", {
    method: "PATCH",
    body: JSON.stringify(changedRows),
  });
  if (response.status === 422) {
    return { errors: await response.json() };
  }
  if (!response.ok) throw new Error("Saving failed");
}

// In your component:
const form = useGridForm({
  initialData: products,
  columns,
  getRowId,
  onSubmit: save,
});

// In your button's handler:
const outcome = await form.submit();`;

const undoCode = `const form = useGridForm({ initialData: products, columns, getRowId });

<button disabled={!form.canUndo} onClick={() => form.undo()}>
  Undo
</button>
<button disabled={!form.canRedo} onClick={() => form.redo()}>
  Redo
</button>

// undo() and redo() return { status }:
// "applied" | "empty" | "conflict" | "unmounted"`;

const asyncCode = `const checkSkus: GridAsyncValidate<Product> = async (
  cells,
  { signal },
) => {
  const response = await fetch("/api/skus/check", {
    method: "POST",
    body: JSON.stringify(cells.map((cell) => cell.value)),
    signal,
  });
  const taken: boolean[] = await response.json();
  return cells.map((_, index) =>
    taken[index] ? "This SKU is already in use" : null,
  );
};

// In the SKU column:
const skuColumn: GridColumnDef<Product> = {
  id: "sku",
  header: "SKU",
  editable: true,
  validateAsync: checkSkus,
};`;
const checkSkusCode = `import type { GridAsyncValidate } from "@niano/gridly";
import type { Product } from "./columns";

export const checkSkus: GridAsyncValidate<Product> = async (
  cells,
  { signal },
) => {
  const response = await fetch("/api/skus/check", {
    method: "POST",
    body: JSON.stringify(cells.map((cell) => cell.value)),
    signal,
  });
  const taken: boolean[] = await response.json();
  return cells.map((_, index) =>
    taken[index] ? "This SKU is already in use" : null,
  );
};`;

const productColumns: GridSketchProps["columns"] = [
  { label: "SKU", width: 84 },
  { label: "Stock", width: 64, align: "right" },
];

const errorPicture = [
  {
    title: "Jump to errors",
    caption: "GridErrorList has a button for each error, even in rows a filter hides.",
    wide: true,
    art: (
      <Stack>
        <GridSketch
          columns={productColumns}
          rows={[
            ["TEA-001", "120"],
            ["TEA-002", { text: "abc", mark: ["invalid", "changed", "active"] }],
          ]}
        />
        <ErrorLines
          count="1 error"
          items={["Row 2, Stock: Stock must be a whole number from 0"]}
          current={0}
          width={330}
        />
      </Stack>
    ),
  },
];

const savePictures = [
  {
    title: "Errors block Save",
    caption: "Nothing is sent while a cell has an error.",
    art: (
      <Stack>
        <GridSketch
          columns={productColumns}
          rows={[
            ["TEA-001", { text: "95", mark: "changed" }],
            ["TEA-002", { text: "abc", mark: ["invalid", "changed"] }],
          ]}
        />
        <ServerBox lines={["onSubmit", "not called"]} tone="off" />
      </Stack>
    ),
  },
  {
    title: "One call",
    caption: "onSubmit gets every change at once.",
    art: (
      <Stack>
        <GridSketch
          columns={productColumns}
          rows={[
            ["TEA-001", { text: "95", mark: "changed" }],
            ["TEA-002", { text: "80", mark: "changed" }],
          ]}
        />
        <ServerBox lines={["onSubmit", "2 changed rows"]} />
      </Stack>
    ),
  },
];

export default function BulkEditWalkthroughPage() {
  return (
    <DocsPage
      title="Build a bulk-edit table"
      lead="Users paste a block, fix errors and save once. Five steps, all from @niano/gridly."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          The table you will build, with two more rules and a price format. The pretend server
          refuses prices over $100.
        </DemoCaption>
        <DemoTabs
          label="Bulk-edit table"
          files={[
            { title: "product-table.tsx", code: bulkEditCode },
            { title: "columns.tsx", code: columnsCode },
            { title: "check-skus.ts", code: checkSkusCode },
          ]}
        >
          <BulkEditTour />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Step 1: Describe the columns">
        <p>Define columns once, outside the component.</p>
        <AnnotatedSample
          title="columns.ts"
          code={columnsCode}
          notes={[
            {
              title: "Allow edits",
              body: (
                <>
                  Only <code>editable</code> columns take typing and pastes.
                </>
              ),
              at: "editable: true",
            },
            {
              title: "Check each value",
              body: (
                <>
                  <code>validate</code> runs on every change, pastes too. See{" "}
                  <Link href="/docs/validation">other rules</Link>.
                </>
              ),
              at: ["validate:", '"Use the form'],
            },
            {
              title: "Give each row an ID",
              body: "Changes and errors follow rows through sorting and filtering.",
              at: "getRowId",
            },
          ]}
        />
      </DocsSection>

      <DocsSection title="Step 2: Run the form">
        <p>
          Spread <code>gridProps</code> onto <code>Grid</code>: edits go to a{" "}
          <Link href="/docs/forms">draft</Link>, invalid values stay as errors.
        </p>
        <CodeBlock title="product-table.tsx" code={formCode} />
      </DocsSection>

      <DocsSection title="Step 3: List the errors">
        <PictureList items={errorPicture} />
        <CodeBlock title="product-table.tsx" code={errorListCode} />
      </DocsSection>

      <DocsSection title="Step 4: Save once">
        <PictureList columns={2} items={savePictures} />
        <AnnotatedSample
          title="save.ts"
          code={submitCode}
          notes={[
            {
              title: "Send the changed rows",
              body: "Gridly sends no requests itself.",
              at: ['fetch("/api/products"', "});"],
            },
            {
              title: "Refuse cells",
              body: (
                <>
                  Return <code>errors</code> to show them on their cells.{" "}
                  <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>
                </>
              ),
              at: ["status === 422", "}"],
            },
            {
              title: "Report a failure",
              body: "Throw, and the draft is kept.",
              at: "throw new Error",
            },
          ]}
        />
      </DocsSection>

      <DocsSection title="Step 5: Check on the server">
        <p>
          <code>validateAsync</code> checks what only a server knows, such as a unique SKU.
        </p>
        <AnnotatedSample
          title="async-sku.ts"
          code={asyncCode}
          notes={[
            {
              title: "One batch per column",
              body: (
                <>
                  Cells show as pending until it returns.{" "}
                  <Link href="/docs/async-validation">Async validation</Link>
                </>
              ),
              at: "const checkSkus",
            },
            {
              title: "Stop stale requests",
              body: (
                <>
                  Pass <code>signal</code> to <code>fetch</code>.
                </>
              ),
              at: "    signal,",
            },
            {
              title: "One answer per cell",
              body: (
                <>
                  A message or <code>null</code>, in the same order.
                </>
              ),
              at: ["return cells.map", "  );"],
            },
          ]}
        />
      </DocsSection>

      <DocsSection title="Undo and redo buttons">
        <p>
          <Keys>Ctrl/Cmd + Z</Keys> already works in the grid. Buttons use the same history.
        </p>
        <CodeBlock title="undo-redo.tsx" code={undoCode} />
      </DocsSection>

      <DocsSection title="Large pastes">
        <p>
          Pasting 5,000 cells into the playground&apos;s 10,000 rows takes under half a second on a
          laptop (<Link href="/docs/performance">Performance</Link>).
        </p>
      </DocsSection>
    </DocsPage>
  );
}
