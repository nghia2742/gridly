import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GridSketch, type GridSketchProps, type SketchMark } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { ErrorLines, ServerBox, Stack } from "@/components/docs/sketch-parts";
import { FormDemo } from "@/components/demos/form-demo";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { errorFormCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Errors and submit",
  description:
    "List every error of a Gridly form, go to its cell, and submit all changes once with server errors.",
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

const goToPicture = [
  {
    title: "Click to jump",
    caption: "A hidden column is shown again, and filters that hide the row are cleared.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <Stack>
            <GridSketch
              columns={[skuStock[0]!, { label: "Stock", hidden: true }, skuPrice[1]!]}
              rows={[
                ["TEA-001", "", "5"],
                ["TEA-002", "", "4"],
              ]}
            />
            <ErrorLines
              count="1 error"
              items={["Row 4, Stock: Invalid number"]}
              current={0}
              width={220}
            />
          </Stack>
        }
        after={
          <GridSketch
            columns={[skuStock[0]!, skuStock[1]!, skuPrice[1]!]}
            rows={[
              ["TEA-001", "120", "5"],
              ["TEA-002", "80", "4"],
              ["CUP-010", "35", "12"],
              ["CUP-011", { text: "abc", mark: ["active", "invalid", "changed"] }, "9"],
            ]}
          />
        }
      />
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

const serverPicture = [
  {
    title: "All or nothing, unless you say so",
    caption: "By default one refused cell leaves the whole draft unsaved.",
    wide: true,
    art: (
      <BeforeAfter
        before={<ServerBox lines={["your server", "row 2: too high"]} tone="error" />}
        after={
          <GridSketch
            columns={skuPrice}
            rows={[
              ["TEA-001", { text: "5", mark: "changed" }],
              ["TEA-002", { text: "150", mark: ["invalid", "changed"] }],
            ]}
          />
        }
      />
    ),
  },
];

export default function FormErrorsSubmitDocsPage() {
  return (
    <DocsPage
      title="Errors and submit"
      lead="List errors, jump to their cells, then send all changes at once."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Type <code>abc</code> into Stock, click its entry below, fix and Save. The pretend server
          refuses prices over $100.
        </DemoCaption>
        <DemoTabs
          label="Errors and submit"
          title="product-form.tsx"
          code={errorFormCode}
        >
          <FormDemo errorList submit />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="The error list">
        <PictureList items={listPicture} />
        <CodeBlock title="error-list.tsx" code={errorListCode} />
        <p>
          Past <code>limit</code>, 100 by default, errors are only counted.
        </p>
        <Details summary="Accessibility and styling">
          Screen readers hear the count change, and the buttons work by keyboard. Style it with the{" "}
          <code>gridly-error-list</code> classes (
          <Link href="/docs/api#styling">API reference</Link>
          ).
        </Details>
      </DocsSection>

      <DocsSection title="Go to a cell">
        <PictureList items={goToPicture} />
        <CodeBlock title="goToCell" code={goToCode} />
        <p>Cleared filters are not put back afterwards.</p>
        <Details summary="When goToCell returns false">
          No grid shows the form, the cell is not in the data, or a controlled owner of{" "}
          <code>columnFilters</code> keeps the filters.
        </Details>
      </DocsSection>

      <DocsSection title="Submit all changes">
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
              title: "Your request",
              body: "Gridly sends no requests and stores nothing itself.",
              at: ['fetch("/api/products"', "});"],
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
        <p>
          Cells edited while saving stay changes. If users can add or delete rows, those come as{" "}
          <code>addedRows</code> and <code>deletedRows</code>; see{" "}
          <Link href="/docs/rows#save-the-rows">Save the rows</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Submit outcomes">
        <p>
          <code>submit()</code> never throws. Its <code>status</code> says how it ended:
        </p>
        <PictureList columns={2} items={outcomePictures} />
        <p>
          Also <code>partial</code> (some rows are saved, see{" "}
          <Link href="/docs/saving">Saving</Link>), <code>unchanged</code> (no changes, or no{" "}
          <code>onSubmit</code>: nothing sent) and <code>busy</code> (another submit is running).
        </p>
        <CodeBlock title="outcome" code={outcomeCode} />
      </DocsSection>

      <DocsSection title="Server errors">
        <PictureList items={serverPicture} />
        <p>
          To refuse cells, return <code>{"{ errors: [{ rowId, columnId, message }] }"}</code>. Each
          error has <code>source: &quot;server&quot;</code> and stays until its value changes. To
          check earlier, use <Link href="/docs/async-validation">Async validation</Link>.
        </p>
        <p>
          To save the other rows anyway, or to refuse a whole row, see{" "}
          <Link href="/docs/saving#save-only-some-rows">Save only some rows</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
