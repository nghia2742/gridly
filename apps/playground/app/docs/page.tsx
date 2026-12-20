import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Getting started",
  description: "Install Gridly, import the optional theme, and render a typed React data grid.",
};

const quickStartCode = `import "@gridly/themes/styles.css";
import { Grid, type GridColumnDef } from "@gridly/react";

type Member = { id: string; name: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true, filterable: true },
  { id: "score", accessorKey: "score", header: "Score", editable: true, editor: "number" },
];

export function MembersGrid({
  members,
  onMembersChange,
}: {
  members: Member[];
  onMembersChange: (next: Member[]) => void;
}) {
  return (
    <Grid<Member>
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      onDataChange={onMembersChange}
    />
  );
}`;

const installCode = `corepack enable pnpm
pnpm install
pnpm --filter playground dev`;

const manifestCode = `{
  "dependencies": {
    "@gridly/react": "workspace:*",
    "@gridly/themes": "workspace:*",
    "react": "19.3.1",
    "react-dom": "19.3.1"
  }
}`;

export default function DocsGettingStartedPage() {
  return (
    <DocsPage
      title="Getting started with Gridly"
      lead="Gridly is a typed React data grid with spreadsheet interaction and a portable styling contract. This guide walks through installing it in the workspace, rendering your first grid, and choosing where to go next."
    >
      <DocsSection title="Installation">
        <p>
          Gridly is currently consumed as workspace packages inside this repository. The packages
          stay private until the release-preparation work is complete; the playground imports them
          through the same package exports a published consumer would use.
        </p>
        <p>
          Requirements are Node.js 22 or newer, pnpm 10.34.10 (provided through Corepack), and React
          19. Install workspace dependencies and start the playground with:
        </p>
        <CodeBlock title="Terminal" code={installCode} />
        <p>A consumer manifest links the packages with workspace specifiers:</p>
        <CodeBlock title="package.json" code={manifestCode} />
      </DocsSection>

      <DocsSection title="Render your first grid">
        <p>
          Pass consumer-owned rows through <code>data</code>, typed columns through{" "}
          <code>columns</code>, and stable row identity through <code>getRowId</code>. Import the
          optional stylesheet once in your app entry; without it the Grid still renders and scrolls,
          but is otherwise unstyled.
        </p>
        <CodeBlock title="members-grid.tsx" code={quickStartCode} />
        <p>
          <code>columns</code> accepts plain object-key accessors through <code>accessorKey</code>.
          Set <code>editable: true</code> to allow editing (double-click or F2) and{" "}
          <code>filterable: true</code> to add a header filter input. Committed edits build an
          immutable <code>next</code> array and hand it to <code>onDataChange</code>; Gridly never
          mutates the rows you pass in.
        </p>
      </DocsSection>

      <DocsSection title="Working example">
        <DemoCaption>
          The grid below is live. Double-click a cell to edit, click a header to sort, filter from
          the header input, drag to select, and use the clipboard shortcuts.
        </DemoCaption>
        <DirectoryGridDemo showThemeToggle />
      </DocsSection>

      <DocsSection title="Next steps">
        <ul>
          <li>
            <Link href="/docs/editing">Editing &amp; validation</Link> — text and number editors,
            validation order, commit and cancel behavior.
          </li>
          <li>
            <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link> — focus, range
            selection, keyboard shortcuts and TSV clipboard operations.
          </li>
          <li>
            <Link href="/docs/sorting-filtering">Sorting &amp; filtering</Link> — header sorting,
            filter inputs, and stable identity across reorders.
          </li>
          <li>
            <Link href="/docs/custom-cells">Custom cells &amp; editors</Link> — typed renderers and
            controlled custom editors.
          </li>
          <li>
            <Link href="/docs/controlled-state">Controlled state</Link> — consumer-authoritative
            state for focus, selection, sorting and filters.
          </li>
          <li>
            <Link href="/playground">Playground</Link> — the full interactive lab with controlled
            state, theming and CSV tools.
          </li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
