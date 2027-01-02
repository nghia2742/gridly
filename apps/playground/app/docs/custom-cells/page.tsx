import type { Metadata } from "next";
import { type ReactNode } from "react";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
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
import { statusCellCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Custom cells",
  description:
    "Typed Gridly cell renderers and renderEditor custom editors.",
};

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
        A value that passes the <Link href="/docs/validation#validation-order">validation order</Link>{" "}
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
    <DocsPage title="Custom cells" lead="Draw a cell and edit it with your own components.">
      <TopDemo hint="Double-click Status: a custom badge and menu. No shadcn/ui or Tailwind needed.">
        <DemoTabs label="Custom cells" title="members.tsx" code={statusCellCode}>
          <DirectoryGridDemo toolbar />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Return your content from <code>cell</code>.
              </>
            ),
          },
          {
            text: (
              <>
                For your own control, add <code>editable</code> and <code>renderEditor</code>. Call{" "}
                <code>commit(value)</code> to save and <code>cancel()</code> to close.
              </>
            ),
          },
          {
            text: (
              <>
                Put rules in <code>validate</code> or <code>schema</code>. Paste and fill never open
                your editor.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Cell rendering">
        <p>
          <code>cell</code> gets plain data and flags. Its output sits inside Gridly&apos;s{" "}
          <code>&lt;td&gt;</code>. Return a component element if you need hooks.
        </p>
        <PictureList columns={2} items={cellPictures} />
      </DocsSection>

      <DocsSection title="Custom editor lifecycle">
        <p>
          It gets the cell context without the flags, plus <code>error</code>, <code>commit</code>{" "}
          and <code>cancel</code>. Handle <Keys>Enter</Keys>, <Keys>Escape</Keys>, <Keys>Tab</Keys>{" "}
          and blur yourself.
        </p>
        <PictureList columns={2} ordered items={lifeSteps} />
      </DocsSection>

      <DocsSection title="Example: a date editor">
        <p>
          Gridly has a built-in <Link href="/docs/cell-types">date type</Link>. This shows how to
          write such an editor.
        </p>
        <AnnotatedSample title="date-editor.tsx" code={dateCode} notes={dateNotes} />
      </DocsSection>

      <Options
        head="Column field"
        rows={[
          ["cell", "Draws the cell at rest.", "The value as text"],
          ["renderEditor", "Your editor. It replaces the built-in one.", "Built-in editor"],
          ["editable", "Needed for renderEditor.", "Off"],
          [
            <code key="n">validate, schema</code>,
            <>
              The rules that <code>commit</code> and paste run.{" "}
              <Link href="/docs/validation">Validation</Link>
            </>,
            "Editor kind decides",
          ],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What does the cell context hold?",
            answer: (
              <div className="table-scroll table-stack">
                <table>
                  <thead>
                    <tr>
                      <th>Field</th>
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
                        <code>isActive, isSelected</code>
                      </td>
                      <td>
                        <code>boolean</code>
                      </td>
                      <td>Focus and selection flags.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ),
          },
          {
            question: "Why does my cell show undefined?",
            answer:
              "A number cell that was cleared in the editor holds undefined, so String(value) prints it. Write String(value ?? \"\").",
          },
          {
            question: "Do grid shortcuts fire inside my editor?",
            answer:
              "No. Keys pressed inside the editor are ignored by the grid, also in menus it opens elsewhere on the page.",
          },
          {
            question: "Can the editor be larger than its cell?",
            answer: "It has the size of its cell. Larger content overflows.",
          },
        ]}
      />
    </DocsPage>
  );
}
