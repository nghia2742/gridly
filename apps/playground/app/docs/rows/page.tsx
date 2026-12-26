import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { AddRowsDemo } from "@/components/demos/add-rows-demo";
import { addRowsCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Add and delete rows",
  description:
    "Let users add, insert, duplicate and delete rows in Gridly, paste past the last row, and save it all in one submit.",
};

const saveCode = `async function save({ changedRows, addedRows, deletedRows }) {
  const response = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      update: changedRows,
      create: addedRows,
      remove: deletedRows.map((row) => row.id),
    }),
  });
  if (!response.ok) throw new Error("Could not save");

  // The server answers with the real ID of each new row:
  // { ids: { "temporary-id": "42" } }
  const { ids } = await response.json();
  return { ids };
}`;

const changed = (text: string): SketchCell => ({ text, mark: ["selected", "changed"] });

const nameStock = [
  { label: "Name", width: 64 },
  { label: "Stock", width: 56, align: "right" as const },
];

const pastePictures = [
  {
    title: 'pasteOverflow: "clip"',
    caption: "The default. What does not fit is dropped.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={nameStock}
            rows={[
              ["Tea", "120"],
              [{ text: "Pot", mark: ["active", "selected"] }, "14"],
            ]}
          />
        }
        after={
          <GridSketch
            columns={nameStock}
            rows={[
              ["Tea", "120"],
              [changed("Mug"), changed("30")],
            ]}
          />
        }
      />
    ),
  },
  {
    title: 'pasteOverflow: "addRows"',
    caption: "One new row for each pasted row that does not fit.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={nameStock}
            rows={[
              ["Tea", "120"],
              [{ text: "Pot", mark: ["active", "selected"] }, "14"],
            ]}
          />
        }
        after={
          <GridSketch
            columns={nameStock}
            rows={[
              ["Tea", "120"],
              [changed("Mug"), changed("30")],
              [changed("Cup"), changed("45")],
              [changed("Jar"), changed("12")],
            ]}
          />
        }
      />
    ),
  },
];

export default function RowsDocsPage() {
  return (
    <DocsPage
      title="Add and delete rows"
      lead="Let users add, copy and remove rows. One save sends everything."
    >
      <TopDemo hint="Add a row and save: the empty name is an error. Fill it in and save again. Right-click a cell for more.">
        <DemoTabs label="Add and delete rows" title="items-form.tsx" code={addRowsCode}>
          <AddRowsDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Pass <code>createRow</code>: it makes a new row with its own ID. To{" "}
                <code>Grid</code>, or to <code>useGridForm</code>.
              </>
            ),
          },
          {
            text: (
              <>
                Save <code>addedRows</code> and <code>deletedRows</code> in <code>onSubmit</code>.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Let users add rows">
        <p>Each call is one undo step. Without <code>createRow</code> no row can be added.</p>
        <DocsTable
          head={["Call", "What it does"]}
          rows={[
            [<code key="call">form.addRows(3)</code>, "Adds rows at the end. One when you give no number."],
            [
              <code key="call">{'form.insertRow({ after: "7" })'}</code>,
              <>
                Adds a row next to another. <code>before</code> works too.
              </>,
            ],
            [
              <code key="call">{'form.duplicateRow("7")'}</code>,
              "Adds a copy below the row, with a new ID.",
            ],
            [
              <code key="call">{'form.deleteRows(["7", "8"])'}</code>,
              <>
                Deletes rows. Works without <code>createRow</code>.
              </>,
            ],
          ]}
        />
      </DocsSection>

      <DocsSection title="The row menu">
        <p>
          With <code>createRow</code>, a right-click on a cell inserts, duplicates or deletes the
          selected rows. <Keys>Shift + F10</Keys> or the menu key does it too.
        </p>
      </DocsSection>

      <DocsSection title="Paste past the last row">
        <p>
          By default the rest is dropped. With <code>pasteOverflow: &quot;addRows&quot;</code> it
          becomes new rows, in one undo step.
        </p>
        <PictureList items={pastePictures} />
      </DocsSection>

      <DocsSection title="Save the rows">
        <p>
          <code>changedRows</code> has only rows that were there before. Return <code>ids</code> when
          your server makes the IDs: the grid renames the rows.
        </p>
        <CodeBlock title="save.ts" code={saveCode} />
      </DocsSection>

      <Options
        rows={[
          ["createRow", "Makes a new row with an ID no other row has.", "No adding"],
          ["pasteOverflow", '"addRows" adds rows for a paste that is too long.', '"clip"'],
          ["rowMenu", "The menu on a right-click.", "On, with createRow"],
          ["setRowId", "(row, rowId) => newRow, when the ID is not simply one field.", "Found by itself"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "When are required cells marked?",
            answer: "A new row starts without errors. Cells nobody filled in are marked when the user saves.",
          },
          {
            question: "Is a row that was added and deleted again sent?",
            answer: "No. Errors in a deleted row do not block the save either.",
          },
          {
            question: "Where do new rows go while sorted or filtered?",
            answer: "They wait at the end until the sort or filter changes, so they do not jump away.",
          },
          {
            question: "What can a row ID be?",
            answer: (
              <>
                A value from the row. The position, <code>String(index)</code>, does not work because
                it changes when rows move.
              </>
            ),
          },
          {
            question: "How do phone users add or delete rows?",
            answer: (
              <>
                A long press selects cells, so there is no row menu. Give them buttons, or{" "}
                <Link href="/docs/row-selection#select-rows">checkboxes with an action</Link>.
              </>
            ),
          },
          { question: "Can rows be dragged?", answer: "No." },
        ]}
      />
    </DocsPage>
  );
}
