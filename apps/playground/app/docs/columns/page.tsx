import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { ColumnsDemo } from "@/components/demos/columns-demo";

export const metadata: Metadata = {
  title: "Columns",
  description: "The Gridly column menu, and how to resize, pin, move and hide columns.",
};

const columnCode = `const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", width: 220, minWidth: 120 },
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

type Member = { id: string; name: string; team: string };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name" },
  { id: "team", header: "Team" },
];

export function MembersGrid({ rows }: { rows: Member[] }) {
  const [order, setOrder] = useState<GridColumnOrderState>([]);
  const [sizing, setSizing] = useState<GridColumnSizingState>({});
  const [visibility, setVisibility] =
    useState<GridColumnVisibilityState>({ team: false });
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
  {
    name: "Width",
    how: "Drag the edge of a header, or type a width in the menu. Double-click the edge to reset.",
    fields: ["resizable", "width", "minWidth", "maxWidth"],
    fallback: "On. 160 px wide, at least 60 px.",
  },
  {
    name: "Pin",
    how: "Pin left, Pin right or Unpin in the menu.",
    fields: ["pinnable"],
    fallback: "On. Nothing is pinned.",
  },
  {
    name: "Order",
    how: "Drag a header with a mouse or pen, or use Move left and Move right in the menu.",
    fields: ["reorderable"],
    fallback: "On. The order of your columns.",
  },
  {
    name: "Hide",
    how: "Hide column, or the Columns list in the menu.",
    fields: ["hideable"],
    fallback: "On. All columns are shown.",
  },
];

/** Names a value on phones, where the table shows one block per setting. */
function PhoneLabel({ children }: { children: string }) {
  return <span className="text-muted-foreground sm:hidden">{children}: </span>;
}

export default function ColumnsDocsPage() {
  return (
    <DocsPage
      title="Columns"
      lead="Every header has a menu to sort, filter, pin, move, hide and resize its column. Each can be turned off or controlled."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Name is pinned left and Status right. Scroll sideways, then try the tasks below.
        </DemoCaption>
        <ColumnsDemo />
      </DocsSection>

      <DocsSection title="Column menu">
        <p>
          The dots at the right of a header open the menu. A setting the column does not allow is
          left out; with none left, there is no menu.
        </p>
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Setting</th>
                <th className="sm:w-2/5">How the user does it</th>
                <th>Column field</th>
                <th>By default</th>
              </tr>
            </thead>
            <tbody>
              {settings.map(({ name, how, fields, fallback }) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td>{how}</td>
                  <td>
                    <PhoneLabel>Column field</PhoneLabel>
                    {fields.map((field, index) => (
                      <Fragment key={field}>
                        {index > 0 ? ", " : null}
                        <code>{field}</code>
                      </Fragment>
                    ))}
                  </td>
                  <td>
                    <PhoneLabel>By default</PhoneLabel>
                    {fallback}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <code>sortable</code> (on) and <code>filterable</code> (off) add{" "}
          <Link href="/docs/sorting-filtering">sorting and filtering</Link> to the menu.
        </p>
        <p>
          Set <code>icon</code> on a column for a decorative icon before its header text. Screen
          readers and CSV headers use the text only.
        </p>
      </DocsSection>

      <DocsSection title="Widths">
        <p>
          Columns have fixed widths and do not follow their content. When together they are
          narrower than the grid, the last one not pinned right takes the rest.
        </p>
        <CodeBlock title="columns.tsx" code={columnCode} />
      </DocsSection>

      <DocsSection title="Pinning">
        <p>
          A pinned column stays visible on its side while the others scroll. A newly pinned one
          goes next to the scrolling columns; unpinning returns it to its place in the order.
        </p>
        <p>
          Start with pinned columns through <code>defaultColumnPinning</code>. Its <code>left</code>{" "}
          and <code>right</code> list column IDs from left to right.
        </p>
      </DocsSection>

      <DocsSection title="Order">
        <p>
          A line shows where a dragged column lands, and it moves on release. Pinned columns change
          places only on their own side; moving never pins or unpins.
        </p>
        <p>
          Arrow keys, selection, copy, paste and fill follow the order on screen. Undo does not
          cover column changes, and <code>exportCsv</code> follows the columns you pass to it.
        </p>
      </DocsSection>

      <DocsSection title="Hiding">
        <p>
          The Columns list has a checkbox for every column, so a hidden one comes back without its
          header. One column always stays visible.
        </p>
        <p>
          Start with hidden columns through <code>defaultColumnVisibility</code>, such as{" "}
          <code>{"{ email: false }"}</code>. A column that is missing or <code>true</code> is shown.
        </p>
        <p>
          Arrow keys, selection, copy, paste and fill skip hidden columns, and a selected range
          that covered one shrinks. Going to an error from the error list shows its column again.
        </p>
        <p>
          <code>exportCsv</code> leaves hidden columns out when you pass{" "}
          <code>columnVisibility</code>; add <code>includeHiddenColumns: true</code> to keep them.
        </p>
      </DocsSection>

      <DocsSection title="Wide grids">
        <p>
          From 30 shown columns, the grid mounts only those in view, plus{" "}
          <code>columnOverscan</code> (default 3) on each side. Pinned columns are always mounted.
        </p>
        <p>
          Keyboard, selection, clipboard, fill and undo work on the data, so they reach unmounted
          columns. Moving to one scrolls it into view.
        </p>
        <p>
          Screen readers get <code>aria-colcount</code> and <code>aria-colindex</code>. With
          virtualization on, find a cell by <code>data-column-index</code>, not its place in the
          row. Try 1,000 rows by 120 columns in the <Link href="/playground/wide">wide grid</Link>.
        </p>
        <CodeBlock
          title="wide-grid.tsx"
          code={`<Grid
  data={rows}
  columns={manyColumns}
  getRowId={(row) => row.id}
  defaultColumnPinning={{ left: ["name"], right: [] }}
  columnOverscan={5} // default 3
  columnVirtualization={false} // default: on from 30 columns
/>`}
        />
      </DocsSection>

      <DocsSection title="Keep the layout in your app">
        <p>
          Order, widths, pinning and visibility are plain objects and arrays, so you can save them
          with the user&apos;s settings.
        </p>
        <CodeBlock title="members-grid.tsx" code={layoutCode} />
        <p>
          <code>onColumnSizingChange</code> is called during a drag, so wait a moment before you
          send widths to a server. <code>onColumnOrderChange</code> is called once per move, with
          all column IDs.
        </p>
        <p>
          Columns missing from <code>columnOrder</code> follow in the order of <code>columns</code>.
          The shared rules are in <Link href="/docs/controlled-state">Controlled state</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
