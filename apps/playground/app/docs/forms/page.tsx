import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
import { FormDemo } from "@/components/demos/form-demo";

export const metadata: Metadata = {
  title: "Bulk-edit forms",
  description:
    "Edit a whole table as a form with useGridForm: track changed cells, keep invalid values as errors and reset the draft.",
};

const setupCode = `"use client";

import { Grid, useGridForm, type GridColumnDef } from "@niano/gridly";

type Product = { id: string; sku: string; name: string; stock: number };

// Defined once, outside the component, so changes are not worked out again on every render.
const columns: GridColumnDef<Product>[] = [
  { id: "sku", header: "SKU", editable: true },
  { id: "name", header: "Name", editable: true },
  { id: "stock", header: "Stock", editable: true, editor: "number" },
];
const getRowId = (row: Product) => row.id;

export function ProductForm({ products }: { products: Product[] }) {
  const form = useGridForm({ initialData: products, columns, getRowId });

  return (
    <>
      <p>{form.isDirty ? \`\${form.changes.length} changed cells\` : "No changes"}</p>
      <Grid {...form.gridProps} />
      <button onClick={() => form.reset()}>Discard changes</button>
    </>
  );
}`;

const shortCode = `<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveProducts(changedRows)}
/>`;

const actionsCode = `<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveProducts(changedRows)}
  renderActions={(form) => (
    <div className="toolbar">
      <span>{form.changes.length} changed</span>
      <button disabled={!form.canUndo} onClick={() => form.undo()}>Undo</button>
      <button disabled={!form.isDirty} onClick={() => form.reset()}>Discard</button>
      <button disabled={form.isSubmitting} onClick={() => form.submit()}>Save</button>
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
      lead="Treat the whole table as one form. Users paste, fill and type freely, Gridly keeps every value and marks the cells that changed or need fixing, and you save once."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Paste a few rows from a spreadsheet, type <code>abc</code> into Stock, or change a name.
          Changed cells get a mark in the corner; invalid ones get a wavy red line. Undo with{" "}
          <Keys>Ctrl/Cmd + Z</Keys>.
        </DemoCaption>
        <FormDemo />
      </DocsSection>

      <DocsSection title="The short way">
        <p>
          A grid with at least one <code>editable</code> column is already a form. Declare{" "}
          <code>onSubmit</code> and you get change tracking, error marks, undo, and a bar with the
          changed-cell count, Discard, Save and the error list. A grid with no editable column is a
          read-only table. Hide the bar with <code>actions={"{false}"}</code> or replace it with{" "}
          <code>renderActions</code>.
        </p>
        <CodeBlock title="product-form.tsx" code={shortCode} />
      </DocsSection>

      <DocsSection title="Replace the bar">
        <p>
          <code>renderActions</code> receives the form that <code>Grid</code> runs and replaces both
          the bar above the grid and the error list below it. What it returns is shown above the
          grid, so add <code>GridErrorList</code> yourself if you want one.
        </p>
        <CodeBlock title="product-form.tsx" code={actionsCode} />
        <p>
          To place something below the grid, or to use the form elsewhere on the page, set it up
          yourself as follows.
        </p>
      </DocsSection>

      <DocsSection title="Set up a form">
        <p>
          To build your own toolbar, run the form yourself. <code>useGridForm</code> holds the draft of the table. Spread its <code>gridProps</code>{" "}
          onto <code>Grid</code>: they pass <code>data</code>, <code>columns</code>,{" "}
          <code>getRowId</code>, <code>onDataChange</code> and the <code>form</code> binding.
          <code> getRowId</code> is required, because changes are matched to rows by ID.
        </p>
        <CodeBlock title="product-form.tsx" code={setupCode} />
        <p>
          The hook reads <code>initialData</code> once. Later changes to it are ignored until you
          call <code>reset</code>, so a refetch does not throw away what the user typed.
        </p>
      </DocsSection>

      <DocsSection title="Changed cells">
        <p>
          Changes are worked out by comparing the draft with the original rows, so an edit that is
          undone or typed back to its original value is no longer a change. Sorting and filtering
          never change them.
        </p>
        <CodeBlock title="changes" code={changesCode} />
      </DocsSection>

      <DocsSection title="Invalid values stay">
        <p>
          Paste, fill and cut write every value, and the invalid ones become errors on their cells. Users fix them in
          place instead of starting over. Errors use the same rules as{" "}
          <Link href="/docs/editing">Editing &amp; validation</Link>: <code>validate</code>, then{" "}
          <code>schema</code>, then the default for the cell kind. Each has a live example in{" "}
          <Link href="/docs/validation">Validation examples</Link>.
        </p>
        <ul>
          <li>
            A column without <code>editor</code> takes its kind from the original value, so text
            pasted into a number cell stays an error.
          </li>
          <li>
            The number editor is a text input, so it shows the text that failed. Leaving
            the editor saves the value; <Keys>Escape</Keys> still cancels.
          </li>
          <li>Only changed cells are checked. Rows you loaded as they are never show errors.</li>
          <li>
            Errors follow their cells through sorting, filtering, undo and redo. Read them from{" "}
            <code>form.errors</code>; see{" "}
            <Link href="/docs/form-errors-submit">Errors &amp; submit</Link>.
          </li>
        </ul>
      </DocsSection>

      <DocsSection title="Cell markers">
        <DocsTable
          head={["Class", "Shown on"]}
          rows={[
            [<code key="c">gridly-cell-changed</code>, "A cell whose value differs from the original"],
            [
              <code key="i">gridly-cell-invalid</code>,
              <>
                A cell with an error. It also gets <code>aria-invalid=&quot;true&quot;</code>.
              </>,
            ],
            [
              <code key="e">gridly-cell-error</code>,
              <>
                The message of the active invalid cell, linked with <code>aria-describedby</code>{" "}
                so screen readers announce it.
              </>,
            ],
          ]}
        />
        <p>
          Markers use a corner mark and a wavy line, not only color. Change their colors with{" "}
          <code>--gridly-color-changed-marker</code> and <code>--gridly-color-invalid-bg</code>; see{" "}
          <Link href="/docs/theming">Theming</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Reset the draft">
        <CodeBlock title="reset" code={resetCode} />
        <p>
          The grid&apos;s undo history stays after a reset. Steps that no longer fit the data are
          skipped, as after any change your app makes.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
