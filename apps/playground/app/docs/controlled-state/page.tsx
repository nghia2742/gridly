import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Controlled and uncontrolled state",
  description: "Single-owner state contracts for Gridly focus, selection, sorting and filtering.",
};

const controlledCode = `import { useState } from "react";
import {
  Grid,
  type GridColumnDef,
  type GridColumnFiltersState,
  type GridSortingState,
} from "@gridly/react";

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
  ["Pinned columns", "columnPinning", "defaultColumnPinning", "onColumnPinningChange", "{ left: [], right: [] }"],
  ["Column order", "columnOrder", "defaultColumnOrder", "onColumnOrderChange", "[]"],
];

export default function ControlledStateDocsPage() {
  return (
    <DocsPage
      title="Controlled and uncontrolled state"
      lead="Each interaction domain has one authoritative owner. Pass the controlled prop to own the state in your app, or omit it and let Gridly own internal state seeded from default*. No domain keeps a second writable copy."
    >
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

      <DocsSection title="Controlled sorting and filtering">
        <CodeBlock title="controlled state in your component" code={controlledCode} />
        <CodeBlock title="uncontrolled defaults" code={uncontrolledCode} />
        <p>
          <strong>Active cell edge:</strong> uncontrolled focus that becomes invisible resets to{" "}
          <code>null</code> and reports the change. A controlled <code>activeCell</code> that is not
          visible renders no active cell and is not auto-corrected during render.
        </p>
        <p>
          <strong>Selection reset edge:</strong> the TanStack V9 data-change selection reset becomes
          an <code>onCellSelectionChange</code> proposal, so a controlled consumer decides whether
          to accept it.
        </p>
        <p>
          <strong>Source data:</strong> <code>data</code> remains consumer-authoritative through{" "}
          <code>onDataChange</code> with no internal writable copy. If you do not update{" "}
          <code>data</code>, the editor still closes and the Grid keeps rendering the previous
          rows. The editing session itself stays Gridly-internal and is not a controlled domain.
        </p>
      </DocsSection>

      <DocsSection title="Working example">
        <DemoCaption>
          This grid controls active cell, selection, sorting and filters in component state. Edit
          a cell, sort, select or filter and watch the line below it update with the same values
          passed to Gridly.
        </DemoCaption>
        <DirectoryGridDemo showInspector />
      </DocsSection>

      <DocsSection title="Related guides">
        <p>
          See <Link href="/docs/sorting-filtering">Sorting &amp; filtering</Link> and{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link> for the
          interactions these state domains drive.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
