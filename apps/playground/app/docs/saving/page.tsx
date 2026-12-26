import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { ErrorLines, ServerBox, Stack } from "@/components/docs/sketch-parts";
import { SavingDemo } from "@/components/demos/saving-demo";
import { savingCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Saving and drafts",
  description:
    "Save the good rows when others are refused, keep a draft over a page reload, and ask before the page is left.",
};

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
      title="Saving and drafts"
      lead="Save the rows your server accepts, and lose nothing to an error or a reload."
    >
      <TopDemo hint="Change Green tea's price to 5 and Black tea's to 150, then Save. Reload: the refused edit is still there.">
        <DemoTabs label="Saving" title="products.tsx" code={savingCode}>
          <SavingDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                From <code>onSubmit</code>, return <code>{'{ errors, saved: "others" }'}</code> when
                your server saved the other rows.
              </>
            ),
          },
          {
            text: (
              <>
                Keep the draft over a reload with <code>persistDraft</code>.
              </>
            ),
            code: <CodeBlock title="products.tsx" code={draftCode} />,
          },
        ]}
      />

      <DocsSection title="Save only some rows" anchors={["refuse-a-whole-row"]}>
        <p>
          Without <code>saved</code>, one error leaves the whole draft unsaved. A row is saved whole
          or not at all. Leave out <code>columnId</code> to refuse a whole row.
        </p>
        <PictureList items={partialPicture} />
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
      </DocsSection>

      <DocsSection title="Keep a draft over a reload">
        <p>
          Unsaved changes are stored in the browser and come back with &quot;Unsaved changes
          restored&quot;. A cell comes back only if its original value is still the same, so a draft
          never overwrites newer data unseen.
        </p>
        <p>
          <strong>Do not use it for secret data.</strong> The draft is plain text in{" "}
          <code>localStorage</code>, readable by every script on your site and by anyone using this
          browser profile, until it is saved or discarded. Remove it on sign out:
        </p>
        <CodeBlock title="sign-out.ts" code={signOutCode} />
        <p>
          <strong>Two tabs share one draft</strong>, and the tab that writes last wins. It does not
          work with rows from <Link href="/docs/server-data">useGridServerData</Link>.
        </p>
      </DocsSection>

      <Options
        rows={[
          ["persistDraft", "{ key, version?, storage?, onError? }: stores the draft.", "Off"],
          ["warnOnLeave", "Ask before the page is left with unsaved changes.", "Off"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "What goes into persistDraft?",
            answer: (
              <DocsTable
                head={["Field", "What it does"]}
                rows={[
                  [<code key="f">key</code>, "Required. Names the draft: one per table and user."],
                  [
                    <code key="f">version</code>,
                    "Change it when rows or columns change shape. Older drafts are thrown away.",
                  ],
                  [
                    <code key="f">storage</code>,
                    "localStorage by default. sessionStorage forgets the draft when the tab closes.",
                  ],
                  [<code key="f">onError</code>, "Called when the draft could not be stored."],
                ]}
              />
            ),
          },
          {
            question: "What if errors name rows that were not sent?",
            answer: (
              <>
                Use the row IDs you were sent. With one that was not, <code>saved: &quot;others&quot;</code>{" "}
                counts no row as saved, and the console says so.
              </>
            ),
          },
          {
            question: "Can the browser warn before the page is left?",
            id: "ask-before-leaving",
            answer: (
              <>
                <p>
                  Yes, with <code>warnOnLeave</code>, when there are unsaved changes. Not needed with{" "}
                  <code>persistDraft</code>.
                </p>
                <CodeBlock title="products.tsx" code={warnCode} />
              </>
            ),
          },
          {
            question: "What did a restored draft bring back?",
            id: "when-the-data-has-changed",
            answer: (
              <>
                <p>
                  <code>form.restoredDraft</code> says what came back, and what was dropped and why.
                </p>
                <CodeBlock title="restored-draft.ts" code={restoredCode} />
              </>
            ),
          },
          {
            question: "What is the outcome of a partial save?",
            answer: (
              <>
                <CodeBlock title="outcome" code={outcomeCode} />
                <code>partial</code>. <code>submitted</code> when every row is saved,{" "}
                <code>rejected</code> when none is.{" "}
                <Link href="/docs/forms#submit-outcomes">All outcomes</Link>
              </>
            ),
          },
          {
            question: "Can I load the rows again after a partial save?",
            answer: (
              <>
                Yes: pass them to <code>Grid</code> as new <code>data</code>. Unsaved edits stay when
                new data comes while a save runs, or while something of that save is unsaved. With{" "}
                <code>persistDraft</code> they always stay. Otherwise a new <code>data</code> array
                starts the form again, so keep <code>data</code> in state.
              </>
            ),
          },
          {
            question: "When does a row error go away?",
            answer:
              "When the row is edited, its deletion is undone, or at the next save. It does not block that save, because only your server knows if it accepts the row now.",
          },
          {
            question: "Does a new data array or another table drop the draft?",
            answer: (
              <>
                A new <code>data</code> array keeps it, so a library may load again by itself. While
                the table is empty the draft waits for its rows. <code>form.reset(rows)</code> drops
                it. Another table needs another <code>key</code>, changed in the same render as the
                rows.
              </>
            ),
          },
          {
            question: "Why did a cell not come back?",
            answer: (
              <DocsTable
                head={["Reason", "Meaning"]}
                rows={[
                  [<code key="r">conflict</code>, "The original value changed, or the ID of an added row is in use."],
                  [<code key="r">missing</code>, "The row or the column is gone."],
                  [<code key="r">not-stored</code>, "The value cannot be written as text, such as an object of your own class."],
                  [<code key="r">unreadable</code>, "The browser holds an object or a list, and the column cannot show it."],
                ]}
              />
            ),
          },
          {
            question: "When is the draft written and restored?",
            answer:
              "Within half a second of an edit, and when the page closes. It comes back after the first render, because a server has no browser storage. Only changes are stored. The undo history and server errors do not come back.",
          },
          {
            question: "Can I change the text the browser asks with?",
            answer: (
              <>
                No. It also does not ask when a link in your app opens another route: check{" "}
                <code>form.isDirty</code> in your router.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
