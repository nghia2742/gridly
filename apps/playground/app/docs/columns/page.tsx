import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { ColumnMenuSketch } from "@/components/docs/column-menu-sketch";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import { ColumnsDemo } from "@/components/demos/columns-demo";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { columnsDemoCode } from "@/components/demos/demo-code";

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

const groupCode = `const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer" },
  { id: "price", header: "Price", group: "Amount" },
  { id: "tax", header: "Tax", group: "Amount" },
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
    how: "Drag the edge of a header, or set a width in the menu. Double-click the edge to fit the content.",
    fields: ["resizable", "width", "minWidth", "maxWidth"],
    fallback: "On. 160 px wide, at least 60 px.",
  },
  {
    name: "Pin",
    how: "Pin left or Pin right in the menu. Press it again to unpin.",
    fields: ["pinnable"],
    fallback: "On. Nothing is pinned.",
  },
  {
    name: "Order",
    how: "Drag a header with a mouse or pen, or use the Move arrows in the menu.",
    fields: ["reorderable"],
    fallback: "On. The order of your columns.",
  },
  {
    name: "Hide",
    how: "Hide column, or All columns in the menu.",
    fields: ["hideable"],
    fallback: "On. All columns are shown.",
  },
];

const rows = [
  ["Ada", "Data", "92"],
  ["Bo", "Ops", "78"],
  ["Cy", "Web", "88"],
];
const nameTeamScore: GridSketchProps["columns"] = [
  { label: "Name", width: 68 },
  { label: "Team", width: 68 },
  { label: "Score", width: 60, align: "right" },
];
const [name, team, score] = nameTeamScore as [
  GridSketchProps["columns"][number],
  GridSketchProps["columns"][number],
  GridSketchProps["columns"][number],
];

const menuPicture = [
  {
    title: "Column menu",
    caption: "The dots open it. Disallowed settings are left out.",
    wide: true,
    art: <ColumnMenuSketch view="settings" />,
  },
];

const widthPictures = [
  {
    title: "Drag the edge",
    caption: "Or set it in the menu. Double-click fits the content.",
    art: (
      <GridSketch
        columns={[{ ...name, width: 100 }, team]}
        rows={rows.map(([a, b]) => [a!, b!])}
        resize={0}
        pointer={[-1, 0, 1, 0.55]}
      />
    ),
  },
  {
    title: "Last one stretches",
    caption: "Spare room goes to the last column not pinned right.",
    art: (
      <GridSketch
        columns={[
          { label: "Name", width: 56 },
          { label: "Team", width: 56 },
          { label: "Score", width: 132 },
        ]}
        rows={rows}
        arrow={{ from: [1, 2, 0.35], to: [1, 2, 0.95] }}
      />
    ),
  },
];

const pinPictures = [
  {
    title: "Pinned stays put",
    caption: "Others scroll under it. Pin from the menu.",
    art: (
      <GridSketch
        columns={[{ ...name, pinned: true, width: 72 }, team, score]}
        rows={rows}
        arrow={{ from: [3, 2, 0.8], to: [3, 1, 0.1] }}
      />
    ),
  },
  {
    title: "Unpinned goes back",
    caption: "To its place in the order. A new pin sits next to the scrolling columns.",
    art: (
      <GridSketch
        columns={[
          { ...name, pinned: true, width: 72 },
          { label: "Score", pinned: true, width: 72 },
          team,
        ]}
        rows={rows.map(([a, b, c]) => [a!, c!, b!])}
      />
    ),
  },
];

const orderPictures = [
  {
    title: "Drag a header",
    caption: "A line shows the spot. It moves on release.",
    art: (
      <GridSketch
        columns={[name, team, { ...score, faded: true }]}
        rows={rows}
        dropAt={1}
        arrow={{ from: [-1, 2, 0.6, -0.3], to: [-1, 1, 0.05, -0.3] }}
        pointer={[-1, 1, 0.15, 0.6]}
      />
    ),
  },
  {
    title: "Pins keep sides",
    caption: "Moving never pins or unpins. The menu can move columns too.",
    art: (
      <GridSketch
        columns={[
          { ...name, pinned: true, width: 72 },
          { ...team, pinned: true, width: 72 },
          score,
        ]}
        rows={rows}
        arrow={{ from: [3, 0, 0.5], to: [3, 1, 0.5], both: true }}
      />
    ),
  },
];

const hidePictures = [
  {
    title: "Hide a column",
    caption: "Keys, copy, paste and fill skip it.",
    art: (
      <GridSketch
        columns={[name, { ...team, hidden: true }, score]}
        rows={rows}
        arrow={{ from: [1, 0, 0.6], to: [1, 2, 0.35] }}
      />
    ),
  },
  {
    title: "Bring it back",
    caption: "Press its eye under All columns. One always stays.",
    art: <ColumnMenuSketch view="columns" />,
  },
];

const widePictures = [
  {
    title: "Only visible columns mount",
    caption: "From 30 shown columns. Pinned ones are always mounted.",
    wide: true,
    art: (
      <GridSketch
        columns={[
          { label: "Name", width: 62, pinned: true },
          ...["B", "C", "D", "E", "F", "G", "H"].map((label) => ({ label, width: 34 })),
        ]}
        rows={["Ada", "Bo", "Cy"].map((person, row) => [
          person,
          ...[0, 1, 2, 3, 4, 5, 6].map((column) =>
            column >= 2 && column <= 4
              ? String(12 + row * 7 + column * 3)
              : { mark: "unmounted" as const },
          ),
        ])}
        view={[3, 5]}
      />
    ),
  },
];

export default function ColumnsDocsPage() {
  return (
    <DocsPage
      title="Columns"
      lead="Every header menu can sort, filter, pin, move, hide and resize. Each can be turned off or controlled."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Name is pinned left and Status right. Scroll sideways, then try the tasks below.
        </DemoCaption>
        <DemoTabs
          label="Columns"
          title="people.tsx"
          code={columnsDemoCode}
        >
          <ColumnsDemo />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Column menu">
        <PictureList items={menuPicture} />
        <Details summary="Column fields and defaults">
          <div className="table-scroll table-stack">
            <table>
              <thead>
                <tr>
                  <th>Setting</th>
                  <th className="sm:w-2/5">How the user does it</th>
                  <th>Column field, default</th>
                </tr>
              </thead>
              <tbody>
                {settings.map(({ name, how, fields, fallback }) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{how}</td>
                    <td>
                      {fields.map((field, index) => (
                        <Fragment key={field}>
                          {index > 0 ? ", " : null}
                          <code>{field}</code>
                        </Fragment>
                      ))}
                      . {fallback}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2">
            <code>sortable</code> (on) and <code>filterable</code> (off) add{" "}
            <Link href="/docs/sorting-filtering">sorting and filtering</Link> to the menu. With no
            setting left, there is no menu. <code>icon</code> adds a decorative icon before the
            header text; screen readers and CSV headers use the text only.
          </p>
        </Details>
      </DocsSection>

      <DocsSection title="Widths">
        <PictureList columns={2} items={widthPictures} />
        <p>
          Widths do not follow the content by themselves. &quot;Fit to content&quot; in the menu, or
          a double-click on the edge, sets the width once. If the width was changed before, the
          first double-click goes back to it as you set it, and the next one fits.
        </p>
        <CodeBlock title="columns.tsx" code={columnCode} />
      </DocsSection>

      <DocsSection title="Pinning">
        <PictureList columns={2} items={pinPictures} />
        <p>
          Start pinned with <code>defaultColumnPinning</code>: <code>left</code> and{" "}
          <code>right</code> list IDs from left to right.
        </p>
      </DocsSection>

      <DocsSection title="Order">
        <PictureList columns={2} items={orderPictures} />
        <p>
          Arrow keys, selection, copy, paste and fill follow the screen order. Undo does not cover
          column changes, and <code>exportCsv</code> follows the columns you pass to it.
        </p>
      </DocsSection>

      <DocsSection title="Header groups">
        <p>
          Give columns next to each other the same <code>group</code>, and they share a name above
          their headers. See it live on{" "}
          <Link href="/docs/row-selection">Row selection &amp; totals</Link>.
        </p>
        <CodeBlock title="columns.tsx" code={groupCode} />
        <p>A group is only a label. It has no menu and cannot be closed.</p>
      </DocsSection>

      <DocsSection title="Hiding">
        <PictureList columns={2} items={hidePictures} />
        <p>
          <code>exportCsv</code> leaves hidden columns out when you pass{" "}
          <code>columnVisibility</code>; add <code>includeHiddenColumns: true</code> to keep them.
        </p>
        <Details summary="Start hidden, and selections">
          Use <code>defaultColumnVisibility</code>, such as <code>{"{ email: false }"}</code>; a
          column that is missing or <code>true</code> is shown. Arrow keys, selection, copy, paste
          and fill skip hidden columns, and a selected range that covered one shrinks. Going to an
          error from the error list shows its column again. All columns has a checkbox for every
          column and a Show all button, so a hidden one comes back without its header.
        </Details>
      </DocsSection>

      <DocsSection title="Wide grids">
        <PictureList items={widePictures} />
        <p>
          Try 10,000 rows by 120 columns in the{" "}
          <Link href="/playground?columns=120">playground</Link>.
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
        <Details summary="Overscan, keys and screen readers">
          The grid mounts the columns in view, plus <code>columnOverscan</code> (default 3) on each
          side. Keyboard, selection, clipboard, fill and undo work on the data, so they reach
          unmounted columns; moving to one scrolls it into view. Screen readers get{" "}
          <code>aria-colcount</code> and <code>aria-colindex</code>. With virtualization on, find a
          cell by <code>data-column-index</code>, not its place in the row.
        </Details>
      </DocsSection>

      <DocsSection title="Keep the layout in your app">
        <p>
          Order, widths, pinning and visibility are plain objects and arrays: save them with user
          settings.
        </p>
        <CodeBlock title="members-grid.tsx" code={layoutCode} />
        <Details summary="When the callbacks fire">
          <code>onColumnSizingChange</code> is called during a drag, so wait a moment before you
          send widths to a server. <code>onColumnOrderChange</code> is called once per move, with
          all column IDs. Columns missing from <code>columnOrder</code> follow in the order of{" "}
          <code>columns</code>.
        </Details>
        <p>
          Shared rules: <Link href="/docs/controlled-state">Controlled state</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
