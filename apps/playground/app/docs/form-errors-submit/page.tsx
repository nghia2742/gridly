import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { FormDemo } from "@/components/demos/form-demo";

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

export default function FormErrorsSubmitDocsPage() {
  return (
    <DocsPage
      title="Errors and submit"
      lead="List every error, take users to the cell, and send all changes at once when nothing is left to fix."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Type <code>abc</code> into Stock, choose its entry under the grid, fix it and Save. The
          pretend server refuses prices over $100.
        </DemoCaption>
        <FormDemo errorList submit />
      </DocsSection>

      <DocsSection title="The error list">
        <p>
          <code>GridErrorList</code> counts the errors and adds a button for each, in data order,
          including rows a filter hides. Past <code>limit</code> (100 by default) the rest are only
          counted.
        </p>
        <CodeBlock title="error-list.tsx" code={errorListCode} />
        <p>
          Screen readers hear the count change, and the buttons work by keyboard. Style it with the{" "}
          <code>gridly-error-list</code> classes (<Link href="/docs/api#styling">API reference</Link>).
        </p>
      </DocsSection>

      <DocsSection title="Go to a cell">
        <CodeBlock title="goToCell" code={goToCode} />
        <p>
          A hidden column is shown again. Column filters that hide the row are cleared, and are not
          put back afterwards.
        </p>
        <Details summary="When goToCell returns false">
          No grid shows the form, the cell is not in the data, or a controlled owner of{" "}
          <code>columnFilters</code> keeps the filters.
        </Details>
      </DocsSection>

      <DocsSection title="Submit all changes">
        <p>
          <code>form.submit()</code> calls <code>onSubmit</code> only when no cell has an error,
          hidden rows included, so it never gets an invalid value.
        </p>
        <AnnotatedSample
          title="save.tsx"
          code={submitCode}
          notes={[
            {
              title: "One call",
              body: "You get the whole draft, the changed cells and the changed rows.",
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
        <p>Cells edited while saving stay changes.</p>
      </DocsSection>

      <DocsSection title="Submit outcomes">
        <p>
          <code>submit()</code> never throws. Its <code>status</code> says how it ended:
        </p>
        <DocsTable
          head={["Status", "What happened"]}
          rows={[
            [
              <code key="s">submitted</code>,
              <>
                Saved. The submitted rows are now the original rows, so <code>isDirty</code> is
                false.
              </>,
            ],
            [
              <code key="u">unchanged</code>,
              <>
                Nothing sent: no changes, or no <code>onSubmit</code>.
              </>,
            ],
            [<code key="b">busy</code>, "Another submit is still running."],
            [
              <code key="k">blocked</code>,
              <>
                Cells have errors, listed in <code>errors</code>. Nothing sent.
              </>,
            ],
            [
              <code key="r">rejected</code>,
              <>
                <code>onSubmit</code> returned cell errors. The draft is kept.
              </>,
            ],
            [
              <code key="f">failed</code>,
              <>
                <code>onSubmit</code> threw; see <code>error</code>. The draft is kept.
              </>,
            ],
          ]}
        />
        <CodeBlock title="outcome" code={outcomeCode} />
      </DocsSection>

      <DocsSection title="Server errors">
        <p>
          To refuse cells, return <code>{"{ errors: [{ rowId, columnId, message }] }"}</code>. Any
          server error leaves the whole draft unsaved; there is no partial success.
        </p>
        <p>
          They show like other errors, with <code>source: &quot;server&quot;</code>, until the
          value changes. To check before submit, use{" "}
          <Link href="/docs/async-validation">Async validation</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
