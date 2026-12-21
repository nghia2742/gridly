import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { FormDemo } from "@/components/demos/form-demo";

export const metadata: Metadata = {
  title: "Async validation",
  description:
    "Check form values on a server with validateAsync: one call per column, aborted when values change, awaited by submit.",
};

const validateCode = `const columns: GridColumnDef<Product>[] = [
  {
    id: "sku",
    header: "SKU",
    editable: true,
    // Runs first; only values that pass it are checked on the server.
    validate: (value) => (/^[A-Z]{3}-\\d{3}$/.test(String(value)) ? null : "Use the form ABC-123"),
    validateAsync: async (cells, { signal }) => {
      const response = await fetch("/api/skus/check", {
        method: "POST",
        body: JSON.stringify(cells.map((cell) => cell.value)),
        signal,
      });
      const taken: boolean[] = await response.json();
      // One message, or null for a valid value, per cell, in the same order.
      return cells.map((cell, index) => (taken[index] ? "This SKU is already in use" : null));
    },
  },
];`;

const pendingCode = `form.isValidating; // true while any check runs
form.pendingCells; // [{ rowId: "r2", columnId: "sku" }]`;

export default function AsyncValidationDocsPage() {
  return (
    <DocsPage
      title="Async validation"
      lead="Check values that only a server can judge, such as a SKU that must be unique, without one request per cell."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Change a SKU to <code>TEA-900</code>. The cell turns italic while it is checked, then shows
          the error. Paste several SKUs at once: they are checked in one call.
        </DemoCaption>
        <FormDemo asyncSku errorList submit />
      </DocsSection>

      <DocsSection title="Check a column">
        <p>
          Add <code>validateAsync</code> to a column. It runs in a{" "}
          <Link href="/docs/forms">form</Link> only, on changed cells that pass the column&apos;s
          other validation. It receives them all at once as <code>{"{ rowId, row, value }"}</code>,
          so pasting 5,000 cells makes one request per column.
        </p>
        <CodeBlock title="columns.tsx" code={validateCode} />
      </DocsSection>

      <DocsSection title="Stale results">
        <p>
          A result belongs to the value it was checked for. When a cell changes again, the running
          call is aborted through <code>signal</code> and a new one starts, and a late result for
          the old value is never used. Pass <code>signal</code> to <code>fetch</code> so aborted
          requests stop. Unmounting the form aborts every check.
        </p>
      </DocsSection>

      <DocsSection title="Pending cells">
        <CodeBlock title="pending" code={pendingCode} />
        <p>
          Cells being checked get <code>gridly-cell-pending</code> and{" "}
          <code>aria-busy=&quot;true&quot;</code>. Their errors join <code>form.errors</code> with{" "}
          <code>source: &quot;async&quot;</code>.
        </p>
      </DocsSection>

      <DocsSection title="Failures and submit">
        <ul>
          <li>
            A call that throws or rejects, or that returns something other than one string or{" "}
            <code>null</code> per cell, gives each of its cells the error &quot;Couldn&apos;t check
            this value&quot;. The value is never treated as valid.
          </li>
          <li>
            <code>submit</code> checks those cells again, waits for every running check, and is
            blocked by their errors. <code>isSubmitting</code> is true while it waits.
          </li>
          <li>Results are not shared between cells that hold the same value.</li>
        </ul>
        <p>
          See <Link href="/docs/form-errors-submit">Errors &amp; submit</Link> for what submit
          returns.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
