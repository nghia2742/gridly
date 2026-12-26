import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GridSketch } from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import { StateOwner } from "@/components/docs/state-drawing";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { controlledCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Controlled state",
  description:
    "Keep Gridly focus, selection, sorting, filters and column layout in your own state.",
};

const controlledSorting = `const [sorting, setSorting] = useState<GridSortingState>([]);

<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  sorting={sorting}
  onSortingChange={setSorting}
/>`;

const startingSorting = `<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  defaultSorting={[{ id: "name", desc: true }]}
/>`;

/** Each state, what it is and what it starts as. */
const states = [
  ["activeCell", "The cell with focus.", "null"],
  ["cellSelection", "The selected cells.", "[]"],
  ["rowSelection", "The ticked rows.", "[]"],
  ["pagination", "The page and its size.", "No pages"],
  ["sorting", "The sorted columns.", "[]"],
  ["columnFilters", "The column filters.", "[]"],
  ["columnSizing", "The column widths.", "{}"],
  ["columnPinning", "The pinned columns.", "{ left: [], right: [] }"],
  ["columnOrder", "The column order.", "[]"],
  ["columnVisibility", "The hidden columns.", "{}"],
] as const;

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
      title="Controlled state"
      lead="Keep sorting, selection, filters and columns in your app, or let the grid keep them."
    >
      <TopDemo hint="Select cells, sort or filter a column, and watch the line below the grid.">
        <DemoTabs label="Controlled state" title="controlled.tsx" code={controlledCode}>
          <DirectoryGridDemo showInspector />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                To keep a state in your app, pass its value and its callback.{" "}
                <strong>Set a new value, never mutate the old one.</strong>
              </>
            ),
            code: <CodeBlock title="controlled.tsx" code={controlledSorting} />,
          },
          {
            text: (
              <>
                To set only the start, pass the <code>default*</code> prop. The grid is in charge
                afterwards.
              </>
            ),
            code: <CodeBlock title="uncontrolled.tsx" code={startingSorting} />,
          },
          {
            text: (
              <>
                Every state in <a href="#options">Options</a> works like this: <code>sorting</code>,{" "}
                <code>defaultSorting</code> and <code>onSortingChange</code>.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Who owns the state" anchors={["state-domains-and-props", "examples"]}>
        <PictureList columns={2} items={ownerPictures} />
      </DocsSection>

      <Options
        head="State"
        rows={states.map(([name, does, fallback]) => [
          name,
          does,
          <code key={name}>{fallback}</code>,
        ])}
      />

      <GoodToKnow
        items={[
          {
            question: "Which wins, the prop or its default?",
            id: "edge-cases",
            answer: (
              <>
                The controlled prop, whenever it is defined, even as <code>null</code> or{" "}
                <code>[]</code>. Its <code>default*</code> prop is then ignored.
              </>
            ),
          },
          {
            question: "What does a callback get?",
            answer: "The complete next value, never an updater function.",
          },
          {
            question: "Can a grid switch between controlled and uncontrolled?",
            answer: (
              <>
                Not while it is mounted. Give it a new <code>key</code>.
              </>
            ),
          },
          {
            question: "Can the data be uncontrolled?",
            answer: (
              <>
                No, your app always owns <code>data</code>. An editable grid keeps edits as a{" "}
                <Link href="/docs/forms">draft</Link> for <code>onSubmit</code>. Pass new{" "}
                <code>data</code>, such as the saved rows, to start from it.
              </>
            ),
          },
          {
            question: "Can I control the open editor or undo history?",
            answer: "No.",
          },
          {
            question: "What if the active cell is filtered out, removed or hidden?",
            answer: (
              <>
                An uncontrolled one becomes <code>null</code> and is reported. A controlled one is
                not shown and not corrected.
              </>
            ),
          },
          {
            question: "What happens to the selection when the data changes?",
            answer: (
              <>
                The grid proposes an empty one through <code>onCellSelectionChange</code>. A
                controlled selection stays unless you accept it. A drag to fill keeps its selection,
                unless it changes a sorted or filtered column.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
