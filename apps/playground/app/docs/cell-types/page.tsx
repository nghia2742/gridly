import type { Metadata } from "next";
import { type ReactNode } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoSwitch } from "@/components/docs/demo-switch";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable, StackLabel } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { CellInput, Chevron, SelectList } from "@/components/docs/sketch-parts";
import { CellTypesDemo } from "@/components/demos/cell-types-demo";
import { ChoiceEditorsDemo } from "@/components/demos/choice-editors-demo";
import { cellTypesCode, choiceCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";
import { GITHUB_REPO_URL } from "@/lib/github";

export const metadata: Metadata = {
  title: "Cell types",
  description:
    "The cell types Gridly ships, from text and dates to links and tags: what they store and how paste reads them.",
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
  {
    name: "Long text",
    rest: { columns: column("Notes"), rows: [["Call back on…"]] },
    editing: {
      columns: column("Notes"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="Call back on" /> },
    },
    stores: (
      <>
        A <code>string</code> with line breaks. The cell shows one line.
      </>
    ),
    paste: <>Any text, with its line breaks.</>,
  },
  {
    name: "Date",
    rest: { columns: column("Due"), rows: [["Feb 1, 2026"]] },
    editing: {
      columns: column("Due"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="02/01/2026" /> },
    },
    stores: (
      <>
        Text such as <code>2026-02-01</code>. No time zone can move it to another day.
      </>
    ),
    paste: (
      <>
        <code>1 Feb 2026</code> and similar. <code>01/02/2026</code> needs <code>dateOrder</code>.
      </>
    ),
  },
  {
    name: "Date and time",
    rest: { columns: column("Starts"), rows: [["Feb 1, 9:30 AM"]] },
    editing: {
      columns: column("Starts"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="02/01, 09:30" /> },
    },
    stores: (
      <>
        Text such as <code>2026-02-01T09:30</code>, without a time zone.
      </>
    ),
    paste: <>A date and a time. A time with a zone is marked as an error.</>,
  },
  {
    name: "Currency, percent",
    rest: { columns: column("Price"), rows: [["$1,200.50"]] },
    editing: {
      columns: column("Price"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="1200.5" /> },
    },
    stores: (
      <>
        A plain <code>number</code>: <code>1200.5</code>, or <code>0.45</code> for 45%.
      </>
    ),
    paste: (
      <>
        <code>$1,200.50</code> and <code>45%</code>. Another currency is an error.
      </>
    ),
  },
  {
    name: "Multi-select",
    rest: { columns: column("Skills"), rows: [["React, CSS"]] },
    editing: {
      columns: column("Skills"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="React, CSS" /> },
    },
    stores: <>An array of option values.</>,
    paste: <>Values or labels with commas between them.</>,
  },
  {
    name: "Link",
    rest: { columns: column("Site"), rows: [["example.com ↗"]] },
    editing: {
      columns: column("Site"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="example.com" /> },
    },
    stores: (
      <>
        The address, a <code>string</code>.
      </>
    ),
    paste: (
      <>
        The text. A wrong address is marked <code>Invalid link</code>.
      </>
    ),
  },
  {
    name: "Email",
    rest: { columns: column("Email"), rows: [["maya@example.com ↗"]] },
    editing: {
      columns: column("Email"),
      rows: [[""]],
      overlay: { draw: (cell) => <CellInput box={cell(0, 0)} value="maya@example.com" /> },
    },
    stores: (
      <>
        One address, a <code>string</code>.
      </>
    ),
    paste: <>The text. A wrong address is marked.</>,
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
  [
    "Long text",
    "string",
    <>
      Typing. <Keys>Alt + Enter</Keys> starts a new line
    </>,
    "The text as it is",
    "Empty text",
    "The text as it is",
  ],
  [
    "Date, date and time",
    "string",
    "The browser's date field",
    "Many ways to write a date",
    "Empty text",
    "As a paste; bad text is listed in errors",
  ],
  [
    "Currency, percent",
    "number",
    typing,
    "With symbol and separators",
    "Empty text, an error",
    "As a paste; bad text is listed in errors",
  ],
  [
    "Multi-select",
    "Array of option values",
    "A list with a box per option",
    "Values or labels to values",
    "An empty array",
    "As a paste",
  ],
  [
    "Link, email",
    "string",
    <>
      Typing. <Keys>Ctrl/Cmd + Enter</Keys> opens the address
    </>,
    "The text, then checked",
    "Empty text",
    "The text, then checked",
  ],
];

const taskStatus: GridSketchProps["columns"] = [
  { label: "Task", width: 72 },
  { label: "Status", width: 104 },
];

const doneColumns: GridSketchProps["columns"] = [
  { label: "Task", width: 60 },
  { label: "Done", width: 52 },
];

const doneSketch = (checked: boolean) => (
  <GridSketch
    columns={doneColumns}
    rows={[
      ["Plan", { checked: true }],
      ["Ship", { checked, mark: checked ? ["active", "changed"] : "active" }],
    ]}
  />
);

const keyPictures = [
  {
    title: "Space ticks",
    caption: "It toggles a checkbox cell at once, as one undo step.",
    art: <BeforeAfter before={doneSketch(false)} after={doneSketch(true)} />,
  },
  {
    title: "Choose in a list",
    caption: (
      <>
        <Keys>F2</Keys> or a double-click opens it. Click, or use the arrows and <Keys>Enter</Keys>.
      </>
    ),
    art: (
      <GridSketch
        columns={taskStatus}
        rows={[
          ["Plan", "Done"],
          ["Ship", { text: "Open", mark: "active" }],
        ]}
        overlay={{
          height: 170,
          draw: (cell) => (
            <>
              <Chevron box={cell(1, 1)} />
              <SelectList
                box={cell(1, 1)}
                options={["No selection", "Open", "In progress", "Done"]}
                current={2}
              />
            </>
          ),
        }}
        pointer={[4, 1, 0.75, 0.3]}
      />
    ),
  },
];

const validateCode = `{
  id: "status",
  editable: true,
  editor: "select",
  options: ["open", "done"],
  // Rejecting "" makes a choice required and removes "No selection" from the list.
  validate: (value) => (value === "" ? "Choose a status" : null),
}`;

const columnCode = `const columns: GridColumnDef<Row>[] = [
  { id: "name", header: "Name", editable: true }, // text
  { id: "score", header: "Score", editable: true, editor: "number" },
  {
    id: "team",
    header: "Team",
    editable: true,
    editor: "select",
    options: [
      { value: "design", label: "Design" },
      { value: "sales", label: "Sales" },
    ],
  },
];`;

export default function CellTypesDocsPage() {
  return (
    <DocsPage title="Cell types" lead="Ten types, from text and dates to links and tags. A column picks one.">
      <TopDemo hint="Select a cell and edit it. Scroll right for more types.">
        <DemoSwitch
          label="Example"
          examples={[
            {
              name: "All types",
              demo: (
                <DemoTabs label="All types" title="all-types.tsx" code={cellTypesCode}>
                  <CellTypesDemo />
                </DemoTabs>
              ),
            },
            {
              name: "Select and checkbox",
              demo: (
                <DemoTabs label="Select and checkbox" title="tasks.tsx" code={choiceCode}>
                  <ChoiceEditorsDemo />
                </DemoTabs>
              ),
            },
          ]}
        />
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Set <code>editable</code> and <code>editor</code> on a column. A select or
                multi-select also needs <code>options</code>.
              </>
            ),
            code: <CodeBlock title="columns.tsx" code={columnCode} />,
          },
        ]}
      />

      <DocsSection title="The types">
        <p>
          The <code>editor</code> names are <code>text</code>, <code>longtext</code>,{" "}
          <code>number</code>, <code>date</code>, <code>datetime</code>, <code>select</code>,{" "}
          <code>multiselect</code>, <code>checkbox</code>, <code>link</code> and <code>email</code>.
          Currency and percent are a number with a <code>format</code>.
        </p>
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
      </DocsSection>

      <DocsSection title="Select and checkbox" anchors={["columns", "keys"]}>
        <p>
          A select shows the label and stores the value. A checkbox stores <code>true</code> or{" "}
          <code>false</code>.
        </p>
        <PictureList columns={2} items={keyPictures} />
      </DocsSection>

      <DocsSection title="Pasted dates and amounts">
        <p>Pasted text is read by the type of the column.</p>
        <DocsTable
          head={["You paste", "The row gets"]}
          rows={[
            [<code key="a">1 Feb 2026</code>, <code key="b">&quot;2026-02-01&quot;</code>],
            [<code key="a">13/02/2026</code>, <code key="b">&quot;2026-02-13&quot;</code>],
            [
              <code key="a">01/02/2026</code>,
              <>
                An error, because it could be two dates. With{" "}
                <code>dateOrder: &quot;dmy&quot;</code> it is <code>&quot;2026-02-01&quot;</code>.
              </>,
            ],
            [
              <code key="a">$1,200.50</code>,
              <>
                <code>1200.5</code> in a column with <code>currency: &quot;USD&quot;</code>
              </>,
            ],
            [
              <code key="a">(1,200.50)</code>,
              <>
                <code>-1200.5</code> in the same column
              </>,
            ],
            [
              <code key="a">45%</code>,
              <>
                <code>0.45</code> in a percent column
              </>,
            ],
          ]}
        />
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

      <Options
        head="Column field"
        rows={[
          ["editor", "The type of the column.", "Number for a number, else text"],
          ["options", "The choices of a select or multi-select: text, numbers or { value, label }.", "None"],
          ["searchable", "Opens a select as a list with a search field.", "Off"],
          ["format", 'Money or percent, such as { style: "currency", currency: "USD" }.', "Plain number"],
          [
            "locale",
            <>
              How dates and amounts look, and which separators are read.{" "}
              <Link href="/docs/translation#dates-and-amounts">Dates and amounts</Link>
            </>,
            '"en-US"',
          ],
          ["dateOrder", 'How 01/02/2026 is read: "dmy" or "mdy".', "Not set: an error"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What if a column has no editor?",
            answer:
              "A cell that holds a number is a number cell and any other is a text cell. In a form the original value decides. The other types are never guessed, and CSV import leaves such a column as text, so set the editor when cells can be empty.",
          },
          {
            question: "How does each type edit, cut and import?",
            id: "compare",
            answer: (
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
            ),
          },
          {
            question: "Which keys work on select and checkbox cells?",
            answer: (
              <ul className="list-disc pl-5">
                <li>
                  <Keys>Space</Keys> ticks or unticks a checkbox at once, as one undo step. On a
                  select cell it does nothing.
                </li>
                <li>
                  <Keys>F2</Keys> or a double-click opens the editor. In a select, arrows move and a
                  mouse choice saves at once.
                </li>
                <li>
                  <Keys>Enter</Keys> saves and goes down, <Keys>Tab</Keys> saves and goes right,{" "}
                  <Keys>Escape</Keys> closes without saving. A click elsewhere saves a change.
                </li>
              </ul>
            ),
          },
          {
            question: "Which pasted words tick a checkbox?",
            id: "paste-cut-and-fill",
            answer: (
              <>
                <code>true, yes, y, 1, checked</code> tick it.{" "}
                <code>false, no, n, 0, unchecked</code> and empty text untick it. Case and spaces are
                ignored. A select takes a value or a label. Anything else is pasted and marked as an
                error. Copy writes values, and fill copies them as they are.
              </>
            ),
          },
          {
            question: "How do I make a choice required?",
            id: "validation",
            answer: (
              <>
                Reject <code>&quot;&quot;</code> in <code>validate</code>. It also removes{" "}
                <code>No selection</code> from the list. To word that entry yourself, add an option{" "}
                <code>{`{ value: "", label: "Unassigned" }`}</code>.
                <CodeBlock title="required-select.tsx" code={validateCode} />
              </>
            ),
          },
          {
            question: "What does 45 mean in a percent column?",
            answer:
              "Typed into the editor it means 45%. Pasted without a sign it is the number 45, so 4500%.",
          },
        ]}
      />
    </DocsPage>
  );
}
