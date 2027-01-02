import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { FilterDemo } from "@/components/demos/filter-demo";
import { filterCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Sort and filter",
  description:
    "Sort by one or more columns, and filter by text, number, date or choice.",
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
];

const conditionRows: Array<[string, string]> = [
  ["Text, long text, link, email, phone, time, file", "Contains, Does not contain, Equals, Starts with"],
  ["Number, duration, rating", "Equals, Does not equal, Greater than, Less than, their “or equal” forms, Between"],
  ["Date, date and time", "Is on, Before, After, Between"],
  ["Select, multi-select, checkbox, person", "Is any of, with a checklist"],
];

export default function SortingFilteringDocsPage() {
  return (
    <DocsPage
      title="Sort and filter"
      lead="Sort from the header, filter from its menu. The order of your data never changes."
    >
      <TopDemo hint="Click a header to sort, or open its dots to filter. The lines below show what your app gets.">
        <DemoTabs label="Sort and filter" title="orders.tsx" code={filterCode}>
          <FilterDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          { text: "Sorting is on for every column." },
          {
            text: (
              <>
                Add <code>filterable: true</code> to offer a filter.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Sorting">
        <p>
          A click on another header replaces the sort. Hold <Keys>Shift</Keys> to sort by several
          columns.
        </p>
        <PictureList ordered items={clickSteps} />
      </DocsSection>

      <DocsSection title="Filtering">
        <p>
          The menu offers conditions that fit the column, and every type also has Is empty and Is not
          empty. Filters add up.
        </p>
        <PictureList items={filterPictures} />
        <DocsTable head={["Column", "Conditions, the first is the default"]} rows={conditionRows} />
        <p>
          A text filter searches a phone or time as stored and as shown, and a file column by file
          names.
        </p>
      </DocsSection>

      <Options
        head="Prop or column field"
        rows={[
          ["sortable", "Column: sort from the header and menu.", "On"],
          ["filterable", "Column: a filter in the menu.", "Off"],
          ["filterKind", '"text", "number", "date" or "choice".', "By the column type"],
          ["filterChoices", "The values of a checklist, instead of those found in the data.", "From the data"],
          [<code key="n">sorting, defaultSorting</code>, "The sort, held by you or at the start.", "[]"],
          [<code key="n">columnFilters, defaultColumnFilters</code>, "The filters, held by you or at the start.", "[]"],
          [<code key="n">onSortingChange, onColumnFiltersChange</code>, "Get the next value.", "None"],
          [<code key="n">manualSorting, manualFiltering</code>, <>Your rows are already sorted or filtered. <Link href="/docs/server-data">Server data</Link></>, "Off"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What do the filters do with other values?",
            answer: (
              <>
                A checklist shows your options and any other value in the data. Between can be open on
                one end. The kind follows the <code>editor</code>. In a percent column,{" "}
                <code>45</code> and <code>45%</code> both mean 45%.
              </>
            ),
          },
          {
            question: "Is there a filter over all columns?",
            id: "find-and-replace",
            answer: (
              <>
                No. <Link href="/docs/find">Find and replace</Link> searches them all.
              </>
            ),
          },
          {
            question: "What if a filter hides the active cell?",
            answer: "Then no cell is active. A selection corner returns with its row.",
          },
          {
            question: "Do edits and save use only the shown rows?",
            id: "row-identity",
            answer: (
              <>
                No. Edits, undo and <code>onSubmit</code> use all your rows, in their own order. Gridly
                follows rows by <code>getRowId</code>, so focus and selection stay on their rows.
              </>
            ),
          },
          {
            question: "How do I start sorted or filtered, or keep the state myself?",
            id: "controlled-and-uncontrolled",
            answer: (
              <>
                <p>
                  Start with <code>default*</code> props, or own the state with <code>sorting</code>{" "}
                  and <code>columnFilters</code>. See{" "}
                  <Link href="/docs/controlled-state">Controlled state</Link>.
                </p>
                <CodeBlock title="members-grid.tsx" code={code} />
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
