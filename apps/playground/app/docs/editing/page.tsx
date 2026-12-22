import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, Keys } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Editing and validation",
  description: "Gridly text, number, select and checkbox editors, validation order, and commit/cancel behavior.",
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

const commitCode = `<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveRows(changedRows)}
/>`;

export default function EditingDocsPage() {
  return (
    <DocsPage
      title="Editing and validation"
      lead="Edit cells in place with the built-in text, number, select and checkbox editors. Every value is checked first. An invalid one stays in its cell as an error, and Save is blocked until it is fixed."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Double-click a cell or press <Keys>F2</Keys> on it. Try a name with one letter to see a
          validation message. Status uses a custom editor.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Column editors">
        <p>
          Set <code>editable: true</code> on each column that may change. The same setting allows
          cut, paste and fill in that column. Double-clicking a cell, or pressing <Keys>F2</Keys> on
          it, opens one editor inside that cell. Typing on a cell opens it too and replaces the
          value; on a touch screen, tap the active cell again.
        </p>
        <CodeBlock title="columns.tsx" code={editorCode} />
        <p>
          Without <code>editor</code>, a cell that holds a number gets the number editor and any
          other cell the text editor. Set it yourself when cells can be empty. The number editor
          saves numbers; left empty, it proposes <code>undefined</code>, which is rejected unless
          the column&apos;s own rules allow it. For lists and boxes, see{" "}
          <Link href="/docs/choice-editors">Select &amp; checkbox</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Validation order">
        <p>Gridly uses the first of these that a column has:</p>
        <ol>
          <li>
            <code>validate</code>, a function that returns a message or <code>null</code>.
          </li>
          <li>
            <code>schema</code>, a Zod schema. Its first message is shown.
          </li>
          <li>
            The default: a string for text, a number for numbers, one of the options or empty for a
            select, a boolean for a checkbox.
          </li>
        </ol>
        <p>
          Paste, cut and fill use the same rules and write every value. An invalid one stays in its
          cell and is marked, so write messages that make sense there too.
        </p>
        <p>
          Every rule has a live example in{" "}
          <Link href="/docs/validation">Validation examples</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Commit and cancel">
        <ul>
          <li>
            <Keys>Enter</Keys> checks the value and saves it. If it is invalid, the editor stays
            open with the message next to it, and typing clears the message.
          </li>
          <li>
            <Keys>Escape</Keys> closes the editor without saving.
          </li>
          <li>
            Leaving the cell, with <Keys>Tab</Keys> or a click elsewhere, saves the value as it is,
            valid or not. An invalid one stays in the cell as an error. An unchanged value saves
            nothing.
          </li>
          <li>
            After <Keys>Enter</Keys> or <Keys>Escape</Keys>, focus returns to the cell, so the arrow
            keys keep working.
          </li>
        </ul>
        <p>
          A saved value becomes part of the draft. Save sends every change to{" "}
          <code>onSubmit</code> at once, and your app owns the data: pass new rows as{" "}
          <code>data</code> after saving.
        </p>
        <CodeBlock title="members-grid.tsx" code={commitCode} />
        <p>
          Every saved edit can be undone; see <Link href="/docs/fill-undo">Fill &amp; undo</Link>.
          For dates and other controls, see{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
