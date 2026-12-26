import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { OrderFlow } from "@/components/docs/order-flow";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { CellInput, CellMessage, messageWidth } from "@/components/docs/sketch-parts";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { directoryCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Editing and validation",
  description:
    "Open, save and cancel Gridly cell editors, check values with rules, and lock cells per row.",
};

const editorCode = `import { z } from "zod";
import type { GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; score: number; note: string };

const columns: GridColumnDef<Member>[] = [
  {
    id: "name",
    header: "Name",
    editable: true,
    // Return a message to reject the value, or null to accept it.
    validate: (value) =>
      typeof value === "string" && value.trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  {
    id: "score",
    header: "Score",
    editable: true,
    editor: "number",
    schema: z.number().min(0).max(100),
  },
  { id: "note", header: "Note", editable: true },
];`;

const lockCode = `{
  id: "price",
  header: "Price",
  editor: "number",
  editable: (row) => row.status !== "closed",
}`;

const rowRuleCode = `{
  id: "end",
  header: "End",
  editable: true,
  editor: "date",
  validate: (value, row) =>
    String(value) < row.start ? "End must be after start" : null,
}`;

const commitCode = `<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveRows(changedRows)}
/>`;

const nameScore: GridSketchProps["columns"] = [
  { label: "Name" },
  { label: "Score", align: "right" },
];
const NAME_ERROR = "Name must be at least 2 characters";

const openPictures = [
  {
    title: "Open the editor",
    caption: (
      <>
        Double-click, <Keys>F2</Keys> or, on a touch screen, a second tap.
      </>
    ),
    art: (
      <GridSketch
        columns={nameScore}
        rows={[
          ["Ada", "92"],
          ["", "78"],
          ["Cy", "88"],
        ]}
        overlay={{ draw: (cell) => <CellInput box={cell(1, 0)} value="Bo" /> }}
        pointer={[1, 0, 0.7, 0.55]}
      />
    ),
  },
  {
    title: "Typing replaces",
    caption: "On a text or number cell, typing opens the editor and replaces the value.",
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={nameScore}
            rows={[
              ["Ada", "92"],
              ["Bo", { text: "78", mark: "active" }],
            ]}
          />
        }
        after={
          <GridSketch
            columns={nameScore}
            rows={[
              ["Ada", "92"],
              ["Bo", ""],
            ]}
            overlay={{ draw: (cell) => <CellInput box={cell(1, 1)} value="8" /> }}
          />
        }
      />
    ),
  },
];

const wideName: GridSketchProps["columns"] = [
  { label: "Name", width: 76 },
  { label: "Team", width: 76 },
];

const commitPictures = [
  {
    title: "Enter saves",
    caption: "The value is saved and focus returns to the cell.",
    art: (
      <GridSketch
        columns={wideName}
        rows={[
          ["Ada", "Data"],
          [{ text: "Bob", mark: ["active", "changed"] }, "Ops"],
          ["Cy", "Web"],
        ]}
      />
    ),
  },
  {
    title: "Escape cancels",
    caption: "The old value stays, and focus returns to the cell.",
    art: (
      <GridSketch
        columns={wideName}
        rows={[
          ["Ada", "Data"],
          [{ text: "Bo", mark: "active" }, "Ops"],
          ["Cy", "Web"],
        ]}
      />
    ),
  },
  {
    title: "Invalid stays open",
    caption: (
      <>
        <Keys>Enter</Keys> shows the message. Typing clears it.
      </>
    ),
    art: (
      <GridSketch
        columns={[
          { label: "Name", width: 124 },
          { label: "Team", width: 100 },
        ]}
        rows={[
          ["Ada", "Data"],
          ["", "Ops"],
          ["Cy", "Web"],
        ]}
        overlay={{
          width: messageWidth(NAME_ERROR),
          draw: (cell) => (
            <>
              <CellInput box={cell(1, 0)} value="B" />
              <CellMessage box={cell(1, 0)} text={NAME_ERROR} />
            </>
          ),
        }}
      />
    ),
  },
  {
    title: "Leaving keeps it",
    caption: (
      <>
        <Keys>Tab</Keys> or a click elsewhere saves a changed value, valid or not.
      </>
    ),
    art: (
      <GridSketch
        columns={wideName}
        rows={[
          ["Ada", "Data"],
          [{ text: "B", mark: ["invalid", "changed"] }, "Ops"],
          ["Cy", { text: "Web", mark: "active" }],
        ]}
        pointer={[2, 1, 0.6, 0.55]}
      />
    ),
  },
];

export default function EditingDocsPage() {
  return (
    <DocsPage
      title="Editing and validation"
      lead="Ten built-in editors. An invalid value stays in its cell and blocks Save."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Double-click a cell or press <Keys>F2</Keys>. Try a one-letter name.
        </DemoCaption>
        <DemoTabs
          label="Editing"
          title="directory.tsx"
          code={directoryCode}
        >
          <DirectoryGridDemo />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Column editors">
        <p>
          <code>editable: true</code> lets a column change, also by cut, paste, Delete, fill and
          replace.
        </p>
        <PictureList columns={2} items={openPictures} />
        <CodeBlock title="columns.tsx" code={editorCode} />
        <p>
          Without <code>editor</code>, a number cell gets the number editor and any other cell the
          text editor, so set it when cells can be empty. An empty number editor proposes{" "}
          <code>undefined</code>, rejected unless your rules allow it. See{" "}
          <Link href="/docs/cell-types">Cell types</Link> and{" "}
          <Link href="/docs/choice-editors">Select &amp; checkbox</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Lock some rows">
        <p>
          <code>editable</code> can be a function of the row. A cell it returns <code>false</code>{" "}
          for is locked everywhere: no editor opens, and paste, cut, Delete, fill and replace skip
          it.
        </p>
        <CodeBlock title="columns.tsx" code={lockCode} />
        <p>
          A locked cell looks like any other. Use <code>cell</code> to show the state.
        </p>
      </DocsSection>

      <DocsSection title="Compare two cells">
        <p>
          <code>validate</code> also gets the row, with the new value already in it. The rule runs
          again when another cell of the row changes.
        </p>
        <CodeBlock title="columns.tsx" code={rowRuleCode} />
      </DocsSection>

      <DocsSection title="Validation order">
        <p>The first rule a column has wins.</p>
        <OrderFlow />
        <p>
          Paste, cut and fill check the same way, but write invalid values and mark them. See{" "}
          <Link href="/docs/selection-clipboard#copy-cut-and-paste">Copy, cut and paste</Link> and{" "}
          <Link href="/docs/validation">Validation examples</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Commit and cancel">
        <PictureList columns={2} items={commitPictures} />
        <p>
          Save sends every change to <code>onSubmit</code>. Pass the new rows back as{" "}
          <code>data</code>.
        </p>
        <CodeBlock title="members-grid.tsx" code={commitCode} />
        <p>
          Saved edits can be undone: <Link href="/docs/fill-undo">Fill &amp; undo</Link>. Custom
          editors handle their own keys:{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
