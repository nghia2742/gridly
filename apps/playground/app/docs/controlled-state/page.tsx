import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GridSketch } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import { StateOwner } from "@/components/docs/state-drawing";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { controlledCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Controlled and uncontrolled state",
  description:
    "Keep Gridly focus, selection, sorting, filters and column layout in your own state.",
};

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
  ["Selected rows", "rowSelection", "defaultRowSelection", "onRowSelectionChange", "[]"],
  ["Page", "pagination", "defaultPagination", "onPaginationChange", "No pages"],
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

const ownerPictures = [
  {
    title: "Your app owns",
    caption: (
      <>
        Pass <code>sorting</code>. The grid shows it and asks for changes.
      </>
    ),
    art: <StateOwner owner="app" />,
  },
  {
    title: "The grid owns",
    caption: (
      <>
        Start with <code>defaultSorting</code>. The grid updates itself.
      </>
    ),
    art: <StateOwner owner="grid" />,
  },
  {
    title: "No update, no change",
    caption: "If you pass sorting and ignore the callback, a click changes nothing.",
    wide: true,
    art: (
      <div className="flex flex-col items-center gap-2">
        <GridSketch
          columns={[{ label: "Name" }, { label: "Score", width: 84, sort: "none" }]}
          rows={[
            ["Ada", "78"],
            ["Bo", "92"],
            ["Cy", "64"],
          ]}
          pointer={[-1, 1, 0.93, 0.55]}
        />
        <span className="text-sm font-semibold">After the click: same order</span>
      </div>
    ),
  },
];

export default function ControlledStateDocsPage() {
  return (
    <DocsPage
      title="Controlled and uncontrolled state"
      lead="Nine kinds of grid state can live in your app or in the grid."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          This grid&apos;s state lives in the page. Use the grid and watch the line below.
        </DemoCaption>
        <DemoTabs
          label="Controlled state"
          title="controlled.tsx"
          code={controlledCode}
        >
          <DirectoryGridDemo showInspector />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="State domains and props">
        <PictureList columns={2} items={ownerPictures} />
        <div className="table-scroll table-stack text-sm">
          <table>
            <thead>
              <tr>
                <th>Domain, default</th>
                <th>Controlled prop, initial prop, callback</th>
              </tr>
            </thead>
            <tbody>
              {domains.map(([domain, controlled, initial, callback, fallback]) => (
                <tr key={domain}>
                  <td>
                    {domain} <code className="font-normal whitespace-nowrap">{fallback}</code>
                  </td>
                  <td>
                    <span className="flex flex-wrap gap-x-3 gap-y-0.5">
                      <code>{controlled}</code>
                      <code>{initial}</code>
                      <code>{callback}</code>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          A controlled prop wins when defined, even <code>null</code> or <code>[]</code>, and its{" "}
          <code>default*</code> prop is ignored.
        </p>
        <p>
          Callbacks get the complete next value, never an updater function.{" "}
          <strong>Do not mutate arrays or ranges.</strong>
        </p>
      </DocsSection>

      <DocsSection title="Examples">
        <p>
          The Code tab of <a href="#try-it">Try it</a> keeps the state in your page. This passes
          starting values only, with the grid in charge afterwards:
        </p>
        <CodeBlock title="uncontrolled.tsx" code={uncontrolledCode} />
      </DocsSection>

      <DocsSection title="Edge cases">
        <p>
          A mounted grid cannot switch a prop between controlled and uncontrolled. Give it a new{" "}
          <code>key</code>.
        </p>
        <p>
          Your app always owns <code>data</code>. An editable grid keeps edits as a{" "}
          <Link href="/docs/forms">draft</Link> for <code>onSubmit</code>; pass new{" "}
          <code>data</code>, such as the saved rows, to start from it.
        </p>
        <p>The open editor and undo history cannot be controlled.</p>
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
