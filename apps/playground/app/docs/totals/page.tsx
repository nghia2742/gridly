import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { TotalsDemo } from "@/components/demos/totals-demo";
import { totalsDemoCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Totals",
  description:
    "Show a sum, a count or your own total under a column.",
};

const totalsCode = `const columns: GridColumnDef<Order>[] = [
  { id: "customer", header: "Customer", summary: "count" },
  {
    id: "price",
    header: "Price",
    editor: "number",
    format: { style: "currency", currency: "USD" },
    summary: "sum",
  },
  {
    id: "status",
    header: "Status",
    // Your own total. It gets the rows the filters leave.
    summary: (rows) => \`\${rows.filter((row) => row.status === "late").length} late\`,
  },
];`;

export default function TotalsDocsPage() {
  return (
    <DocsPage title="Totals" lead="Show a sum, a count or your own total under a column.">
      <TopDemo hint="Change a price and watch the sum.">
        <DemoTabs label="Totals" title="orders.tsx" code={totalsDemoCode}>
          <TotalsDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Set <code>summary</code> on a column. A row with the totals stays at the bottom while
                the rows scroll.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Kinds of total">
        <DocsTable
          head={["summary", "Shows"]}
          rows={[
            [<code key="kind">&quot;sum&quot;</code>, "All numbers added up."],
            [<code key="kind">&quot;average&quot;</code>, "The average. Empty cells do not count."],
            [<code key="kind">&quot;min&quot;, &quot;max&quot;</code>, "The smallest or the largest number."],
            [<code key="kind">&quot;count&quot;</code>, "How many cells are filled, of any type."],
            [<code key="kind">a function</code>, "Anything you return."],
          ]}
        />
      </DocsSection>

      <DocsSection title="Your own total">
        <p>
          A function gets the rows the filters leave. Give a stable one: it runs again when the rows
          or columns change.
        </p>
        <CodeBlock title="columns.tsx" code={totalsCode} />
      </DocsSection>

      <Options
        head="Column field"
        rows={[
          ["summary", '"sum", "average", "min", "max", "count" or (rows) => content.', "No total"],
          ["format", "Totals use it too.", "Plain number"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Which rows are counted?",
            answer:
              "The rows the filters leave, on every page. A total changes with every edit. Text that is not a number is left out.",
          },
          {
            question: "Why is 0.1 + 0.2 shown as 0.3?",
            answer: "A sum is rounded to the precision of the values.",
          },
          {
            question: "What about rows from a server?",
            answer: (
              <>
                The server can send totals for all rows. Without them a total covers the loaded rows
                and says so. <Link href="/docs/server-data">Server data</Link>
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
