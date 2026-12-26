import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { ColumnMenuSketch } from "@/components/docs/column-menu-sketch";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import { ColumnsDemo } from "@/components/demos/columns-demo";
import { columnsDemoCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Columns",
  description:
    "The Gridly column menu, and how to resize, pin, move and hide columns.",
};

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

const columnCode = `const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", width: 220, minWidth: 120 },
  { id: "score", header: "Score", width: 120, maxWidth: 200 },
  // Stays where it is and keeps its width.
  { id: "id", header: "ID", reorderable: false, resizable: false },
];`;

export default function ColumnsDocsPage() {
  return (
    <DocsPage title="Columns" lead="Sort, filter, pin, move, hide and resize from each header menu.">
      <TopDemo hint="Name is pinned left and Status right. Scroll sideways, then try the three tasks.">
        <DemoTabs label="Columns" title="people.tsx" code={columnsDemoCode}>
          <ColumnsDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          { text: "Give each column an id and a header. Every setting is then on." },
          {
            text: "Set widths, or turn a setting off, on the column.",
            code: <CodeBlock title="columns.tsx" code={columnCode} />,
          },
        ]}
      />

      <DocsSection title="Column menu">
        <p>The dots in a header open it. A setting you turn off is left out.</p>
        <PictureList items={menuPicture} />
      </DocsSection>

      <DocsSection title="Widths">
        <p>Drag the edge of a header. Double-click the edge, or choose Fit to content.</p>
        <PictureList columns={2} items={widthPictures} />
      </DocsSection>

      <DocsSection title="Pinning">
        <p>
          Pin from the menu, or start pinned with <code>defaultColumnPinning</code>.
        </p>
        <PictureList columns={2} items={pinPictures} />
      </DocsSection>

      <DocsSection title="Order">
        <p>
          Drag a header, or use the Move arrows in the menu. Keys, copy, paste and fill follow the
          screen order.
        </p>
        <PictureList columns={2} items={orderPictures} />
      </DocsSection>

      <DocsSection title="Header groups">
        <p>
          Columns next to each other with the same <code>group</code> share a name above their
          headers. See it on <Link href="/docs/row-selection">Select rows</Link>.
        </p>
        <CodeBlock title="columns.tsx" code={groupCode} />
      </DocsSection>

      <DocsSection title="Hiding">
        <p>
          Hide column is in the menu. All columns brings one back. Hidden columns are skipped by
          keys, copy, paste and fill.
        </p>
        <PictureList columns={2} items={hidePictures} />
      </DocsSection>

      <DocsSection title="Wide grids">
        <p>
          From 30 shown columns, only the columns in view are drawn. Try 10,000 rows by 120 columns
          in the <Link href="/playground?columns=120">playground</Link>.
        </p>
        <PictureList items={widePictures} />
      </DocsSection>

      <DocsSection title="Keep the layout in your app">
        <p>
          Order, widths, pins and visibility are plain objects and arrays. Save them with the
          user&apos;s settings. See <Link href="/docs/controlled-state">Controlled state</Link>.
        </p>
        <CodeBlock title="members-grid.tsx" code={layoutCode} />
      </DocsSection>

      <Options
        head="Column field or prop"
        rows={[
          ["width", "Width at the start, in pixels.", "160"],
          [<code key="n">minWidth, maxWidth</code>, "Limits for resizing.", "60, no limit"],
          [
            <code key="n">resizable, pinnable, reorderable, hideable</code>,
            "Turn one setting off. With none left, the column has no menu.",
            "On",
          ],
          [
            <code key="n">sortable, filterable</code>,
            <>
              Add <Link href="/docs/sorting-filtering">sorting and filtering</Link> to the menu.
            </>,
            <>On, off</>,
          ],
          ["group", "A name above the header.", "None"],
          ["icon", "A decorative icon before the header text.", "None"],
          ["defaultColumnPinning", "Column IDs pinned left and right at the start.", "Nothing"],
          ["defaultColumnVisibility", "Columns hidden at the start, such as { email: false }.", "All shown"],
          ["columnVirtualization", "Draw only the columns in view.", "On from 30 columns"],
          ["columnOverscan", "Columns drawn beside the visible ones.", "3"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Do widths follow the content?",
            answer:
              "No. Fit to content sets the width once. If you changed the width before, the first double-click on the edge goes back to it and the next one fits.",
          },
          {
            question: "When do the callbacks fire?",
            answer: (
              <>
                <code>onColumnSizingChange</code> fires during a drag, so wait a moment before you
                send widths to a server. <code>onColumnOrderChange</code> fires once per move, with
                all column IDs. Columns missing from <code>columnOrder</code> follow in the order of{" "}
                <code>columns</code>.
              </>
            ),
          },
          {
            question: "What happens to a selection when a column is hidden?",
            answer:
              "A selected range that covered it shrinks. Going to an error from the error list shows the column again. One column always stays shown.",
          },
          {
            question: "Does undo or CSV export follow column changes?",
            answer: (
              <>
                Undo does not cover column changes. <code>exportCsv</code> follows the columns you
                pass; give it <code>columnVisibility</code> to leave hidden ones out, and{" "}
                <code>includeHiddenColumns: true</code> to keep them.
              </>
            ),
          },
          {
            question: "What do screen readers get in a wide grid?",
            answer: (
              <>
                <code>aria-colcount</code> and <code>aria-colindex</code>. Keys, selection, clipboard,
                fill and undo work on the data, so they reach columns that are not drawn. Find a cell
                by <code>data-column-index</code>, not by its place in the row.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
