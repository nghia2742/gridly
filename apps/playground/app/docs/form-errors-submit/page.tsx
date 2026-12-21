import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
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
// Clears the column filters first when they hide its row, and shows a hidden column.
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

<button disabled={form.isSubmitting} onClick={() => form.submit()}>
  Save
</button>`;

const outcomeCode = `const outcome = await form.submit();

if (outcome.status === "blocked") {
  form.goToCell(outcome.errors[0]);
}`;

export default function FormErrorsSubmitDocsPage() {
  return (
    <DocsPage
      title="Errors and submit"
      lead="Show every error in one list, take users to the cell, and send all changes at once when nothing is left to fix."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Type <code>abc</code> into a Stock cell, then click its entry under the grid. Fix it and
          press Save. A price over $100 is refused by the pretend server.
        </DemoCaption>
        <FormDemo errorList submit />
      </DocsSection>

      <DocsSection title="The error list">
        <p>
          <code>GridErrorList</code> shows how many errors the form has and one button per error,
          such as &quot;Row 4, Stock: Stock must be a whole number from 0&quot;, in data order. The
          count includes rows a filter hides. Past <code>limit</code> (100 by default) the rest are
          counted, not listed.
        </p>
        <CodeBlock title="error-list.tsx" code={errorListCode} />
        <p>
          The summary is a <code>status</code> region, so screen readers hear the count change. Every
          entry is a button, so the list works with the keyboard alone. Style it with the{" "}
          <code>gridly-error-list</code> classes in the <Link href="/docs/api#styling">API reference</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Go to a cell">
        <CodeBlock title="goToCell" code={goToCode} />
        <p>
          It returns <code>false</code> when no grid shows the form, the cell is not in the data,
          or a controlled owner of <code>columnFilters</code> keeps the filters. Cleared filters are
          not put back afterwards.
        </p>
      </DocsSection>

      <DocsSection title="Submit all changes">
        <p>
          Pass <code>onSubmit</code> and call <code>form.submit()</code>. It runs only when no cell
          has an error, including cells in rows a filter hides, so <code>onSubmit</code> never
          receives an invalid value. It receives the whole draft, the changed cells and the rows with
          at least one change.
        </p>
        <CodeBlock title="save.tsx" code={submitCode} />
        <ul>
          <li>
            <code>onSubmit</code> is called once per submit. A second <code>submit</code> while it
            runs does nothing, and <code>isSubmitting</code> is true meanwhile.
          </li>
          <li>
            On success the submitted rows become the original rows, so <code>isDirty</code> turns
            false. Cells edited while saving stay changes.
          </li>
          <li>Gridly sends no requests and stores nothing itself.</li>
        </ul>
      </DocsSection>

      <DocsSection title="Submit outcomes">
        <p>
          <code>submit()</code> never throws. It resolves to how it ended:
        </p>
        <DocsTable
          head={["Status", "Meaning"]}
          rows={[
            [<code key="s">submitted</code>, "Saved: the submitted rows are now the original rows."],
            [<code key="u">unchanged</code>, <>No changes, or no <code>onSubmit</code>; nothing was sent.</>],
            [<code key="b">busy</code>, "Another submit is still running."],
            [<code key="k">blocked</code>, <>Cells have errors; they are in <code>errors</code>.</>],
            [<code key="r">rejected</code>, <><code>onSubmit</code> returned cell errors; the draft is kept.</>],
            [<code key="f">failed</code>, <><code>onSubmit</code> threw; the error is in <code>error</code> and the draft is kept.</>],
          ]}
        />
        <CodeBlock title="outcome" code={outcomeCode} />
      </DocsSection>

      <DocsSection title="Server errors">
        <p>
          Return or resolve <code>{"{ errors: [{ rowId, columnId, message }] }"}</code> to reject
          cells. They join <code>form.errors</code> with <code>source: &quot;server&quot;</code>,
          show in the grid and the error list like other errors, and go away once the cell&apos;s
          value changes. Any server error leaves the whole draft unsaved; there is no partial
          success. To check values before submit, see{" "}
          <Link href="/docs/async-validation">Async validation</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
