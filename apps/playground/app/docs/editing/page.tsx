import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { CellInput, CellMessage, messageWidth } from "@/components/docs/sketch-parts";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { editingCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Editing",
  description:
    "Open, save and cancel Gridly cell editors, and lock cells per row.",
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
    caption: "The value is saved and the cell below is next. Tab goes right.",
    art: (
      <GridSketch
        columns={wideName}
        rows={[
          ["Ada", "Data"],
          [{ text: "Bob", mark: "changed" }, "Ops"],
          [{ text: "Cy", mark: "active" }, "Web"],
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
    <DocsPage title="Editing" lead="Make a column editable. Edits stay a draft until the user saves.">
      <TopDemo
        hint={
          <>
            Double-click a cell or press <Keys>F2</Keys>. Try a one-letter name.
          </>
        }
      >
        <DemoTabs label="Editing" title="directory.tsx" code={editingCode}>
          <DirectoryGridDemo toolbar />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Set <code>editable: true</code> on a column, and <code>editor</code> for anything but
                text and numbers.
              </>
            ),
            code: <CodeBlock title="columns.tsx" code={editorCode} />,
          },
          {
            text: (
              <>
                Pass <code>onSubmit</code> to save. Return the new rows as <code>data</code>.
              </>
            ),
            code: <CodeBlock title="members-grid.tsx" code={commitCode} />,
          },
        ]}
      />

      <DocsSection title="Column editors">
        <p>
          An editable column can also be changed by cut, paste, Delete, fill and replace. The{" "}
          <Link href="/docs/cell-types">cell types</Link> list the editors.
        </p>
        <PictureList columns={2} items={openPictures} />
      </DocsSection>

      <DocsSection title="Commit and cancel">
        <p>
          Invalid values stay and block Save. The rules are on{" "}
          <Link href="/docs/validation">Validation</Link>.
        </p>
        <PictureList columns={2} items={commitPictures} />
      </DocsSection>

      <DocsSection title="Lock some rows">
        <p>
          <code>editable</code> can be a function of the row. A locked cell opens no editor, and
          paste, cut, Delete, fill and replace skip it.
        </p>
        <CodeBlock title="columns.tsx" code={lockCode} />
      </DocsSection>

      <Options
        head="Column field or prop"
        rows={[
          ["editable", "Allow changes, for the column or per row.", "Off"],
          [
            "editor",
            <>
              The <Link href="/docs/cell-types">type</Link> and its editor.
            </>,
            "Number for a number, else text",
          ],
          [
            <code key="n">validate, schema</code>,
            <>
              Check a value. <Link href="/docs/validation">Validation</Link>
            </>,
            "Editor kind decides",
          ],
          ["onSubmit", "Gets every change once no cell has an error.", "None"],
          [
            <code key="n">actions, renderActions</code>,
            <>
              The bar with Discard and Save, or <Link href="/docs/forms">your own</Link>.
            </>,
            "Built-in bar",
          ],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What does an empty number cell become?",
            answer: (
              <>
                The number editor proposes <code>undefined</code>, which is rejected unless your
                rules allow it.
              </>
            ),
          },
          {
            question: "Does a locked cell look different?",
            answer: (
              <>
                No. Use <code>cell</code> to show the state.
              </>
            ),
          },
          {
            question: "Which keys does a custom editor get?",
            answer: (
              <>
                It handles its own keys. See <Link href="/docs/custom-cells">Custom cells</Link>.
              </>
            ),
          },
          {
            question: "Can a saved edit be undone?",
            answer: (
              <>
                Yes, see <Link href="/docs/fill-undo">Fill and undo</Link>.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
