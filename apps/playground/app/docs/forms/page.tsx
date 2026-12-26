import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { ActionBar, CellMessage, ErrorLines, Stack } from "@/components/docs/sketch-parts";
import { FormDemo } from "@/components/demos/form-demo";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { skuFormCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Bulk-edit forms",
  description:
    "Edit a whole table as a form with useGridForm: track changed cells, keep invalid values as errors and reset the draft.",
};

const setupCode = `"use client";

import {
  Grid,
  useGridForm,
  type GridColumnDef,
} from "@niano/gridly";

type Product = { id: string; sku: string; stock: number };

const columns: GridColumnDef<Product>[] = [
  { id: "sku", header: "SKU", editable: true },
  {
    id: "stock",
    header: "Stock",
    editable: true,
    editor: "number",
  },
];
const getRowId = (row: Product) => row.id;

type Props = { products: Product[] };

export function ProductForm({ products }: Props) {
  const form = useGridForm({
    initialData: products,
    columns,
    getRowId,
  });

  return (
    <>
      <p>{form.changes.length} changed cells</p>
      <Grid {...form.gridProps} />
      <button onClick={() => form.reset()}>
        Discard changes
      </button>
    </>
  );
}`;

const shortCode = `<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveProducts(changedRows)}
/>`;

const actionsCode = `import { Grid, GridErrorList } from "@niano/gridly";

<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveProducts(changedRows)}
  renderActions={(form) => (
    <div className="toolbar">
      <span>{form.changes.length} changed</span>
      <button disabled={!form.isDirty} onClick={() => form.reset()}>
        Discard
      </button>
      <button disabled={form.isSubmitting} onClick={() => form.submit()}>
        Save
      </button>
      <GridErrorList form={form} />
    </div>
  )}
/>`;

const changesCode = `form.changes;
// [{ rowId: "r2", columnId: "stock", previous: 80, next: 95 }]

form.isDirty; // true while anything changed, rows included
form.data;    // the draft rows, edited or not`;

const resetCode = `// Drop the draft and go back to the original rows.
form.reset();

// After saving elsewhere: make the saved rows the new original.
form.reset(savedRows);`;

const skuStock: GridSketchProps["columns"] = [
  { label: "SKU", width: 84 },
  { label: "Stock", width: 64, align: "right" },
];
const STOCK_ERROR = "Invalid number";

const formPicture = [
  {
    title: "A grid is a form",
    caption: "One editable column is enough. Without one, the table is read-only.",
    wide: true,
    art: (
      <Stack>
        <ActionBar
          summary="2 changed cells"
          width={430}
          buttons={[{ label: "Discard changes" }, { label: "Save changes", primary: true }]}
        />
        <GridSketch
          columns={[
            { label: "SKU", width: 190 },
            { label: "Name", width: 130 },
            { label: "Stock", width: 110, align: "right" },
          ]}
          rows={[
            ["TEA-001", "Green tea", { text: "95", mark: "changed" }],
            ["TEA-002", "Black tea", { text: "abc", mark: ["invalid", "changed"] }],
            ["CUP-010", "Ceramic cup", "35"],
          ]}
        />
        <ErrorLines count="1 error" items={["Row 2, Stock: Invalid number"]} width={430} />
      </Stack>
    ),
  },
];

const changePicture = [
  {
    title: "Original and draft",
    caption: "Undo, or type the old value back, and the change is gone.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={skuStock}
            rows={[
              ["TEA-001", "120"],
              ["TEA-002", "80"],
            ]}
          />
        }
        after={
          <GridSketch
            columns={skuStock}
            rows={[
              ["TEA-001", "120"],
              ["TEA-002", { text: "95", mark: "changed" }],
            ]}
          />
        }
      />
    ),
  },
];

const invalidPictures = [
  {
    title: "Kind from value",
    caption: "Without editor, text pasted into a number cell is an error.",
    art: (
      <GridSketch
        columns={skuStock}
        rows={[
          ["TEA-001", "120"],
          ["TEA-002", { text: "n/a", mark: ["invalid", "changed", "active"] }],
        ]}
      />
    ),
  },
  {
    title: "Leaving saves",
    caption: (
      <>
        A number editor saves even invalid text. <Keys>Escape</Keys> cancels.
      </>
    ),
    art: (
      <GridSketch
        columns={skuStock}
        rows={[
          [
            { text: "TEA-001", mark: "active" },
            { text: "1o", mark: ["invalid", "changed"] },
          ],
          ["TEA-002", "80"],
        ]}
        pointer={[0, 0, 0.75, 0.55]}
      />
    ),
  },
  {
    title: "Loaded rows pass",
    caption: "Only changed cells are checked, so a bad loaded value shows no error.",
    art: (
      <GridSketch
        columns={skuStock}
        rows={[
          ["TEA-001", "-4"],
          ["TEA-002", "80"],
        ]}
      />
    ),
  },
];

const markerPicture = [
  {
    title: "Changed and invalid",
    caption: "A corner marks a change, a wavy line an error. The active cell shows its message.",
    wide: true,
    art: (
      <GridSketch
        columns={[
          { label: "SKU", width: 96 },
          { label: "Price", width: 80, align: "right" },
          { label: "Stock", width: 120, align: "right" },
        ]}
        rows={[
          ["TEA-001", { text: "5", mark: "changed" }, "120"],
          ["CUP-010", "12", "35"],
          ["TEA-002", "4", { text: "abc", mark: ["invalid", "changed", "active"] }],
        ]}
        overlay={{
          height: 126,
          draw: (cell) => <CellMessage box={cell(2, 2)} text={STOCK_ERROR} />,
        }}
      />
    ),
  },
];

export default function FormsDocsPage() {
  return (
    <DocsPage title="Bulk-edit forms" lead="The whole table is one form: edit freely, save once.">
      <DocsSection title="Try it">
        <DemoCaption>
          Type <code>abc</code> into Stock or paste a few rows.
        </DemoCaption>
        <DemoTabs
          label="Bulk-edit form"
          title="product-form.tsx"
          code={skuFormCode}
        >
          <FormDemo />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="The short way">
        <PictureList items={formPicture} />
        <CodeBlock title="product-form.tsx" code={shortCode} />
        <Details summary="Which option to use">
          <DocsTable
            head={["Use", "When"]}
            rows={[
              [
                "The built-in bar",
                "The default. A changed count, Discard, Save and the error list are enough.",
              ],
              [<code key="r">renderActions</code>, "You want your own bar above the grid."],
              [
                <code key="u">useGridForm</code>,
                "You need something below the grid, or the form elsewhere on the page.",
              ],
              [<code key="a">actions={"{false}"}</code>, "You want no bar and no error list."],
            ]}
          />
        </Details>
      </DocsSection>

      <DocsSection title="Replace the bar">
        <p>
          <code>renderActions</code> replaces both the bar and the error list. Add{" "}
          <code>GridErrorList</code> yourself.
        </p>
        <CodeBlock title="product-form.tsx" code={actionsCode} />
      </DocsSection>

      <DocsSection title="Set up a form">
        <p>Run the form yourself when you build your own toolbar.</p>
        <AnnotatedSample
          title="product-form.tsx"
          code={setupCode}
          notes={[
            {
              title: "Keep columns stable",
              body: "Define them outside, or changes are recomputed on every render.",
              at: ["const columns", "const getRowId"],
            },
            {
              title: "Hold the draft",
              body: (
                <>
                  <code>getRowId</code> is required: changes follow rows by ID.
                </>
              ),
              at: ["useGridForm({", "});"],
            },
            {
              title: "Connect the grid",
              body: (
                <>
                  <code>gridProps</code> carries the data, columns and edits.
                </>
              ),
              at: "form.gridProps",
            },
          ]}
        />
        <p>
          <code>initialData</code> is read once, so a refetch keeps what the user typed. Call{" "}
          <code>reset</code> to load new rows.
        </p>
      </DocsSection>

      <DocsSection title="Changed cells">
        <PictureList items={changePicture} />
        <p>Sorting and filtering do not count as changes.</p>
        <CodeBlock title="changes" code={changesCode} />
      </DocsSection>

      <DocsSection title="Invalid values stay">
        <p>Paste, fill and cut write every value. Invalid ones stay as errors to fix in place.</p>
        <PictureList items={invalidPictures} />
        <p>
          Read <code>form.errors</code>:{" "}
          <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>. Rules run in the{" "}
          <Link href="/docs/editing#validation-order">validation order</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Cell markers">
        <PictureList items={markerPicture} />
        <Details summary="Class names and colors">
          <DocsTable
            head={["Class", "Shown on"]}
            rows={[
              [<code key="c">gridly-cell-changed</code>, "A changed cell"],
              [
                <code key="i">gridly-cell-invalid</code>,
                <>
                  A cell with an error, also <code>aria-invalid=&quot;true&quot;</code>
                </>,
              ],
              [
                <code key="e">gridly-cell-error</code>,
                <>
                  The message of the active invalid cell, read through <code>aria-describedby</code>
                </>,
              ],
            ]}
          />
          <p className="mt-2">
            Colors come from <code>--gridly-color-changed-marker</code> and{" "}
            <code>--gridly-color-invalid-bg</code> (<Link href="/docs/theming">Theming</Link>).
          </p>
        </Details>
      </DocsSection>

      <DocsSection title="Reset the draft">
        <CodeBlock title="reset" code={resetCode} />
        <p>Undo history stays; steps that no longer fit the data are skipped.</p>
        <p>
          A reload also drops the draft, unless you turn on{" "}
          <Link href="/docs/saving#keep-a-draft-over-a-reload">persistDraft</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
