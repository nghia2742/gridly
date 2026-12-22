import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { CellTypesDemo } from "@/components/demos/cell-types-demo";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, StackLabel } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { CellInput, Chevron } from "@/components/docs/sketch-parts";
import { GITHUB_REPO_URL } from "@/lib/github";

export const metadata: Metadata = {
  title: "Cell types",
  description:
    "The cell types Gridly ships: text, number, select and checkbox, what they store and how paste reads them.",
};

const requestUrl = `${GITHUB_REPO_URL}/issues/new?template=cell_type_request.yml`;

const column = (label: string): GridSketchProps["columns"] => [{ label, width: 132 }];

/** A cell at rest and the same cell with its editor open. */
const types: Array<{
  name: string;
  rest: GridSketchProps;
  editing: GridSketchProps;
  stores: ReactNode;
  paste: ReactNode;
}> = [
  {
    name: "Text",
    rest: { columns: column("Name"), rows: [["Maya Chen"]] },
    editing: {
      columns: column("Name"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="Maya Che" /> },
    },
    stores: (
      <>
        A <code>string</code>.
      </>
    ),
    paste: "Any text is kept exactly as it is.",
  },
  {
    name: "Number",
    rest: { columns: column("Score"), rows: [["42000"]] },
    editing: {
      columns: column("Score"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="42000" /> },
    },
    stores: (
      <>
        A <code>number</code>, shown without separators.
      </>
    ),
    paste: (
      <>
        <code>38500</code> becomes a number. <code>38,500</code> or <code>abc</code> stays as text,
        marked <code>Invalid number</code>.
      </>
    ),
  },
  {
    name: "Select",
    rest: { columns: column("Team"), rows: [["Design"]] },
    editing: {
      columns: column("Team"),
      rows: [[{ text: "Design", mark: "active" }]],
      overlay: { draw: (cell) => <Chevron box={cell(0, 0)} /> },
    },
    stores: (
      <>
        The option&apos;s <code>value</code>, a string or a number. The cell shows its label.
      </>
    ),
    paste: (
      <>
        A value or a label, in any case. <code>Legal</code>, not an option here, is kept and marked
        as an error.
      </>
    ),
  },
  {
    name: "Checkbox",
    rest: { columns: column("Active"), rows: [[{ checked: true }]] },
    editing: { columns: column("Active"), rows: [[{ checked: false, mark: "active" }]] },
    stores: (
      <>
        A <code>boolean</code>.
      </>
    ),
    paste: (
      <>
        <code>yes</code>, <code>no</code>, <code>true</code>, <code>0</code> and similar work.{" "}
        <code>maybe</code> is kept and marked as an error.
      </>
    ),
  },
];

const samples = [
  {
    title: "text.tsx",
    code: `{
  id: "name",
  header: "Name",
  editable: true,
  editor: "text",
}`,
  },
  {
    title: "number.tsx",
    code: `{
  id: "score",
  header: "Score",
  editable: true,
  editor: "number",
}`,
  },
  {
    title: "select.tsx",
    code: `{
  id: "team",
  header: "Team",
  editable: true,
  editor: "select",
  options: [
    { value: "design", label: "Design" },
    { value: "sales", label: "Sales" },
  ],
}`,
  },
  {
    title: "checkbox.tsx",
    code: `{
  id: "active",
  header: "Active",
  editable: true,
  editor: "checkbox",
}`,
  },
];

const compareHead = ["Type", "Stores", "Edit with", "Paste", "Cut leaves", "CSV import"];

const typing = (
  <>
    Typing, <Keys>F2</Keys> or double-click
  </>
);

const compareRows: ReactNode[][] = [
  ["Text", "string", typing, "The text as it is", "Empty text", "The text as it is"],
  [
    "Number",
    "number",
    typing,
    "Converted to a number",
    "Empty text, an error",
    "Converted; bad text is listed in errors",
  ],
  [
    "Select",
    "Option value",
    <>
      <Keys>F2</Keys> or double-click, then choose
    </>,
    "Value or label to value",
    "Empty text (no choice)",
    "Value or label to value",
  ],
  [
    "Checkbox",
    "boolean",
    <>
      <Keys>Space</Keys> toggles
    </>,
    "Yes or no words to boolean",
    <code key="false">false</code>,
    "Converted; bad text is listed in errors",
  ],
];

export default function CellTypesDocsPage() {
  return (
    <DocsPage
      title="Cell types"
      lead="Gridly ships four: text, number, select and checkbox. A column picks one with editor."
    >
      <DocsSection title="The types">
        <div className="@container">
          <ul className="grid gap-3 @[38rem]:grid-cols-2">
            {types.map(({ name, rest, editing, stores, paste }) => (
              <li
                key={name}
                className="flex min-w-0 flex-col gap-3 rounded-lg bg-secondary/60 p-4 dark:bg-foreground/5"
              >
                <h3 className="text-lg font-semibold">{name}</h3>
                <div className="flex flex-wrap gap-3">
                  {[
                    ["At rest", rest],
                    ["Editing", editing],
                  ].map(([label, sketch]) => (
                    <figure key={label as string} className="flex min-w-0 flex-col gap-1">
                      <figcaption className="text-sm text-muted-foreground">
                        {label as string}
                      </figcaption>
                      <GridSketch {...(sketch as GridSketchProps)} />
                    </figure>
                  ))}
                </div>
                <dl className="flex flex-col gap-2 text-[0.9375rem] leading-snug">
                  <div>
                    <dt className="font-semibold">Stores</dt>
                    <dd>{stores}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Paste</dt>
                    <dd>{paste}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </div>
        <p>
          Select and checkbox have their own page:{" "}
          <Link href="/docs/choice-editors">Select &amp; checkbox</Link>. Saving and cancelling:{" "}
          <Link href="/docs/editing#commit-and-cancel">Commit and cancel</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Try it">
        <DemoCaption>
          Select a cell and edit it. Paste <code>abc</code> into Score to see a bad value stay.
        </DemoCaption>
        <CellTypesDemo />
      </DocsSection>

      <DocsSection title="Choose a type">
        <p>
          Set <code>editor</code> on an <code>editable</code> column.
        </p>
        {samples.map((sample) => (
          <CodeBlock key={sample.title} {...sample} />
        ))}
        <p>
          Without <code>editor</code>, a cell that holds a number is a number cell and any other is a
          text cell. In a form the original value decides. Select and checkbox are never guessed, and
          CSV import leaves such a column as text, so set <code>editor</code> when in doubt.
        </p>
      </DocsSection>

      <DocsSection title="Compare">
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                {compareHead.map((head) => (
                  <th key={head}>{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareRows.map((cells, row) => (
                <tr key={row}>
                  {cells.map((cell, index) => (
                    <td key={index}>
                      {index > 0 ? <StackLabel>{compareHead[index]}</StackLabel> : null}
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Paste, cut and CSV import keep a value the column rejects, so it can be fixed in place. See{" "}
          <Link href="/docs/validation#paste-cut-and-fill">Paste, cut and fill</Link> and{" "}
          <Link href="/docs/csv#typed-import">Typed import</Link>.
        </p>
      </DocsSection>

      <section
        id="need-another-cell-type"
        className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-lg bg-brand p-6 text-brand-foreground"
      >
        <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1">
          <h2 className="text-2xl leading-tight font-semibold tracking-[-0.02em]">
            Need another cell type?
          </h2>
          <p>
            Tell us what the cell should hold. You can also{" "}
            <Link href="/docs/custom-cells" className="text-inherit!">
              build your own with renderEditor
            </Link>
            .
          </p>
        </div>
        <a
          href={requestUrl}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center gap-1.5 rounded-lg bg-(--hero-action-bg) px-5 text-(--hero-action-fg)! no-underline! transition-colors hover:bg-(--hero-action-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          Request a cell type
          <span aria-hidden="true">↗</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </section>
    </DocsPage>
  );
}
