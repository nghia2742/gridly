import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";
import {
  GridSketch,
  type GridSketchProps,
  type SketchCellBox,
  type SketchMark,
} from "@/components/docs/grid-sketch";
import { PictureList } from "@/components/docs/picture-list";
import {
  Badge,
  CellInput,
  CellMessage,
  Chevron,
  messageWidth,
  SelectList,
} from "@/components/docs/sketch-parts";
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

const nameStatus: GridSketchProps["columns"] = [
  { label: "Name", width: 64 },
  { label: "Status", width: 104 },
];

/** Two rows with badges; the second status can be left out for an open editor. */
function StatusSketch({
  second = "pending",
  mark,
  overlay,
  pointer,
}: {
  second?: string | null;
  mark?: SketchMark[];
  overlay?: { height?: number; width?: number; draw: (cell: SketchCellBox) => ReactNode };
  pointer?: GridSketchProps["pointer"];
}) {
  return (
    <GridSketch
      columns={nameStatus}
      rows={[
        ["Ada", ""],
        ["Bo", { mark: mark ?? [] }],
      ]}
      overlay={{
        ...overlay,
        draw: (cell) => (
          <>
            <Badge box={cell(0, 1)} label="active" strong />
            {second === null ? null : <Badge box={cell(1, 1)} label={second} />}
            {overlay?.draw(cell)}
          </>
        ),
      }}
      {...(pointer ? { pointer } : {})}
    />
  );
}

const openEditor = {
  height: 148,
  draw: (cell: SketchCellBox) => (
    <>
      <Chevron box={cell(1, 1)} />
      <SelectList box={cell(1, 1)} options={["active", "pending", "paused"]} current={2} />
    </>
  ),
};

const cellPictures = [
  {
    title: "cell draws it",
    caption: "Your component, such as a badge.",
    art: <StatusSketch />,
  },
  {
    title: "renderEditor edits it",
    caption: "Your control opens in the cell.",
    art: <StatusSketch second={null} mark={["active"]} overlay={openEditor} />,
  },
];

const lifeSteps = [
  {
    title: "Open",
    caption: (
      <>
        Double-click, <Keys>F2</Keys>, typing or a second tap. The first control gets focus, unless
        you focus another.
      </>
    ),
    art: (
      <StatusSketch
        second={null}
        mark={["active"]}
        overlay={openEditor}
        pointer={[1, 1, 0.75, 0.55]}
      />
    ),
  },
  {
    title: "commit(value)",
    caption: (
      <>
        A value that passes the <Link href="/docs/editing#validation-order">validation order</Link>{" "}
        goes to the draft and the editor closes.
      </>
    ),
    art: <StatusSketch second="paused" mark={["active", "changed"]} />,
  },
  {
    title: "Invalid commit",
    caption: (
      <>
        Nothing is written and the editor stays open. Gridly shows <code>error</code> with{" "}
        <code>role=&quot;alert&quot;</code>.
      </>
    ),
    art: (
      <StatusSketch
        second={null}
        overlay={{
          height: 108,
          width: 64 + messageWidth("Choose a status"),
          draw: (cell) => (
            <>
              <CellInput box={cell(1, 1)} value="gone" />
              <CellMessage box={cell(1, 1)} text="Choose a status" />
            </>
          ),
        }}
      />
    ),
  },
  {
    title: "cancel()",
    caption: "Closes without saving. Focus returns to the cell, as after commit.",
    art: <StatusSketch mark={["active"]} />,
  },
];

export default function CustomCellsDocsPage() {
  return (
    <DocsPage
      title="Custom cells and editors"
      lead={
        <>
          Draw cells with <code>cell</code> and edit them with <code>renderEditor</code>. Gridly
          keeps focus, selection, keys and validation.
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
        <PictureList columns={2} items={cellPictures} />
        <p>
          <code>cell</code> gets plain data and flags, never table internals. Its output sits inside
          Gridly&apos;s <code>&lt;td&gt;</code>. Return a component element if you need hooks.
        </p>
        <Details summary="Cell context fields">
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
        </Details>
      </DocsSection>

      <DocsSection title="Custom editor lifecycle">
        <p>
          <code>renderEditor</code> needs <code>editable: true</code> and replaces the built-in
          editor. It gets the cell context without the flags, plus <code>error</code>,{" "}
          <code>commit</code> and <code>cancel</code>.
        </p>
        <PictureList columns={2} ordered items={lifeSteps} />
        <p>
          <strong>Handle these yourself:</strong> <Keys>Enter</Keys>, <Keys>Escape</Keys>,{" "}
          <Keys>Tab</Keys> and blur. Grid shortcuts ignore keys pressed inside the editor, portals
          too.
        </p>
        <CodeBlock title="columns.tsx" code={cellCode} />
        <p>
          The editor has the size of its cell; larger content overflows. Paste and fill skip it, so
          put rules in <code>validate</code> or <code>schema</code>. Built-in editors:{" "}
          <Link href="/docs/editing">Editing &amp; validation</Link> and{" "}
          <Link href="/docs/choice-editors">Select &amp; checkbox</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Example: a date editor">
        <p>
          Gridly has a built-in <Link href="/docs/cell-types">date type</Link>. This example shows
          how to write such an editor yourself.
        </p>
        <AnnotatedSample title="date-editor.tsx" code={dateCode} notes={dateNotes} />
      </DocsSection>
    </DocsPage>
  );
}
