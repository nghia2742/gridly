import type { Metadata } from "next";
import Link from "next/link";
import { SavingDemo } from "@/components/demos/saving-demo";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { ErrorLines, ServerBox, Stack } from "@/components/docs/sketch-parts";

export const metadata: Metadata = {
  title: "Saving",
  description:
    "Save the good rows of a Gridly form when others are refused, keep a draft over a page reload, and ask before the page is left.",
};

const partialCode = `<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={async ({ changedRows }) => {
    const response = await fetch("/api/products", {
      method: "PATCH",
      body: JSON.stringify(changedRows),
    });
    if (!response.ok) throw new Error("Save failed");

    // [{ rowId: "r2", columnId: "price", message: "Up to $100" },
    //  { rowId: "r4", message: "Someone is counting this product" }]
    const { errors } = await response.json();
    return { errors, saved: "others" };
  }}
/>`;

const outcomeCode = `const outcome = await form.submit();

if (outcome.status === "partial") {
  outcome.savedRowIds;   // these rows are saved
  outcome.unsavedRowIds; // these are still changes
  outcome.errors;        // refused cells
  outcome.rowErrors;     // refused rows
}`;

const draftCode = `// Outside the component. One key per table and per user.
const draft = { key: \`products-\${userId}\`, version: 1 };

<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={save}
  persistDraft={draft}
/>`;

const signOutCode = `localStorage.removeItem(\`gridly-draft:products-\${userId}\`);`;

const restoredCode = `const form = useGridForm({ initialData, columns, getRowId, persistDraft: draft });

const { restoredDraft } = form;
if (restoredDraft !== null) {
  restoredDraft.savedAt; // a Date
  restoredDraft.cells;   // also addedRows and deletedRows: how many came back
  restoredDraft.dropped; // [{ kind, rowId, columnId, value, reason }]
}`;

const warnCode = `<Grid data={products} columns={columns} getRowId={getRowId} onSubmit={save} warnOnLeave />`;

const skuPrice: GridSketchProps["columns"] = [
  { label: "SKU", width: 84 },
  { label: "Price", width: 64, align: "right" },
];

const partialPicture = [
  {
    title: "The good rows are saved",
    caption: "The refused row keeps its edit and its error. The next save sends only that row.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <Stack>
            <GridSketch
              columns={skuPrice}
              rows={[
                ["TEA-001", { text: "5", mark: "changed" }],
                ["TEA-002", { text: "150", mark: "changed" }],
              ]}
            />
            <ServerBox lines={["your server", "row 2: too high"]} tone="error" />
          </Stack>
        }
        after={
          <Stack>
            <GridSketch
              columns={skuPrice}
              rows={[
                ["TEA-001", "5"],
                ["TEA-002", { text: "150", mark: ["invalid", "changed"] }],
              ]}
            />
            <ErrorLines count="1 error" items={["Row 2, Price: Up to $100"]} width={200} />
          </Stack>
        }
      />
    ),
  },
];

export default function SavingDocsPage() {
  return (
    <DocsPage
      title="Saving"
      lead="Save the rows your server accepts, and do not lose the others: not to an error, and not to a page reload."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Change the price of Green tea to 5, of Black tea to 150, and the name of Glass cup. Save:
          one row is saved and two are refused. Then reload the page. The two edits are still there.
        </DemoCaption>
        <SavingDemo />
        <p className="text-sm text-muted-foreground">
          The pretend server forgets what it saved when you reload. The draft is kept in this
          browser until you save or discard it.
        </p>
      </DocsSection>

      <DocsSection title="Save only some rows">
        <p>
          Without <code>saved</code>, one error leaves the whole draft unsaved. Return{" "}
          <code>saved: &quot;others&quot;</code> when your server did save the rows without an
          error.
        </p>
        <PictureList items={partialPicture} />
        <CodeBlock title="products.tsx" code={partialCode} />
        <DocsTable
          head={["You return", "What is saved"]}
          rows={[
            [<code key="r">{"{ errors }"}</code>, "Nothing, when there is at least one error."],
            [
              <code key="r">{'{ errors, saved: "others" }'}</code>,
              "Every row you were sent that has no error.",
            ],
            [
              <code key="r">{'{ errors, saved: ["r1", "r3"] }'}</code>,
              "Those rows. The others stay changes, with or without an error.",
            ],
          ]}
        />
        <p>
          A row is saved whole or not at all. When it has an error it is not saved, even if you list
          it in <code>saved</code>. Added and deleted rows follow the same rule.
        </p>
        <p>
          Use the row IDs you were sent in <code>errors</code>. If one names a row that was not
          sent, <code>saved: &quot;others&quot;</code> counts no row as saved, and the console says
          so.
        </p>
        <p>
          You can load the rows again after a partial save and pass them to <code>Grid</code> as new{" "}
          <code>data</code>. The refused edits stay, with their errors.
        </p>
        <p>
          In <code>Grid</code>, unsaved changes stay when new <code>data</code> comes while a save
          runs, or later while something of that save is still unsaved. With{" "}
          <code>persistDraft</code> they always stay. Otherwise a new <code>data</code> array starts
          the form again and drops them, so keep <code>data</code> in state.
        </p>
        <CodeBlock title="outcome" code={outcomeCode} />
        <p>
          When every row is saved, the outcome is <code>submitted</code>. When none is, it is{" "}
          <code>rejected</code>. All of them are listed in{" "}
          <Link href="/docs/form-errors-submit#submit-outcomes">Submit outcomes</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Refuse a whole row">
        <p>
          Leave out <code>columnId</code> when no single cell is wrong, for example when a row cannot
          be deleted. The error is in <code>form.rowErrors</code> and at the top of the error list.
        </p>
        <p>
          It goes away when the row is edited, when its deletion is undone, and at the next save. It
          does not block that save, because only your server knows if it accepts the row now. An
          error on a cell does block, until the cell changes.
        </p>
      </DocsSection>

      <DocsSection title="Keep a draft over a reload">
        <p>
          <code>persistDraft</code> stores unsaved changes in the browser. After a reload they are
          back in the grid, with the text &quot;Unsaved changes restored&quot;.
        </p>
        <CodeBlock title="products.tsx" code={draftCode} />
        <p>
          <strong>Do not use it for secret data.</strong> The draft is plain text in{" "}
          <code>localStorage</code>. Every script on your site and everyone who uses this browser
          profile can read it, and it stays until it is saved or discarded. Remove it when the user
          signs out:
        </p>
        <CodeBlock title="sign-out.ts" code={signOutCode} />
        <ul>
          <li>
            <strong>Two tabs share one draft.</strong> The tab that writes last wins.
          </li>
          <li>
            <strong>
              A new <code>data</code> array on <code>Grid</code> keeps it.
            </strong>{" "}
            So a library may load the rows again by itself. While the table is empty, the draft waits
            for its rows. <code>form.reset(rows)</code> does drop the draft.
          </li>
          <li>
            <strong>Another table needs another key.</strong> Change <code>key</code> and the rows in
            the same render. The draft of the first table stays in the browser until you come back.
          </li>
          <li>
            <strong>It does not work with rows from a server.</strong>{" "}
            <code>persistDraft</code> is ignored with{" "}
            <Link href="/docs/server-data">useGridServerData</Link>. Use <code>warnOnLeave</code>{" "}
            there.
          </li>
        </ul>
        <DocsTable
          head={["Option", "What it does"]}
          rows={[
            [<code key="o">key</code>, "Names the draft. A new key counts from the next new rows on."],
            [
              <code key="o">version</code>,
              "Change it when your rows or columns change shape. Older drafts are thrown away.",
            ],
            [
              <code key="o">storage</code>,
              <>
                Where to keep it. Default <code>localStorage</code>. <code>sessionStorage</code>{" "}
                forgets it when the tab is closed.
              </>,
            ],
            [
              <code key="o">onError</code>,
              "Called when the draft could not be stored, for example because the storage is full.",
            ],
          ]}
        />
      </DocsSection>

      <DocsSection title="When the data has changed">
        <p>
          Someone may save the same row while your user is away. Gridly restores a cell only when
          its original value is still the same. Any other change is dropped and counted, so a draft
          never writes over newer data without notice. The same happens when new <code>data</code>{" "}
          comes while your user is editing.
        </p>
        <CodeBlock title="restored-draft.ts" code={restoredCode} />
        <DocsTable
          head={["Reason", "Why it did not come back"]}
          rows={[
            [
              <code key="r">conflict</code>,
              "The original value changed, or the ID of an added row is in use.",
            ],
            [<code key="r">missing</code>, "The row or the column is gone."],
            [
              <code key="r">not-stored</code>,
              "The value cannot be written as text, for example an object of your own class.",
            ],
            [
              <code key="r">unreadable</code>,
              "The browser holds an object or a list, and the column cannot show it.",
            ],
          ]}
        />
        <Details summary="When the draft is written and restored">
          It is written within half a second of an edit, and when the page is closed. It is restored
          after the first render, because a server has no browser storage. Only the changes are
          stored, not the table. The undo history and the errors from your server do not come back.
        </Details>
      </DocsSection>

      <DocsSection title="Ask before leaving">
        <p>
          With <code>warnOnLeave</code> the browser asks before the page is closed or reloaded with
          unsaved changes. You do not need it together with <code>persistDraft</code>.
        </p>
        <CodeBlock title="products.tsx" code={warnCode} />
        <p>
          The text is the browser&apos;s own and cannot be changed. It does not ask when a link in
          your app opens another route. For that, check <code>form.isDirty</code> in your router.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
