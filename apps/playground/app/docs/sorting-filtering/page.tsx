import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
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

const active = (text: string): SketchCell => ({ text, mark: ["active", "selected"] });

const nameScore = (sort: "none" | "asc" | "desc"): GridSketchProps["columns"] => [
  { label: "Name", width: 56 },
  { label: "Score", width: 84, sort },
];
const source = [
  ["Ada", "78"],
  ["Bo", "92"],
  ["Cy", "64"],
];
const highest = [source[1]!, source[0]!, source[2]!];
const lowest = [source[2]!, source[0]!, source[1]!];

const clickSteps = [
  {
    title: "1. Highest first",
    caption: "A first click on numbers. Text starts ascending.",
    art: <GridSketch columns={nameScore("desc")} rows={highest} pointer={[-1, 1, 0.92, 0.6]} />,
  },
  {
    title: "2. Lowest first",
    caption: "A second click flips it.",
    art: <GridSketch columns={nameScore("asc")} rows={lowest} pointer={[-1, 1, 0.92, 0.6]} />,
  },
  {
    title: "3. Unsorted",
    caption: "A third click restores your data's order.",
    art: <GridSketch columns={nameScore("none")} rows={source} pointer={[-1, 1, 0.92, 0.6]} />,
  },
];

/** A drawing with a word under it. */
function Labelled({ label, ...sketch }: GridSketchProps & { label: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <GridSketch {...sketch} />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

const filterPictures = [
  {
    title: "Type to filter",
    caption: (
      <>
        With <code>filterable: true</code>, rows that contain the text stay. Case does not matter,
        and numbers work too.
      </>
    ),
    wide: true,
    art: (
      <BeforeAfter
        before={
          <Labelled
            label="All"
            columns={[{ label: "Name", width: 72, dots: true }, { label: "Team" }]}
            rows={[
              ["Ada", "Data"],
              ["Bo", "Ops"],
              ["Dana", "Web"],
              ["Cy", "QA"],
            ]}
          />
        }
        after={
          <Labelled
            label="Name filter: da"
            columns={[{ label: "Name", width: 92, filtered: true, dots: true }, { label: "Team" }]}
            rows={[
              ["Ada", "Data"],
              ["Dana", "Web"],
            ]}
          />
        }
      />
    ),
  },
  {
    title: "Filters add up",
    caption: "Every filter must match. A header icon marks each.",
    art: (
      <GridSketch
        columns={[
          { label: "Name", width: 80, filtered: true },
          { label: "Team", width: 80, filtered: true },
        ]}
        rows={[["Ada", "Data"]]}
      />
    ),
  },
  {
    title: "Nothing left",
    caption: 'The grid shows "No matching rows".',
    art: (
      <GridSketch
        columns={[
          { label: "Name", width: 80, filtered: true },
          { label: "Team", width: 80, filtered: true },
        ]}
        rows={[]}
        empty="No matching rows"
      />
    ),
  },
];

const identityPictures = [
  {
    title: "Focus follows rows",
    caption: "After sorting, the active cell and the selection corners stay on their rows.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={nameScore("none")}
            rows={[source[0]!, ["Bo", active("92")], source[2]!]}
          />
        }
        after={
          <GridSketch
            columns={nameScore("desc")}
            rows={[["Bo", active("92")], source[0]!, source[2]!]}
          />
        }
      />
    ),
  },
  {
    title: "Your data stays",
    caption: (
      <>
        Edits, undo and <code>onSubmit</code> use all your rows, in their own order.
      </>
    ),
    wide: true,
    art: (
      <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-5">
        <Labelled label="Your data" columns={nameScore("none")} rows={source} />
        <Labelled
          label="Grid"
          columns={[
            { label: "Name", width: 56 },
            { label: "Score", width: 84, sort: "desc", filtered: true },
          ]}
          rows={[highest[0]!, highest[1]!]}
        />
      </div>
    ),
  },
];

export default function SortingFilteringDocsPage() {
  return (
    <DocsPage
      title="Sorting and filtering"
      lead="Sort from the header, filter from its menu. The order of your data never changes."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Click Name or Score to sort, or open their dots to filter. The line below shows what your
          app receives.
        </DemoCaption>
        <DirectoryGridDemo showInspector />
      </DocsSection>

      <DocsSection title="Sorting">
        <PictureList ordered items={clickSteps} />
        <p>
          Every column sorts unless it has <code>sortable: false</code>. Sorting by one column
          replaces the previous one. The menu sets a direction directly.
        </p>
      </DocsSection>

      <DocsSection title="Filtering">
        <PictureList columns={2} items={filterPictures} />
      </DocsSection>

      <DocsSection title="Row identity">
        <PictureList items={identityPictures} />
        <p>
          Gridly follows rows by the ID from <code>getRowId</code>. If a filter hides the active
          cell&apos;s row, no cell is active.
        </p>
      </DocsSection>

      <DocsSection title="Controlled and uncontrolled">
        <p>
          Start with <code>defaultSorting</code> and <code>defaultColumnFilters</code>, or own the
          state with <code>sorting</code> and <code>columnFilters</code>.
        </p>
        <CodeBlock title="members-grid.tsx" code={code} />
        <p>
          More: <Link href="/docs/controlled-state#examples">Controlled state</Link> and the{" "}
          <Link href="/docs/api#state-types">state types</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
