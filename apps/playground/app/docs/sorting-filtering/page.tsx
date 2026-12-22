import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Sorting and filtering",
  description: "Sort from the header, filter from the column menu, and control both from your app.",
};

const code = `const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", filterable: true },
  { id: "team", header: "Team", filterable: true, sortable: false },
  { id: "score", header: "Score" },
];

// Highest score first, showing only the Data team at the start.
<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  defaultSorting={[{ id: "score", desc: true }]}
  defaultColumnFilters={[{ id: "team", value: "Data" }]}
/>;`;

export default function SortingFilteringDocsPage() {
  return (
    <DocsPage
      title="Sorting and filtering"
      lead="Click a header to sort, and filter from its menu. Both change what the grid shows, never the order of your data."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Click Name or Score to sort, or open their dots to filter. The line below the grid shows
          what your app receives.
        </DemoCaption>
        <DirectoryGridDemo showInspector />
      </DocsSection>

      <DocsSection title="Sorting">
        <p>
          Columns sort unless they have <code>sortable: false</code>. Clicking goes through both
          directions, then unsorted. Text starts ascending, numbers descending.
        </p>
        <p>The menu sets a direction directly. Sorting by one column replaces the previous one.</p>
      </DocsSection>

      <DocsSection title="Filtering">
        <p>
          <code>filterable: true</code> adds a filter to the column menu. It keeps rows whose value
          contains the text, ignoring case, numbers included.
        </p>
        <p>
          Filters on several columns add up, and a header icon marks each one. With no row left,
          the grid shows &quot;No matching rows&quot;.
        </p>
      </DocsSection>

      <DocsSection title="Row identity">
        <p>
          Gridly follows rows by the ID from <code>getRowId</code>, so the active cell and the
          selection corners stay on their rows after sorting.
        </p>
        <p>
          If a filter hides the active cell&apos;s row, no cell is active. Edits, undo and{" "}
          <code>onSubmit</code> always use your full data, in its own order.
        </p>
      </DocsSection>

      <DocsSection title="Controlled and uncontrolled">
        <p>
          The grid keeps this state itself. Set a starting point with <code>defaultSorting</code>{" "}
          and <code>defaultColumnFilters</code>:
        </p>
        <CodeBlock title="members-grid.tsx" code={code} />
        <p>
          To hold it in your app, pass <code>sorting</code> and <code>columnFilters</code>, as in{" "}
          <Link href="/docs/controlled-state#examples">Controlled state</Link>. The types are in the{" "}
          <Link href="/docs/api#state-types">API reference</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
