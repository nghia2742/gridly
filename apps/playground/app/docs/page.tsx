import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, Keys } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Getting started",
  description: "Install Gridly, import the optional theme, and render a typed React data grid.",
};

const quickStartCode = `"use client";

import { useState } from "react";
import { Grid, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";

type Member = { id: string; name: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true, filterable: true },
  { id: "score", header: "Score", editable: true, editor: "number" },
];

export function MembersGrid({ initialMembers }: { initialMembers: Member[] }) {
  return (
    <Grid
      data={initialMembers}
      columns={columns}
      getRowId={(row) => row.id}
      onSubmit={({ changedRows }) => saveMembers(changedRows)}
    />
  );
}`;

const installCode = `npm install @niano/gridly @niano/gridly-themes
# only if you pass a Zod schema to a column:
npm install zod`;

export default function DocsGettingStartedPage() {
  return (
    <DocsPage
      title="Getting started with Gridly"
      lead="Gridly is a typed React data grid that edits like a spreadsheet: select, paste, fill, validate and undo, over thousands of rows."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          This grid is live. Double-click a cell or press <Keys>F2</Keys> to edit it, click a header
          to sort, and open the dots in a header to filter, pin, move or resize its column.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Installation">
        <p>
          Install Gridly and its optional stylesheet. Your app provides React 19 through{" "}
          <code>react</code> and <code>react-dom</code>. Gridly is ESM only.
        </p>
        <CodeBlock title="Terminal" code={installCode} />
        <p>
          Want to try it before you install anything?{" "}
          <a
            href="https://stackblitz.com/github/nghia2742/gridly/tree/main/examples/stackblitz?file=src/App.tsx"
            target="_blank"
            rel="noreferrer"
          >
            Open the example in StackBlitz
          </a>
          : a small editable grid with validation, an error list and a save button, built from the
          published package.
        </p>
        <p>
          Gridly is at 0.x: until 1.0, a minor version can change the API. The changelog is in the
          repository.
        </p>
      </DocsSection>

      <DocsSection title="Render your first grid">
        <p>
          Pass your rows, your columns, and a function that returns a stable ID for a row. Import
          the stylesheet once in your app; without it the grid works but has almost no styling.
        </p>
        <CodeBlock title="members-grid.tsx" code={quickStartCode} />
        <ul>
          <li>
            A column reads the field named by its <code>id</code>. Set <code>accessorKey</code> when
            the field has another name.
          </li>
          <li>
            <code>editable: true</code> allows editing, paste, cut and fill in a column.{" "}
            <code>filterable: true</code> adds a filter to its menu.
          </li>
          <li>
            A grid with an editable column is a form: edits stay a draft, and{" "}
            <code>onSubmit</code> receives every change when the user saves. Gridly never changes
            the rows you pass in. A grid with no editable column is a read-only table.
          </li>
          <li>
            <code>getRowId</code> keeps selection and undo on the right rows. Without it, IDs come
            from the position of a row when the grid first sees it.
          </li>
          <li>
            In Next.js, render the grid from a file that starts with{" "}
            <code>&quot;use client&quot;</code>, because some of its props are functions.
          </li>
        </ul>
      </DocsSection>

      <DocsSection title="Current limits">
        <ul>
          <li>The grid is 400 px high unless you pass <code>height</code>, and scrolls inside.</li>
          <li>
            Rows are virtual, columns are not: only visible rows are in the page, with all their
            columns.
          </li>
          <li>
            Outside a <Link href="/docs/forms">form</Link>, an invalid value rejects the whole
            edit, paste or fill. Async checks run in forms only.
          </li>
          <li>The default theme is light only. A dark one is a set of tokens you override.</li>
          <li>There is no column hiding, row grouping or formula support.</li>
        </ul>
      </DocsSection>

      <DocsSection title="Next steps">
        <ul>
          <li>
            <Link href="/docs/editing">Editing &amp; validation</Link>: check values before they
            reach your data.
          </li>
          <li>
            <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>: paste from a
            spreadsheet.
          </li>
          <li>
            <Link href="/docs/columns">Columns</Link>: widths, pinning and order.
          </li>
          <li>
            <Link href="/docs/forms">Bulk-edit forms</Link>: edit a table as a form and save once.
          </li>
          <li>
            <Link href="/playground">Playground</Link>: every feature in one 10,000-row grid.
          </li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
