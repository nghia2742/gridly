import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Sorting and filtering",
  description: "Sort from the header, filter from the column menu, and control both from your app.",
};

const code = `import { useState } from "react";
import {
  Grid,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@niano/gridly";

type Member = { id: string; name: string; team: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", filterable: true },
  { id: "team", header: "Team", filterable: true, sortable: false },
  { id: "score", header: "Score" },
];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [sorting, setSorting] = useState<GridSortingState>([{ id: "score", desc: true }]);
  const [columnFilters, setColumnFilters] = useState<GridColumnFiltersState>([]);

  return (
    <Grid
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      sorting={sorting}
      onSortingChange={setSorting}
      columnFilters={columnFilters}
      onColumnFiltersChange={setColumnFilters}
    />
  );
}`;

export default function SortingFilteringDocsPage() {
  return (
    <DocsPage
      title="Sorting and filtering"
      lead="Click a header to sort by that column, and filter from its menu. Both change only what the grid shows, never the order of your data."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Click Name or Score to sort. Open the dots on Name or Team to filter. The line below the
          grid shows the state your app would receive.
        </DemoCaption>
        <DirectoryGridDemo showInspector />
      </DocsSection>

      <DocsSection title="Sorting">
        <p>
          Every column can be sorted unless it has <code>sortable: false</code>. Clicking the header
          goes through both directions and then back to unsorted; text starts ascending and numbers
          start descending. The column menu sets a direction directly. Sorting by one column
          replaces the previous one.
        </p>
      </DocsSection>

      <DocsSection title="Filtering">
        <p>
          Set <code>filterable: true</code> on a column to add a filter to its menu. It keeps rows
          whose value contains the text, ignoring case, and works on numbers too. Filters on several
          columns add up, and an icon in the header marks each filtered column. When no row is left,
          the grid shows &quot;No matching rows&quot;.
        </p>
      </DocsSection>

      <DocsSection title="Row identity">
        <p>
          Gridly follows rows by the ID from <code>getRowId</code>, not by position. After sorting,
          the active cell and the corners of the selection stay on the same rows. If a filter hides
          the row of the active cell, no cell is active. Edits, undo and <code>onSubmit</code>{" "}
          always work on your full data, in its own order.
        </p>
      </DocsSection>

      <DocsSection title="Controlled and uncontrolled">
        <p>
          By default the grid keeps this state itself. Set a starting point with{" "}
          <code>defaultSorting</code> and <code>defaultColumnFilters</code>, or pass{" "}
          <code>sorting</code> and <code>columnFilters</code> to keep it in your app:
        </p>
        <CodeBlock title="members-grid.tsx" code={code} />
        <p>
          Widths, pinning, order and visibility work the same way; see <Link href="/docs/columns">Columns</Link>
          . The exact types are in the <Link href="/docs/api#state-types">API reference</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
