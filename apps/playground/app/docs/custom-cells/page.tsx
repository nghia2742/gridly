import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable, Keys } from "@/components/docs/docs-page";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Custom cells and editors",
  description: "Typed Gridly cell renderers and renderEditor custom editors.",
};

const cellCode = `import type { GridColumnDef } from "@niano/gridly";

type Member = { id: string; status: "active" | "pending" | "paused" };

const statuses = ["active", "pending", "paused"] as const;

const columns: GridColumnDef<Member>[] = [
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    editable: true,
    validate: (value) =>
      statuses.includes(value as (typeof statuses)[number])
        ? null
        : "Choose a status",
    cell: ({ value, rowId, isActive, isSelected }) => (
      <StatusBadge
        value={String(value)}
        rowId={rowId}
        active={isActive}
        selected={isSelected}
      />
    ),
    renderEditor: ({ value, row, error, commit, cancel }) => (
      <StatusEditor
        value={String(value)}
        row={row}
        error={error}
        onCommit={commit}
        onCancel={cancel}
      />
    ),
  },
];`;

const dateCode = `import { useRef } from "react";
import type { GridColumnDef, GridEditorContext } from "@niano/gridly";

type Member = { id: string; startDate: string }; // "2026-12-21"

type Editor = GridEditorContext<Member>;

function DateEditor({ value, commit, cancel }: Editor) {
  const closed = useRef(false);
  return (
    <input
      type="date"
      aria-label="Start date"
      autoFocus
      defaultValue={String(value ?? "")}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit(event.currentTarget.value);
        if (event.key === "Escape") {
          closed.current = true;
          cancel();
        }
      }}
      onBlur={(event) => {
        if (closed.current) return;
        // An incomplete date reads as empty.
        if (event.currentTarget.value === "") cancel();
        else commit(event.currentTarget.value);
      }}
    />
  );
}

const columns: GridColumnDef<Member>[] = [
  {
    id: "startDate",
    header: "Start date",
    editable: true,
    // Also checks pasted text, which never opens the editor.
    validate: (value) =>
      /^\\d{4}-\\d{2}-\\d{2}$/.test(String(value))
        ? null
        : "Enter a date as YYYY-MM-DD",
    renderEditor: (editor) => <DateEditor {...editor} />,
  },
];`;

const dateNotes = [
  {
    title: "Save on Enter",
    body: "commit(value) runs the column's rules.",
    at: 'if (event.key === "Enter")',
  },
  {
    title: "Cancel on Escape",
    body: "The ref stops the blur that follows from saving.",
    at: ['if (event.key === "Escape")', "cancel();"] as [string, string],
  },
  {
    title: "Save on blur",
    body: "An incomplete date cancels.",
    at: ["onBlur=", "else commit("] as [string, string],
  },
  {
    title: "Check pasted text",
    body: "Paste never opens the editor.",
    at: ["// Also checks pasted text", ': "Enter a date'] as [string, string],
  },
];

const contextTable = [
  ["value", "unknown", "Raw value from the row."],
  ["row", "TData", "The typed row."],
  ["rowId", "string", "Stable row ID, from getRowId."],
  ["columnId", "string", "Stable column ID."],
  ["column", "GridColumnMeta", "Column settings without renderers."],
];

export default function CustomCellsDocsPage() {
  return (
    <DocsPage
      title="Custom cells and editors"
      lead={
        <>
          Replace cell content with <code>cell</code> and the editor with <code>renderEditor</code>.
          Gridly keeps focus, selection, keyboard handling and validation.
        </>
      }
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Double-click Status: a custom badge and menu. Gridly needs no shadcn/ui or Tailwind.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Cell rendering">
        <p>
          <code>cell</code> gets plain data and flags, never internal table instances. Its output
          sits inside Gridly&apos;s <code>&lt;td&gt;</code>. Return a component element if you need
          hooks.
        </p>
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Cell context</th>
                <th>Type</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              {contextTable.map(([name, type, meaning]) => (
                <tr key={name}>
                  <td>
                    <code>{name}</code>
                  </td>
                  <td>
                    <code>{type}</code>
                  </td>
                  <td>{meaning}</td>
                </tr>
              ))}
              <tr>
                <td>
                  <code>isActive</code> / <code>isSelected</code>
                </td>
                <td>
                  <code>boolean</code>
                </td>
                <td>Focus and selection flags.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocsSection>

      <DocsSection title="Custom editor lifecycle">
        <p>
          <code>renderEditor</code> needs <code>editable: true</code> and replaces the built-in
          editor. It gets the cell context without the flags, plus <code>error</code>,{" "}
          <code>commit</code> and <code>cancel</code>.
        </p>
        <DocsTable
          head={["Step", "What happens"]}
          rows={[
            [
              "Open",
              <>
                Double-click, <Keys>F2</Keys>, typing or a second tap. Gridly focuses the first
                control if your editor focuses none.
              </>,
            ],
            [
              "Keys and blur",
              <>
                Yours to handle: <Keys>Enter</Keys>, <Keys>Escape</Keys>, <Keys>Tab</Keys> and blur.
                Grid shortcuts ignore keys from inside, portals too.
              </>,
            ],
            [
              <code key="valid">commit(value)</code>,
              <>
                Checks in <Link href="/docs/editing#validation-order">validation order</Link>. A
                valid value goes to the draft and the editor closes.
              </>,
            ],
            [
              "Invalid commit",
              <>
                Nothing is written. The editor stays open, <code>error</code> holds the message,
                shown with <code>role=&quot;alert&quot;</code>.
              </>,
            ],
            [<code key="cancel">cancel()</code>, "Closes without saving."],
            ["Closed", "Focus returns to the cell."],
          ]}
        />
        <CodeBlock title="columns.tsx" code={cellCode} />
        <p>
          The editor has the cell&apos;s size; larger content overflows. Paste and fill skip it, so
          put rules in <code>validate</code> or <code>schema</code>. Built-in editors:{" "}
          <Link href="/docs/editing">Editing &amp; validation</Link> and{" "}
          <Link href="/docs/choice-editors">Select &amp; checkbox</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Example: a date editor">
        <p>
          There is no built-in date editor yet. The <Link href="/playground">playground</Link>&apos;s Start date column uses this one.
        </p>
        <AnnotatedSample title="date-editor.tsx" code={dateCode} notes={dateNotes} />
      </DocsSection>
    </DocsPage>
  );
}
