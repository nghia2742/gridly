import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { BulkEditTour } from "@/components/docs/bulk-edit-tour";
import { TopDemo } from "@/components/docs/frame";
import { CodeBlock } from "@/components/docs/code-block";
import { duration, timing } from "@/components/docs/performance-data";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import { ErrorLines, ServerBox, Stack } from "@/components/docs/sketch-parts";
import { DemoTabs } from "@/components/docs/demo-tabs";
import {
  bulkEditCode,
  checkSkusCode,
  productColumnsCode,
} from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Build your first table",
  description:
    "Step by step: a product table users paste into, fix errors in and save once, built with one Grid component and async validation.",
};

const gridCode = `import { Grid } from "@niano/gridly";
import { columns, getRowId, type Product } from "./columns";

export function ProductTable({ products }: { products: Product[] }) {
  return <Grid data={products} columns={columns} getRowId={getRowId} />;
}`;

const submitCode = `import {
  Grid,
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
<Grid
  data={products}
  columns={columns}
  getRowId={getRowId}
  onSubmit={save}
/>;`;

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

const paste = timing("paste5k", 10_000, "next");
const pasted = "value" in paste ? duration(paste.value) : "";

export default function BulkEditWalkthroughPage() {
  return (
    <DocsPage
      title="Build your first table"
      lead="Users paste a block, fix errors and save once. Four steps, all from @niano/gridly."
    >
      <TopDemo hint="This is the table you will build. The pretend server refuses prices over $100.">
        <DemoTabs
          label="Bulk-edit table"
          files={[
            { title: "product-table.tsx", code: bulkEditCode },
            { title: "columns.tsx", code: productColumnsCode },
            { title: "check-skus.ts", code: checkSkusCode },
          ]}
        >
          <BulkEditTour />
        </DemoTabs>
      </TopDemo>

      <DocsSection title="Step 1: Describe the columns">
        <p>Define columns once, outside the component.</p>
        <AnnotatedSample
          title="columns.ts"
          code={productColumnsCode}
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

      <DocsSection title="Step 2: Render the grid" anchors={["step-3-list-the-errors"]}>
        <p>
          Editable columns make the grid a <Link href="/docs/forms">form</Link>: edits go to a draft,
          the <Link href="/docs/toolbar">bar</Link> has Undo, Discard and Save, and every error is
          listed under the grid.
        </p>
        <CodeBlock title="product-table.tsx" code={gridCode} />
        <PictureList items={errorPicture} />
      </DocsSection>

      <DocsSection title="Step 3: Save once" anchors={["step-4-save-once"]}>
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
                  <Link href="/docs/forms">Forms and errors</Link>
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

      <DocsSection title="Step 4: Check on the server" anchors={["step-5-check-on-the-server"]}>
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
                  <Link href="/docs/validation#check-a-column">Server checks</Link>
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

      <DocsSection title="Large pastes">
        <p>
          Pasting 5,000 cells at once took {pasted} with 10,000 rows in our benchmark (
          <Link href="/docs/performance">Performance</Link>).
        </p>
      </DocsSection>
    </DocsPage>
  );
}
