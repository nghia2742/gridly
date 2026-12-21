import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { ColumnsDemo } from "@/components/demos/columns-demo";

export const metadata: Metadata = {
  title: "Columns",
  description: "The Gridly column menu, and how to resize, pin, move and hide columns.",
};

const columnCode = `const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", icon: <PersonIcon />, width: 220, minWidth: 120, filterable: true },
  { id: "score", header: "Score", width: 120, maxWidth: 200 },
  // Stays where it is and keeps its width.
  { id: "id", header: "ID", reorderable: false, resizable: false },
];`;

const layoutCode = `import { useState } from "react";
import {
  Grid,
  type GridColumnDef,
  type GridColumnOrderState,
  type GridColumnPinningState,
  type GridColumnSizingState,
  type GridColumnVisibilityState,
} from "@niano/gridly";

type Member = { id: string; name: string; team: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name" },
  { id: "team", header: "Team" },
  { id: "score", header: "Score" },
];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [order, setOrder] = useState<GridColumnOrderState>([]);
  const [sizing, setSizing] = useState<GridColumnSizingState>({});
  const [visibility, setVisibility] = useState<GridColumnVisibilityState>({ team: false });
  const [pinning, setPinning] = useState<GridColumnPinningState>({
    left: ["name"],
    right: [],
  });

  return (
    <Grid
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      columnOrder={order}
      onColumnOrderChange={setOrder}
      columnSizing={sizing}
      onColumnSizingChange={setSizing}
      columnPinning={pinning}
      onColumnPinningChange={setPinning}
      columnVisibility={visibility}
      onColumnVisibilityChange={setVisibility}
    />
  );
}`;

const settings = [
  ["sortable", "Sort from the header and the menu. On by default."],
  ["filterable", "Filter from the menu. Off by default."],
  ["pinnable", "Pin from the menu. On by default."],
  ["reorderable", "Move by dragging the header or from the menu. On by default."],
  ["hideable", "Hide from the menu. On by default."],
  ["resizable", "Resize from the header edge or the menu. On by default."],
] as const;

export default function ColumnsDocsPage() {
  return (
    <DocsPage
      title="Columns"
      lead="Every header has a menu to sort, filter, pin, move, hide and resize its column. Each setting can be turned off per column or controlled from your app."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Name is pinned left and Status right; scroll sideways to see them stay. Drag a header to
          move it, drag its edge to resize it, or open the dots for everything else.
        </DemoCaption>
        <ColumnsDemo />
      </DocsSection>

      <DocsSection title="Column menu">
        <p>
          The dots at the right of a header open the menu. It leaves out the settings a column does
          not allow, and a column with none left has no menu. These fields on a column decide what
          it offers:
        </p>
        <DocsTable
          head={["Column field", "What it allows"]}
          rows={settings.map(([name, description]) => [
            <code key={name}>{name}</code>,
            description,
          ])}
        />
        <p>
          <Link href="/docs/sorting-filtering">Sorting &amp; filtering</Link> covers those two in
          detail.
        </p>
        <p>
          Set <code>icon</code> on a column to show an icon before its header text. It is decorative:
          screen readers and CSV headers use the text only.
        </p>
      </DocsSection>

      <DocsSection title="Widths">
        <p>
          Columns have fixed widths and do not follow their content. A column is 160 px wide unless
          you set <code>width</code>, and stays between <code>minWidth</code>, 60 px by default, and{" "}
          <code>maxWidth</code>. When all columns together are narrower than the grid, the last one
          that is not pinned right takes the remaining space.
        </p>
        <CodeBlock title="columns.tsx" code={columnCode} />
        <p>
          Drag the edge of a header to resize its column, and double-click the edge to go back to
          the original width. From the keyboard, type a width in the menu.
        </p>
      </DocsSection>

      <DocsSection title="Pinning">
        <p>
          A pinned column stays visible on its side while the others scroll. A newly pinned column
          goes next to the scrolling ones, and unpinning returns it to its place in the column
          order. Set the first pinned columns with <code>defaultColumnPinning</code>; its{" "}
          <code>left</code> and <code>right</code> list column IDs from left to right.
        </p>
      </DocsSection>

      <DocsSection title="Order">
        <p>
          Drag a header with a mouse or pen. A line shows where the column lands, and it moves when
          you release. On touch screens and from the keyboard, use Move left and Move right in the
          menu. Pinned columns change places only on their own side; moving never pins or unpins a
          column.
        </p>
        <p>
          Arrow keys, selection, copy, paste and fill follow the order on screen. Undo does not
          cover column changes, and <code>exportCsv</code> follows the columns you pass to it.
        </p>
      </DocsSection>

      <DocsSection title="Hiding">
        <p>
          Hide column in a header&apos;s menu hides that column. The same menu has a Columns list
          with a checkbox for every column, which is how a hidden column comes back, so it does not
          need its own header. One column always stays visible. Set the first hidden columns with{" "}
          <code>defaultColumnVisibility</code>, for example <code>{"{ email: false }"}</code>;{" "}
          <code>false</code> hides a column, and a column that is missing or <code>true</code> is
          shown. Set <code>hideable: false</code> on a column to keep it in view.
        </p>
        <p>
          Hidden columns are skipped by arrow keys, selection, copy, paste and fill, and a range
          that covered a column you hide shrinks to the columns left. The error list shows a hidden
          column again when you go to one of its errors. <code>exportCsv</code> leaves hidden
          columns out when you pass <code>columnVisibility</code>; add{" "}
          <code>includeHiddenColumns: true</code> to keep them.
        </p>
      </DocsSection>

      <DocsSection title="Wide grids">
        <p>
          From 30 shown columns the grid mounts only the columns in view, plus{" "}
          <code>columnOverscan</code> (default 3) on each side, the way it already does for rows.
          Pinned columns are always mounted. A grid with fewer columns renders every column, as
          before. Set <code>columnVirtualization</code> to <code>true</code> or <code>false</code>{" "}
          to decide yourself.
        </p>
        <p>
          Keyboard, selection, copy, paste, fill and undo work on the data, so they reach columns
          that are not in the DOM; moving to one mounts it and scrolls it into view. For screen
          readers the table sets <code>aria-colcount</code> and every cell{" "}
          <code>aria-colindex</code>, so the position is right although most columns are missing.
          With virtualization on, use <code>data-column-index</code> on a cell instead of its place
          in the row. Try 1,000 rows by 120 columns in the{" "}
          <Link href="/playground/wide">wide grid</Link>.
        </p>
        <CodeBlock
          title="wide-grid.tsx"
          code={`<Grid
  data={rows}
  columns={manyColumns}
  getRowId={(row) => row.id}
  defaultColumnPinning={{ left: ["name"], right: [] }}
  columnOverscan={5} // default 3
  columnVirtualization={false} // default: automatic from 30 columns
/>`}
        />
      </DocsSection>

      <DocsSection title="Keep the layout in your app">
        <p>
          Order, widths, pinning and visibility are plain objects and arrays, so you can save them with the
          user&apos;s settings. Pass the matching prop to control them.
        </p>
        <CodeBlock title="members-grid.tsx" code={layoutCode} />
        <p>
          <code>onColumnSizingChange</code> is called during a drag, so wait a moment before you
          send widths to a server. <code>onColumnOrderChange</code> is called once per move, with
          the IDs of all columns. Columns missing from <code>columnOrder</code> follow in the order
          of <code>columns</code>. See <Link href="/docs/controlled-state">Controlled state</Link>{" "}
          for the shared rules.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
