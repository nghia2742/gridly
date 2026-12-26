import type { Metadata } from "next";
import Link from "next/link";
import { AddRowsDemo } from "@/components/demos/add-rows-demo";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GridSketch, type SketchCell } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Add and delete rows",
  description:
    "Let users add, insert, duplicate and delete rows in Gridly, paste past the last row, and save it all in one submit.",
};

const createCode = `const form = useGridForm<Item>({
  initialData: items,
  columns,
  getRowId: (row) => row.id,
  // A new row, with an ID that no other row has.
  createRow: () => ({ id: crypto.randomUUID(), name: "", stock: 0, price: 0 }),
  onSubmit: save,
});

return (
  <>
    <button onClick={() => form.addRows()}>Add row</button>
    <Grid {...form.gridProps} />
  </>
);`;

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
      lead="New and deleted rows are part of the draft, like edits. One save sends everything."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Add a row and save: the empty name is an error. Fill it in and save again, and the row gets
          its real ID. Right-click a cell for more.
        </DemoCaption>
        <AddRowsDemo />
      </DocsSection>

      <DocsSection title="Let users add rows">
        <p>
          Give the form a <code>createRow</code> function. Without it no row can be added.
        </p>
        <CodeBlock title="items-form.tsx" code={createCode} />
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
        <p>
          Each call is one undo step. A <code>Grid</code> that runs its own form takes{" "}
          <code>createRow</code> as a prop.
        </p>
      </DocsSection>

      <DocsSection title="The row menu">
        <p>
          With <code>createRow</code>, a right-click on a cell opens a menu: insert a row above or
          below, duplicate, delete. Select several rows first and it works on all of them.
        </p>
        <p>
          Keyboard: <Keys>Shift + F10</Keys> or the menu key. Turn the menu off with{" "}
          <code>{"rowMenu={false}"}</code>.
        </p>
        <p>
          A long press selects cells, so there is no row menu on touch screens. Give phone users
          buttons, or <Link href="/docs/row-selection#select-rows">checkboxes with an action</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Paste past the last row">
        <PictureList items={pastePictures} />
        <p>
          The new rows and the pasted values are one undo step. In the demo above, copy a few rows
          from a spreadsheet and paste them on the last row.
        </p>
      </DocsSection>

      <DocsSection title="Save the rows">
        <p>
          <code>onSubmit</code> gets the new rows in <code>addedRows</code> and the removed ones in{" "}
          <code>deletedRows</code>. <code>changedRows</code> has only rows that were there before.
        </p>
        <CodeBlock title="save.ts" code={saveCode} />
        <p>
          Return <code>ids</code> when your server makes the IDs. The grid then renames the rows, and
          undo, selection and focus stay with them.
        </p>
        <Details summary="When Gridly cannot find the ID field">
          Gridly writes the new ID into the field that holds the old one. When the ID is made of two
          fields, pass <code>{"setRowId: (row, rowId) => newRow"}</code> to say how.
        </Details>
      </DocsSection>

      <DocsSection title="Good to know">
        <ul>
          <li>
            A row that is added and deleted again is not sent. Errors in a deleted row do not block
            the save.
          </li>
          <li>
            Your own rules (<code>validate</code>, <code>schema</code>) check a new row at once, so a
            required field shows its error before anyone types.
          </li>
          <li>
            With a sort or a filter on, new rows wait at the end until the sort or filter changes.
            They do not jump away while someone fills them in.
          </li>
          <li>
            Use an ID from the row. The position of the row, <code>String(index)</code>, does not
            work, because it changes when rows move.
          </li>
          <li>Rows cannot be dragged to another place.</li>
        </ul>
        <p>
          Every option and result: <Link href="/docs/api#grid-props">API reference</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
