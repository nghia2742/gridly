import type { Metadata } from "next";
import { type ReactNode } from "react";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { GridSketch, type GridSketchProps, type SketchMark } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { ActionBar, ErrorLines, ServerBox, Stack } from "@/components/docs/sketch-parts";
import { FormDemo } from "@/components/demos/form-demo";
import { errorFormCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Forms and errors",
  description:
    "Edit a whole table as a form: track changes, list errors, and submit all changes once with server errors.",
};

const errorListCode = `import { Grid, GridErrorList, useGridForm } from "@niano/gridly";

const form = useGridForm({ initialData, columns, getRowId });

<Grid {...form.gridProps} />
<GridErrorList form={form} limit={50} />`;

const goToCode = `// Selects, focuses and scrolls to the cell.
const found = form.goToCell({ rowId: "r4", columnId: "stock" });`;

const submitCode = `const form = useGridForm({
  initialData,
  columns,
  getRowId,
  onSubmit: async ({ data, changes, changedRows }) => {
    const response = await fetch("/api/products", {
      method: "PATCH",
      body: JSON.stringify(changedRows),
    });
    if (response.status === 422) {
      // [{ rowId, columnId, message }]
      return { errors: await response.json() };
    }
    if (!response.ok) throw new Error("Save failed");
  },
});

<button
  disabled={form.isSubmitting}
  onClick={() => form.submit()}
>
  Save
</button>`;

const outcomeCode = `const outcome = await form.submit();

if (outcome.status === "blocked") {
  const [first] = outcome.errors;
  if (first) form.goToCell(first);
}`;

const skuStock: GridSketchProps["columns"] = [
  { label: "SKU", width: 84 },
  { label: "Stock", width: 64, align: "right" },
];

const skuPrice: GridSketchProps["columns"] = [
  { label: "SKU", width: 84 },
  { label: "Price", width: 64, align: "right" },
];

const listPicture = [
  {
    title: "Counted and listed",
    caption: "GridErrorList has a button for each error, even in rows a filter hides.",
    wide: true,
    art: (
      <Stack>
        <GridSketch
          columns={[skuStock[0]!, skuStock[1]!, skuPrice[1]!]}
          rows={[
            ["TEA-001", "120", "5"],
            ["TEA-002", { text: "abc", mark: ["invalid", "changed"] }, "4"],
            ["CUP-010", "35", { text: "-1", mark: ["invalid", "changed"] }],
            ["CUP-011", { text: "x", mark: ["invalid", "changed"] }, "9"],
          ]}
        />
        <ErrorLines
          count="3 errors"
          items={["Row 2, Stock: Invalid number", "Row 3, Price: Price must be more than 0"]}
          more="1 more not listed"
        />
      </Stack>
    ),
  },
];

const outcome = (stock: string, mark: SketchMark[], box?: ReactNode) => (
  <Stack>
    <GridSketch
      columns={skuStock}
      rows={[
        ["TEA-001", "120"],
        ["TEA-002", { text: stock, mark }],
      ]}
    />
    {box}
  </Stack>
);

const outcomePictures = [
  {
    title: "submitted",
    caption: "Saved. These rows are now the original, so isDirty is false.",
    art: outcome("95", [], <ServerBox lines={["onSubmit", "saved"]} />),
  },
  {
    title: "blocked",
    caption: "Cells have errors, listed in errors. Nothing is sent.",
    art: outcome(
      "abc",
      ["invalid", "changed"],
      <ServerBox lines={["onSubmit", "not called"]} tone="off" />,
    ),
  },
  {
    title: "rejected",
    caption: "onSubmit returned errors and nothing is saved. The draft is kept.",
    art: outcome(
      "95",
      ["invalid", "changed"],
      <ServerBox lines={["onSubmit", "returns errors"]} tone="error" />,
    ),
  },
  {
    title: "failed",
    caption: "onSubmit threw; see error. The draft is kept.",
    art: outcome("95", ["changed"], <ServerBox lines={["onSubmit", "throws"]} tone="error" />),
  },
];

const actionsCode = `import { Grid, GridErrorList } from "@niano/gridly";

<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveProducts(changedRows)}
  renderActions={(form) => (
    <div className="toolbar">
      <span>{form.changes.length} changed</span>
      <button disabled={!form.isDirty} onClick={() => form.reset()}>
        Discard
      </button>
      <button disabled={form.isSubmitting} onClick={() => form.submit()}>
        Save
      </button>
      <GridErrorList form={form} />
    </div>
  )}
/>`;

const changesCode = `form.changes;
// [{ rowId: "r2", columnId: "stock", previous: 80, next: 95 }]

form.isDirty; // true while anything changed, rows included
form.data;    // the draft rows, edited or not`;

const formPicture = [
  {
    title: "A grid is a form",
    caption: "One editable column is enough. Without one, the table is read-only.",
    wide: true,
    art: (
      <Stack>
        <ActionBar
          summary="2 changed cells"
          width={430}
          buttons={[{ label: "Discard changes" }, { label: "Save changes", primary: true }]}
        />
        <GridSketch
          columns={[
            { label: "SKU", width: 190 },
            { label: "Name", width: 130 },
            { label: "Stock", width: 110, align: "right" },
          ]}
          rows={[
            ["TEA-001", "Green tea", { text: "95", mark: "changed" }],
            ["TEA-002", "Black tea", { text: "abc", mark: ["invalid", "changed"] }],
            ["CUP-010", "Ceramic cup", "35"],
          ]}
        />
        <ErrorLines count="1 error" items={["Row 2, Stock: Invalid number"]} width={430} />
      </Stack>
    ),
  },
];

const changePicture = [
  {
    title: "Original and draft",
    caption: "Undo, or type the old value back, and the change is gone.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={skuStock}
            rows={[
              ["TEA-001", "120"],
              ["TEA-002", "80"],
            ]}
          />
        }
        after={
          <GridSketch
            columns={skuStock}
            rows={[
              ["TEA-001", "120"],
              ["TEA-002", { text: "95", mark: "changed" }],
            ]}
          />
        }
      />
    ),
  },
];

const invalidPictures = [
  {
    title: "Kind from value",
    caption: "Without editor, text pasted into a number cell is an error.",
    art: (
      <GridSketch
        columns={skuStock}
        rows={[
          ["TEA-001", "120"],
          ["TEA-002", { text: "n/a", mark: ["invalid", "changed", "active"] }],
        ]}
      />
    ),
  },
  {
    title: "Leaving saves",
    caption: (
      <>
        A number editor saves even invalid text. <Keys>Escape</Keys> cancels.
      </>
    ),
    art: (
      <GridSketch
        columns={skuStock}
        rows={[
          [
            { text: "TEA-001", mark: "active" },
            { text: "1o", mark: ["invalid", "changed"] },
          ],
          ["TEA-002", "80"],
        ]}
        pointer={[0, 0, 0.75, 0.55]}
      />
    ),
  },
  {
    title: "Loaded rows pass",
    caption: "Only changed cells are checked, so a bad loaded value shows no error.",
    art: (
      <GridSketch
        columns={skuStock}
        rows={[
          ["TEA-001", "-4"],
          ["TEA-002", "80"],
        ]}
      />
    ),
  },
];

const shortCode = `<Grid
  data={products}
  columns={columns}
  getRowId={(row) => row.id}
  onSubmit={({ changedRows }) => saveProducts(changedRows)}
/>`;

const resetCode = `// Drop the draft and go back to the original rows.
form.reset();

// After saving elsewhere: make the saved rows the new original.
form.reset(savedRows);`;

export default function FormsDocsPage() {
  return (
    <DocsPage
      title="Forms and errors"
      lead="The whole table is one form: edit freely, fix errors, save once."
    >
      <TopDemo
        hint={
          <>
            Type <code>abc</code> into Stock, click its entry in the list, fix it and Save. The
            pretend server refuses prices over $100.
          </>
        }
      >
        <DemoTabs label="Errors and submit" title="product-form.tsx" code={errorFormCode}>
          <FormDemo errorList submit />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Make a column <code>editable</code> and pass <code>onSubmit</code>. The grid shows
                the change count, Discard, Save and the errors.
              </>
            ),
            code: <CodeBlock title="product-form.tsx" code={shortCode} />,
          },
          {
            text: (
              <>
                For your own toolbar, run the form with <code>useGridForm</code> and spread{" "}
                <code>gridProps</code> onto <code>Grid</code>, as the Code tab does.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="The short way">
        <p>
          One editable column makes a form. Without one, the table is read-only.{" "}
          <code>renderActions</code> replaces the bar and the error list, so add{" "}
          <code>GridErrorList</code> yourself.
        </p>
        <PictureList items={formPicture} />
        <CodeBlock title="product-form.tsx" code={actionsCode} />
      </DocsSection>

      <DocsSection title="Changed cells" anchors={["set-up-a-form", "cell-markers"]}>
        <p>
          The form keeps the original and the draft. A corner marks a change, a wavy line an error.
        </p>
        <PictureList items={changePicture} />
        <CodeBlock title="changes" code={changesCode} />
      </DocsSection>

      <DocsSection title="Invalid values stay">
        <p>
          Paste, fill and cut write every value. Invalid ones stay as errors to fix in place. The
          rules are on <Link href="/docs/validation">Validation</Link>.
        </p>
        <PictureList items={invalidPictures} />
      </DocsSection>

      <DocsSection title="The error list" anchors={["go-to-a-cell"]}>
        <p>
          <code>GridErrorList</code> counts the errors and has a button for each. A click goes to the
          cell, also in a hidden column or a filtered-out row.
        </p>
        <PictureList items={listPicture} />
        <CodeBlock title="error-list.tsx" code={errorListCode} />
        <CodeBlock title="goToCell" code={goToCode} />
      </DocsSection>

      <DocsSection title="Submit all changes" anchors={["server-errors"]}>
        <p>
          <code>form.submit()</code> calls <code>onSubmit</code> only when no cell has an error,
          hidden rows included.
        </p>
        <AnnotatedSample
          title="save.tsx"
          code={submitCode}
          notes={[
            {
              title: "One call",
              body: "The whole draft, changed cells and changed rows.",
              at: "onSubmit: async",
            },
            {
              title: "Refuse cells",
              body: (
                <>
                  Return <code>errors</code>. They stay until the value changes.
                </>
              ),
              at: ["status === 422", "}"],
            },
            {
              title: "No double saves",
              body: (
                <>
                  While it runs, <code>isSubmitting</code> is true and another submit does nothing.
                </>
              ),
              at: ["<button", "</button>"],
            },
          ]}
        />
      </DocsSection>

      <DocsSection title="Submit outcomes">
        <p>
          <code>submit()</code> never throws. Its <code>status</code> says how it ended.
        </p>
        <PictureList columns={2} items={outcomePictures} />
        <CodeBlock title="outcome" code={outcomeCode} />
      </DocsSection>

      <Options
        head="Prop or option"
        rows={[
          ["onSubmit", "Gets every change, once no cell has an error.", "None"],
          ["actions", "The bar with the count, Discard, Save and the error list.", "On"],
          ["renderActions", "(form) => your own bar above the grid.", "Built-in bar"],
          ["initialData", "The rows of useGridForm. Read once; reset() loads new ones.", "Required"],
          [<code key="n">limit</code>, "On GridErrorList: how many errors are listed.", "100"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Which should I use: the bar, renderActions or useGridForm?",
            answer: (
              <DocsTable
                head={["Use", "When"]}
                rows={[
                  ["The built-in bar", "A changed count, Discard, Save and the error list are enough."],
                  [<code key="r">renderActions</code>, "You want your own bar above the grid."],
                  [
                    <code key="u">useGridForm</code>,
                    "You need something below the grid, or the form elsewhere on the page.",
                  ],
                  [<code key="a">actions={"{false}"}</code>, "You want no bar and no error list."],
                ]}
              />
            ),
          },
          {
            question: "Why are my changes computed again on every render?",
            answer: (
              <>
                Define <code>columns</code> and <code>getRowId</code> outside the component.{" "}
                <code>getRowId</code> is required: changes follow rows by ID. Sorting and filtering
                do not count as changes.
              </>
            ),
          },
          {
            question: "How do I drop the draft or load new rows?",
            id: "reset-the-draft",
            answer: (
              <>
                <CodeBlock title="reset" code={resetCode} />
                <p>
                  Undo history stays; steps that no longer fit are skipped. A reload also drops the
                  draft, unless you <Link href="/docs/saving#keep-a-draft-over-a-reload">keep it</Link>.
                </p>
              </>
            ),
          },
          {
            question: "Are rows that were loaded already wrong marked?",
            answer: "No. Only changed cells are checked, so a bad loaded value shows no error.",
          },
          {
            question: "What happens to cells edited while saving?",
            answer: (
              <>
                They stay changes. Added and deleted rows come as <code>addedRows</code> and{" "}
                <code>deletedRows</code>; see <Link href="/docs/rows#save-the-rows">Save the rows</Link>.
              </>
            ),
          },
          {
            question: "What do the other outcomes mean?",
            answer: (
              <>
                <code>partial</code>: some rows are saved, see{" "}
                <Link href="/docs/saving">Saving and drafts</Link>. <code>unchanged</code>: no
                changes, or no <code>onSubmit</code>, so nothing is sent. <code>busy</code>: another
                submit is running.
              </>
            ),
          },
          {
            question: "Which classes mark the cells and the list?",
            answer: (
              <>
                <code>gridly-cell-changed</code>, <code>gridly-cell-invalid</code> (with{" "}
                <code>aria-invalid</code>), <code>gridly-cell-error</code> and{" "}
                <code>gridly-error-list</code>. Colors come from{" "}
                <code>--gridly-color-changed-marker</code> and{" "}
                <code>--gridly-color-invalid-bg</code>. <Link href="/docs/api#styling">All classes</Link>
              </>
            ),
          },
          {
            question: "When can goToCell not reach a cell?",
            answer: (
              <>
                It returns <code>false</code> when no grid shows the form, the cell is not in the
                data, or a controlled <code>columnFilters</code> keeps the row hidden. Filters it
                clears are not put back.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
