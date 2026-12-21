import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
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
      lead="Seven kinds of grid state can live in your app or in the grid. Pass the controlled prop to own one yourself, or leave it out and let Gridly keep it."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Active cell, selection, sorting and filters of this grid are in component state. Click,
          sort or filter and watch the line below it.
        </DemoCaption>
        <DirectoryGridDemo showInspector />
      </DocsSection>

      <DocsSection title="State domains and props">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Domain</th>
                <th>Controlled prop</th>
                <th>Uncontrolled initial prop</th>
                <th>Change callback</th>
                <th>Default</th>
              </tr>
            </thead>
            <tbody>
              {domains.map(([domain, controlled, initial, callback, fallback]) => (
                <tr key={domain}>
                  <td>{domain}</td>
                  <td>
                    <code>{controlled}</code>
                  </td>
                  <td>
                    <code>{initial}</code>
                  </td>
                  <td>
                    <code>{callback}</code>
                  </td>
                  <td>
                    <code>{fallback}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          When the controlled prop is defined (including <code>null</code> or <code>[]</code>), its{" "}
          <code>default*</code> counterpart is ignored. Gridly never writes an internal copy for
          that domain; it calls the change callback with the complete proposed next value. If you
          reject the proposal by not updating the prop, the rendered UI stays on your controlled
          value.
        </p>
        <p>
          When the controlled prop is omitted, Gridly updates internal state immediately and still
          reports each change through the callback. Callbacks always receive a resolved next value,
          never an updater function. Treat arrays and ranges as immutable.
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
          <strong>Active cell:</strong> an uncontrolled active cell that is filtered out or removed
          resets to <code>null</code> and reports the change. A controlled <code>activeCell</code>{" "}
          that is not visible renders no active cell and is not auto-corrected during render.
        </p>
        <p>
          <strong>Selection:</strong> when <code>data</code> changes, the grid proposes an empty
          selection through <code>onCellSelectionChange</code>. A controlled selection stays as it
          is unless you accept that. A fill keeps its selection.
        </p>
        <p>
          <strong>Data:</strong> your app always owns <code>data</code>. A grid with editable columns keeps
          edits as a draft and hands them to <code>onSubmit</code>; pass a new <code>data</code>{" "}
          array, for example the saved rows, to start from them. The open editor and the undo
          history belong to the grid and cannot be controlled.
        </p>
        <p>
          <strong>Switching:</strong> a prop cannot change between controlled and uncontrolled while
          the grid is mounted. Give the grid a new <code>key</code> to switch. What each kind of
          state does is covered in{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>,{" "}
          <Link href="/docs/sorting-filtering">Sorting &amp; filtering</Link> and{" "}
          <Link href="/docs/columns">Columns</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
