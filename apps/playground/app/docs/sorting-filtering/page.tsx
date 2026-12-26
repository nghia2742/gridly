import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GridSketch, type GridSketchProps, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { FilterDemo } from "@/components/demos/filter-demo";
import { Details } from "@/components/docs/details";
import { Keys } from "@/components/keys";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { filterCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Sorting, filtering and find",
  description:
    "Sort by one or more columns, filter by text, number, date or choice, and find and replace in the grid.",
};

const code = `const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", filterable: true },
  { id: "team", header: "Team", filterable: true, sortable: false },
  { id: "score", header: "Score", filterable: true, editor: "number" },
];

// Highest score first, only the Data team, only scores over 50.
<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  defaultSorting={[{ id: "score", desc: true }]}
  defaultColumnFilters={[
    { id: "team", value: "Data" }, // plain text means "contains"
    { id: "score", value: { operator: "greaterThan", value: 50 } },
  ]}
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
        With <code>filterable: true</code>, a text column keeps the rows that contain the text. Case
        does not matter.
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

const conditionRows: Array<[string, string]> = [
  ["Text, long text, link, email", "Contains, Does not contain, Equals, Starts with"],
  ["Number", "Equals, Does not equal, Greater than, Less than, their “or equal” forms, Between"],
  ["Date, date and time", "Is on, Before, After, Between"],
  ["Select, multi-select, checkbox", "Is any of, with a checklist"],
];

export default function SortingFilteringDocsPage() {
  return (
    <DocsPage
      title="Sorting, filtering and find"
      lead="Sort from the header, filter from its menu, find with a key. The order of your data never changes."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Click a header to sort, or open its dots to filter. The lines below show what your app
          receives. Click a cell and press <Keys>Ctrl/Cmd + F</Keys> to find.
        </DemoCaption>
        <DemoTabs
          label="Sort and filter"
          title="orders.tsx"
          code={filterCode}
        >
          <FilterDemo />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Sorting">
        <PictureList ordered items={clickSteps} />
        <p>
          Every column sorts unless it has <code>sortable: false</code>. A click on another header
          replaces the sort. The menu sets a direction directly.
        </p>
        <p>
          <strong>Several columns:</strong> hold <Keys>Shift</Keys> and click a second header, or
          use Add to sort in its menu. Small numbers in the headers show the order.
        </p>
      </DocsSection>

      <DocsSection title="Filtering">
        <PictureList columns={2} items={filterPictures} />
        <p>
          The menu offers conditions that fit the column. Every type also has Is empty and Is not
          empty.
        </p>
        <DocsTable head={["Column", "Conditions, the first is the default"]} rows={conditionRows} />
        <Details summary="More on filters">
          A checklist shows your options and any other value found in the data. Between can stay
          open on one end. The kind follows the <code>editor</code> of the column; set{" "}
          <code>filterKind</code> to choose another. In a percent column, <code>45</code> and{" "}
          <code>45%</code> both mean 45%. There is no filter over all columns; find searches them all.
        </Details>
      </DocsSection>

      <DocsSection title="Find and replace">
        <p>
          Press <Keys>Ctrl/Cmd + F</Keys> in the grid. A bar opens at the top and marks every match
          in the rows and columns that are shown.
        </p>
        <ul>
          <li>
            <Keys>Enter</Keys> goes to the next match, <Keys>Shift + Enter</Keys> to the previous
            one, <Keys>Escape</Keys> closes the bar.
          </li>
          <li>
            It finds what the cell shows and what a copy would give: both <code>1,200</code> and{" "}
            <code>1200.5</code> find $1,200.50.
          </li>
          <li>
            Replace is there when a column is editable. Replace all is one undo step. A new text
            that does not fit the column stays in the cell as an error.
          </li>
          <li>Locked cells and rows a filter hides are not changed.</li>
        </ul>
        <p>
          To leave the keys to the browser, set <code>{"find={false}"}</code>.
        </p>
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
