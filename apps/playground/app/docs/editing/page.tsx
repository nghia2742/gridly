import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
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
      lead="Edit cells in place with text, number, select and checkbox editors. An invalid value stays in its cell as an error and blocks Save."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Double-click a cell or press <Keys>F2</Keys>. Try a one-letter name.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Column editors">
        <p>
          <code>editable: true</code> lets a column change, also by cut, paste and fill. Open an
          editor with a double-click, <Keys>F2</Keys> or, on a touch screen, a second tap. Typing
          opens text and number editors and replaces the value.
        </p>
        <CodeBlock title="columns.tsx" code={editorCode} />
        <p>
          Without <code>editor</code>, a number cell gets the number editor and any other cell the
          text editor. Set it when cells can be empty. An empty number editor proposes{" "}
          <code>undefined</code>, rejected unless your rules allow it. See{" "}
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
            The default: a string, a number, a select option or empty, or a checkbox boolean.
          </li>
        </ol>
        <p>
          Paste, cut and fill use the same rules but write every value and mark invalid ones, so messages should make sense there too. See{" "}
          <Link href="/docs/selection-clipboard#copy-cut-and-paste">Copy, cut and paste</Link> and{" "}
          <Link href="/docs/validation">Validation examples</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Commit and cancel">
        <DocsTable
          head={["Key or action", "Result"]}
          rows={[
            [
              <Keys key="enter">Enter</Keys>,
              "Saves a valid value. If it is invalid, the editor stays open with the message; typing clears it.",
            ],
            [<Keys key="escape">Escape</Keys>, "Closes without saving."],
            [
              <>
                <Keys>Tab</Keys> or a click elsewhere
              </>,
              "Saves the value, valid or not. An invalid one stays as an error. An unchanged value saves nothing.",
            ],
            [
              <>
                After <Keys>Enter</Keys> or <Keys>Escape</Keys>
              </>,
              "Focus returns to the cell, so the arrow keys work.",
            ],
          ]}
        />
        <p>
          Save sends every change to <code>onSubmit</code> at once. Your app owns the data, so pass the new rows as <code>data</code>.
        </p>
        <CodeBlock title="members-grid.tsx" code={commitCode} />
        <p>
          Saved edits can be undone (<Link href="/docs/fill-undo">Fill &amp; undo</Link>). Custom
          editors handle their own keys; see{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
