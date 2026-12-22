import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CheckFlow } from "@/components/docs/check-flow";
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
    validate: (value) =>
      /^[A-Z]{3}-\\d{3}$/.test(String(value))
        ? null
        : "Use the form ABC-123",
    validateAsync: async (cells, { signal }) => {
      const response = await fetch("/api/skus/check", {
        method: "POST",
        body: JSON.stringify(cells.map((cell) => cell.value)),
        signal,
      });
      const taken: boolean[] = await response.json();
      return cells.map((_, index) =>
        taken[index] ? "This SKU is already in use" : null,
      );
    },
  },
];`;

const pendingCode = `form.isValidating; // true while any check runs
form.pendingCells; // [{ rowId: "r2", columnId: "sku" }]`;

export default function AsyncValidationDocsPage() {
  return (
    <DocsPage
      title="Async validation"
      lead="Check what only a server knows, such as a unique SKU, without one request per cell."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Change a SKU to <code>TEA-900</code>: it turns italic, then shows an error.
        </DemoCaption>
        <FormDemo asyncSku errorList submit />
      </DocsSection>

      <DocsSection title="Check a column">
        <p>
          <code>validateAsync</code> checks changed cells, in a{" "}
          <Link href="/docs/forms">form</Link> only. Pasting 5,000 cells still makes one request per
          column.
        </p>
        <CheckFlow />
        <AnnotatedSample
          title="columns.tsx"
          code={validateCode}
          notes={[
            {
              title: "Local rules first",
              body: "Only values that pass them go to the server.",
              at: ["validate: (value)", '"Use the form'],
            },
            {
              title: "All cells at once",
              body: (
                <>
                  Each is <code>{"{ rowId, row, value }"}</code>.
                </>
              ),
              at: "validateAsync:",
            },
            {
              title: "One answer per cell",
              body: (
                <>
                  A message or <code>null</code>, in the same order.
                </>
              ),
              at: ["return cells.map", "      );"],
            },
          ]}
        />
      </DocsSection>

      <DocsSection title="Stale results">
        <p>
          Change a cell again and the running call is aborted through <code>signal</code>; a late
          result is never used. Pass it to <code>fetch</code> so stale requests stop. Unmounting the
          form aborts every check.
        </p>
      </DocsSection>

      <DocsSection title="Pending cells">
        <CodeBlock title="pending" code={pendingCode} />
        <p>
          Pending cells get <code>gridly-cell-pending</code> and{" "}
          <code>aria-busy=&quot;true&quot;</code>. Errors join <code>form.errors</code> with{" "}
          <code>source: &quot;async&quot;</code>.
        </p>
      </DocsSection>

      <DocsSection title="Failures and submit">
        <ul>
          <li>
            If a call throws, or returns anything but one string or <code>null</code> per cell, its
            cells get &quot;Couldn&apos;t check this value&quot;. They never count as valid.
          </li>
          <li>
            <code>submit</code> checks those cells again, waits for running checks and is blocked
            by their errors (<Link href="/docs/form-errors-submit">Errors &amp; submit</Link>).
          </li>
          <li>Cells with the same value do not share a result.</li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
