import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, Keys } from "@/components/docs/docs-page";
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
      statuses.includes(value as (typeof statuses)[number]) ? null : "Choose a status",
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

function DateEditor({ value, commit, cancel }: GridEditorContext<Member>) {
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
      /^\\d{4}-\\d{2}-\\d{2}$/.test(String(value)) ? null : "Enter a date as YYYY-MM-DD",
    renderEditor: (editor) => <DateEditor {...editor} />,
  },
];`;

const contextTable = [
  ["value", "unknown", "Raw value from the row data."],
  ["row", "TData", "Typed row data for the current row."],
  ["rowId", "string", "Stable row ID resolved by getRowId or the default."],
  ["columnId", "string", "Stable column ID."],
  ["column", "GridColumnMeta", "Non-renderer column metadata."],
];

export default function CustomCellsDocsPage() {
  return (
    <DocsPage
      title="Custom cells and editors"
      lead="Replace cell content with cell and the editing control with renderEditor while Gridly keeps the td semantics, focus, selection, keyboard handling, validation and immutable data boundary."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Double-click a Status cell. The badge is a custom cell and the menu a custom editor, both
          built with shadcn/ui in this site. Gridly itself does not depend on shadcn/ui or Tailwind.
        </DemoCaption>
        <DirectoryGridDemo />
      </DocsSection>

      <DocsSection title="Cell rendering">
        <p>
          A column&apos;s <code>cell</code> render function receives plain data and state flags; no
          internal stores or table instances are exposed. Returned nodes render inside Gridly&apos;s{" "}
          <code>&lt;td&gt;</code>, so selection and focus handlers stay on the cell. Return a
          component element from the render function when you need hooks.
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
                <td>Current focus and selection flags for the cell.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </DocsSection>

      <DocsSection title="Custom editor lifecycle">
        <p>
          <code>renderEditor</code> mounts only for columns with <code>editable: true</code>, after
          a double-click, <Keys>F2</Keys>, typing on the cell or a second tap, and takes precedence over the built-in editor kind. The
          editor receives an initial <code>value</code>, typed <code>row</code>, stable IDs,{" "}
          <code>column</code>, current validation <code>error</code>, and explicit{" "}
          <code>commit(value)</code> / <code>cancel()</code> callbacks.
        </p>
        <ul>
          <li>
            <code>commit(value)</code> validates through <code>validate</code>, <code>schema</code>,
            then the default; a valid value is written to the form draft and the editor
            closes.
          </li>
          <li>
            An invalid commit keeps the editor open, exposes the message through <code>error</code>,
            and renders an accessible <code>role=&quot;alert&quot;</code> message.{" "}
            Nothing is written to the draft.
          </li>
          <li>
            <code>cancel()</code> closes without committing. The custom editor owns Enter, Escape,
            Tab, blur and focus behavior inside its control. If it does not take focus itself,
            Gridly focuses its first control, and returns focus to the cell when it closes.
          </li>
          <li>
            Grid shortcuts ignore keydown events from inside a custom editor, including React
            portals such as a shadcn Select menu.
          </li>
        </ul>
        <CodeBlock title="columns.tsx" code={cellCode} />
        <p>
          The editor gets the size of its cell; anything larger overflows it. Paste and fill do not
          open the editor, so put the rules in <code>validate</code> or <code>schema</code> and not
          only in the control. <Link href="/docs/editing">Editing &amp; validation</Link> and{" "}
          <Link href="/docs/choice-editors">Select &amp; checkbox</Link> cover the built-in
          editors.
        </p>
      </DocsSection>

      <DocsSection title="Example: a date editor">
        <p>
          Gridly has no built-in date editor yet. The browser&apos;s own date input makes a small
          one; the Start date column of the <Link href="/playground">playground</Link> uses it.
        </p>
        <CodeBlock title="date-editor.tsx" code={dateCode} />
      </DocsSection>
    </DocsPage>
  );
}
