import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
import { FormDemo } from "@/components/demos/form-demo";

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

form.isDirty; // true while changes is not empty
form.data;    // the draft rows, edited or not`;

const resetCode = `// Drop the draft and go back to the original rows.
form.reset();

// After saving elsewhere: make the saved rows the new original.
form.reset(savedRows);`;

export default function FormsDocsPage() {
  return (
    <DocsPage
      title="Bulk-edit forms"
      lead="Treat the whole table as one form: users paste, fill and type freely, then you save once."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Type <code>abc</code> into Stock or paste a few rows. A corner mark shows a change, a
          wavy line an error.
        </DemoCaption>
        <FormDemo />
      </DocsSection>

      <DocsSection title="The short way">
        <p>
          A grid with an <code>editable</code> column is already a form, with change marks and
          undo. Without one it is a read-only table.
        </p>
        <CodeBlock title="product-form.tsx" code={shortCode} />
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
      </DocsSection>

      <DocsSection title="Replace the bar">
        <p>
          <code>renderActions</code> replaces both the bar and the error list. Add{" "}
          <code>GridErrorList</code> yourself if you want one.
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
        <p>
          A change is a cell that differs from its original row. Undo it, or type the old value
          back, and it no longer counts. Sorting and filtering change nothing.
        </p>
        <CodeBlock title="changes" code={changesCode} />
      </DocsSection>

      <DocsSection title="Invalid values stay">
        <p>
          Paste, fill and cut write every value. Invalid ones become errors to fix in place,
          checked in the usual{" "}
          <Link href="/docs/editing#validation-order">validation order</Link>.
        </p>
        <ul>
          <li>
            Without <code>editor</code>, a column takes its kind from the original value: text
            pasted into a number cell is an error.
          </li>
          <li>
            Leaving a number editor saves even invalid text; <Keys>Escape</Keys> cancels.
          </li>
          <li>Only changed cells are checked. Loaded rows never show errors.</li>
          <li>
            Errors stay on their cells. Read <code>form.errors</code>; see{" "}
            <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>.
          </li>
        </ul>
      </DocsSection>

      <DocsSection title="Cell markers">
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
                The message of the active invalid cell, read through{" "}
                <code>aria-describedby</code>
              </>,
            ],
          ]}
        />
        <p>
          Colors come from <code>--gridly-color-changed-marker</code> and{" "}
          <code>--gridly-color-invalid-bg</code> (<Link href="/docs/theming">Theming</Link>).
        </p>
      </DocsSection>

      <DocsSection title="Reset the draft">
        <CodeBlock title="reset" code={resetCode} />
        <p>Undo history stays; steps that no longer fit the data are skipped.</p>
      </DocsSection>
    </DocsPage>
  );
}
