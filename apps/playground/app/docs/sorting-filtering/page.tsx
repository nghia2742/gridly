import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Sorting and filtering",
  description: "Header sorting, column filter inputs and stable identity in Gridly.",
};

const code = `import { useState } from "react";
import {
  Grid,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@gridly/react";

type Member = { id: string; name: string; team: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", accessorKey: "name", header: "Name", filterable: true },
  { id: "team", accessorKey: "team", header: "Team", filterable: true },
  { id: "score", accessorKey: "score", header: "Score" },
];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [sorting, setSorting] = useState<GridSortingState>([]);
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
      lead="Sort by clicking a header control and filter from a header input. Sorting and filtering run against the final displayed row model, so virtualization and stable row identity stay coherent."
    >
      <DocsSection title="Enable sorting and filtering">
        <p>
          Every column header renders a button with a sort indicator. Clicking it — or pressing Enter or
          Space while focused — toggles ascending, descending and unsorted states, and{" "}
          <code>aria-sort</code> on the header cell reflects the current direction. Set <code>filterable: true</code>{" "}
          on a column to render a header filter input wired to that column&apos;s filter value.
        </p>
        <CodeBlock title="sortable and filterable columns" code={code} />
        <p>
          Rows are reordered or filtered by stable row IDs and column IDs. The active cell stays
          pinned to its identity when rows reorder; if its row is filtered out, focus clears. When no row
          matches, the grid shows &quot;No matching rows&quot;. Cell
          selection corners stay pinned by stable IDs across sorts and return when a filtered corner
          is shown again.
        </p>
      </DocsSection>

      <DocsSection title="Controlled and uncontrolled">
        <p>
          Sorting and filtering are uncontrolled by default. Provide <code>defaultSorting</code> or{" "}
          <code>defaultColumnFilters</code> to seed them, or pass <code>sorting</code> and{" "}
          <code>columnFilters</code> to keep ownership in your app. Callbacks receive the complete
          next array; if you reject an update by not writing the prop back, the rendered order and
          rows stay on your controlled value.
        </p>
        <p>
          <code>GridSortingState</code> is an array of <code>{"{ id, desc }"}</code> entries and{" "}
          <code>GridColumnFiltersState</code> is an array of <code>{"{ id, value }"}</code> entries.
          See <Link href="/docs/controlled-state">Controlled state</Link> for the shared ownership
          rules.
        </p>
      </DocsSection>

      <DocsSection title="Working example">
        <DemoCaption>
          Click Name or Score to sort, type in the Name or Team filter inputs, and watch the
          inspector reflect the controlled sorting and filter state.
        </DemoCaption>
        <DirectoryGridDemo showInspector />
      </DocsSection>

      <DocsSection title="Related guides">
        <p>
          Continue to <Link href="/docs/controlled-state">Controlled state</Link> or the{" "}
          <Link href="/docs/api">API reference</Link> for exact prop names and defaults.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
