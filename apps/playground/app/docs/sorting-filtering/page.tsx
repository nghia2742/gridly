import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Sorting and filtering",
  description: "Header sorting, the column menu, pinning, widths and stable identity in Gridly.",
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
      lead="Sort by clicking a header control and filter from the column menu. Sorting and filtering run against the final displayed row model, so virtualization and stable row identity stay coherent."
    >
      <DocsSection title="Enable sorting and filtering">
        <p>
          Every column header renders a button with a sort indicator. Clicking it — or pressing Enter or
          Space while focused — toggles ascending, descending and unsorted states, and{" "}
          <code>aria-sort</code> on the header cell reflects the current direction. Set <code>filterable: true</code>{" "}
          on a column to add a filter to the menu that opens from the dots in its header. A filter keeps rows
          whose value contains the text, ignoring case.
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

      <DocsSection title="Pin, resize and move columns">
        <p>
          The column menu also pins a column to the left or right, where it stays visible while the
          others scroll. Drag the edge of a header to resize its column, double-click the edge to
          reset it, or type a width in the menu. Set <code>width</code>, <code>minWidth</code> and{" "}
          <code>maxWidth</code> on a column, and turn a setting off with{" "}
          <code>sortable: false</code>, <code>pinnable: false</code>,{" "}
          <code>reorderable: false</code> or <code>resizable: false</code>.
        </p>
        <p>
          Drag a header with a mouse or pen to move its column; Escape cancels the drag. With touch
          or the keyboard, use Move left and Move right in the column menu. Pinned columns move
          within their own side.
        </p>
        <p>
          Keyboard movement, selection, copy, paste and fill follow the displayed column order.{" "}
          <code>columnPinning</code>, <code>columnSizing</code> and <code>columnOrder</code> can be
          controlled like sorting and filters.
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
          Click Name or Score to sort, open the Name or Team menu to filter, and watch the
          line below the grid reflect the controlled sorting and filter state.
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
