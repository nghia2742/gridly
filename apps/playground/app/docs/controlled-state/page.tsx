import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Controlled and uncontrolled state",
  description:
    "Keep Gridly focus, selection, sorting, filters and column layout in your own state.",
};

const controlledCode = `import { useState } from "react";
import {
  Grid,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@niano/gridly";

type Member = { id: string; name: string };

const columns: GridColumnDef<Member>[] = [
  { id: "name", accessorKey: "name", header: "Name", filterable: true },
];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [sorting, setSorting] = useState<GridSortingState>([]);
  const [columnFilters, setColumnFilters] =
    useState<GridColumnFiltersState>([]);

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

const uncontrolledCode = `<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  defaultSorting={[{ id: "name", desc: true }]}
  defaultColumnFilters={[{ id: "name", value: "Ma" }]}
  defaultActiveCell={{ rowId: "m1", columnId: "name" }}
  onActiveCellChange={(next) => console.log("focus", next)}
/>`;

const domains = [
  ["Active cell", "activeCell", "defaultActiveCell", "onActiveCellChange", "null"],
  ["Cell selection", "cellSelection", "defaultCellSelection", "onCellSelectionChange", "[]"],
  ["Sorting", "sorting", "defaultSorting", "onSortingChange", "[]"],
  ["Column filters", "columnFilters", "defaultColumnFilters", "onColumnFiltersChange", "[]"],
  ["Column widths", "columnSizing", "defaultColumnSizing", "onColumnSizingChange", "{}"],
  [
    "Pinned columns",
    "columnPinning",
    "defaultColumnPinning",
    "onColumnPinningChange",
    "{ left: [], right: [] }",
  ],
  ["Column order", "columnOrder", "defaultColumnOrder", "onColumnOrderChange", "[]"],
  [
    "Column visibility",
    "columnVisibility",
    "defaultColumnVisibility",
    "onColumnVisibilityChange",
    "{}",
  ],
];

export default function ControlledStateDocsPage() {
  return (
    <DocsPage
      title="Controlled and uncontrolled state"
      lead="Eight kinds of grid state can live in your app or in the grid. Pass the controlled prop to own one yourself."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          This grid&apos;s active cell, selection, sorting and filters are in component state. Use it
          and watch the line below.
        </DemoCaption>
        <DirectoryGridDemo showInspector />
      </DocsSection>

      <DocsSection title="State domains and props">
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Domain</th>
                <th>Controlled prop, initial prop, callback</th>
                <th>Default</th>
              </tr>
            </thead>
            <tbody>
              {domains.map(([domain, controlled, initial, callback, fallback]) => (
                <tr key={domain}>
                  <td>{domain}</td>
                  <td>
                    <code>{controlled}</code>
                    <br />
                    <code>{initial}</code>
                    <br />
                    <code>{callback}</code>
                  </td>
                  <td>
                    <span className="text-muted-foreground sm:hidden">Default: </span>
                    <code>{fallback}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          A controlled prop wins when it is defined, even <code>null</code> or <code>[]</code>, and
          its <code>default*</code> prop is ignored. If you do not update it, the grid does not
          change.
        </p>
        <p>
          Without it, the grid updates itself. Either way, callbacks get the complete next value,
          never an updater function. Do not mutate arrays or ranges.
        </p>
      </DocsSection>

      <DocsSection title="Examples">
        <p>Sorting and filters in your own state:</p>
        <CodeBlock title="controlled.tsx" code={controlledCode} />
        <p>Starting values only, with the grid in charge afterwards:</p>
        <CodeBlock title="uncontrolled.tsx" code={uncontrolledCode} />
      </DocsSection>

      <DocsSection title="Edge cases">
        <p>
          A prop cannot switch between controlled and uncontrolled while the grid is mounted. Give
          the grid a new <code>key</code> to switch.
        </p>
        <p>
          Your app always owns <code>data</code>. An editable grid keeps edits as a{" "}
          <Link href="/docs/forms">draft</Link> for <code>onSubmit</code>; pass new{" "}
          <code>data</code>, such as the saved rows, to start from it.
        </p>
        <p>The open editor and the undo history cannot be controlled.</p>
        <Details summary="Active cell and selection after a change">
          <p>
            An uncontrolled active cell that is filtered out, removed or hidden becomes{" "}
            <code>null</code> and is reported. A controlled one is not shown and not corrected.
          </p>
          <p className="mt-2">
            New <code>data</code> proposes an empty selection through{" "}
            <code>onCellSelectionChange</code>; a controlled selection stays unless you accept it. A
            drag to fill keeps its selection, unless it changes a sorted or filtered column.
          </p>
        </Details>
      </DocsSection>
    </DocsPage>
  );
}
