import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Editing and validation",
  description: "Gridly text and number editors, validation order, and commit/cancel behavior.",
};

const editorCode = `import type { GridColumnDef } from "@gridly/react";

type Member = { id: string; name: string; score: number; status: string };

const columns: GridColumnDef<Member>[] = [
  {
    id: "name",
    accessorKey: "name",
    header: "Name",
    editable: true,
    validate: (value) =>
      typeof value === "string" && value.trim().length >= 2
        ? null
        : "Name must be at least 2 characters",
  },
  { id: "score", accessorKey: "score", header: "Score", editable: true, editor: "number" },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    validate: (value) =>
      value === "active" || value === "paused" ? null : "Choose active or paused",
  },
];`;

const validationCode = `<Grid
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  onDataChange={(nextRows) => setRows(nextRows)}
/>`;

export default function EditingDocsPage() {
  return (
    <DocsPage
      title="Editing and validation"
      lead="Edit cells in place with the built-in text and number editors. Every proposed value is validated before it crosses the immutable onDataChange boundary, and invalid values never replace your data."
    >
      <DocsSection title="Column editors">
        <p>
          Editing is opt-in per column with <code>editable: true</code>. Double-clicking an editable
          cell, or pressing F2 on it, mounts one editor inside that cell only; every other cell stays a plain read-only
          cell. The editor kind defaults to <code>number</code> when the current value is a number,
          and <code>text</code> otherwise. Set <code>editor</code> explicitly when the initial value
          is not enough.
        </p>
        <CodeBlock title="column definitions" code={editorCode} />
        <p>
          A number editor accepts numeric input and parses it to a number. An empty number input
          becomes <code>undefined</code>, which the default number validator rejects unless a column
          schema allows it. Text editors keep strings as entered.
        </p>
      </DocsSection>

      <DocsSection title="Validation lifecycle">
        <p>
          When a value is committed, Gridly checks it in this order:{" "}
          <code>column.validate</code>, then <code>column.schema</code> (a Zod schema), then the
          built-in default for the editor kind. The first failure keeps the editor open, shows an
          accessible <code>role=&quot;alert&quot;</code> message, and leaves{" "}
          <code>onDataChange</code> untouched.
        </p>
        <ul>
          <li>
            <strong>Enter</strong> commits the value after validation. A valid commit builds
            immutable next data, calls <code>onDataChange</code>, and closes the editor.
          </li>
          <li>
            <strong>Escape</strong> and <strong>blur</strong> (including Tab moving focus away)
            cancel without calling <code>onDataChange</code>.
          </li>
          <li>
            After a commit or Escape, focus returns to the cell, so the arrow keys keep working.
          </li>
          <li>
            <strong>Ctrl/Cmd+Z</strong> undoes a committed edit and{" "}
            <strong>Ctrl/Cmd+Shift+Z</strong> redoes it, through the same <code>onDataChange</code>.
          </li>
          <li>
            Typing again clears the validation message. The editor stays mounted until a valid
            commit or cancel.
          </li>
          <li>
            Grid keyboard shortcuts skip text inputs and active IME composition, so editors are
            never hijacked.
          </li>
        </ul>
        <CodeBlock title="commit boundary" code={validationCode} />
        <p>
          If <code>onDataChange</code> is omitted, or if the consumer does not write the proposed
          rows back into <code>data</code>, the editor still closes and the Grid keeps rendering the
          consumer&apos;s previous data. Source data is always consumer-authoritative.
        </p>
      </DocsSection>

      <DocsSection title="Working example">
        <DemoCaption>
          Double-click a name, score or status cell, or press F2 on it. Name validation rejects values shorter than
          two characters; the status column uses a custom shadcn Select editor rendered through{" "}
          <code>renderEditor</code>.
        </DemoCaption>
        <DirectoryGridDemo showThemeToggle />
      </DocsSection>

      <DocsSection title="Related guides">
        <p>
          Custom renderers and editors are covered in{" "}
          <Link href="/docs/custom-cells">Custom cells &amp; editors</Link>. To keep sorting,
          filtering or focus in your own state, see{" "}
          <Link href="/docs/controlled-state">Controlled state</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
