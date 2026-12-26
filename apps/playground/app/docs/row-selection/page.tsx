import type { Metadata } from "next";
import Link from "next/link";
import { OrdersDemo } from "@/components/demos/orders-demo";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Row selection and totals",
  description:
    "Checkboxes to select rows, a bar for bulk actions, and a row with totals at the bottom of the grid.",
};

const selectionCode = `<Grid
  {...form.gridProps}
  renderSelectionActions={({ rowIds, clear }) => (
    <button
      onClick={() => {
        form.deleteRows(rowIds);
        clear();
      }}
    >
      Delete
    </button>
  )}
/>`;

const stateCode = `const [selected, setSelected] = useState<GridRowSelectionState>([]);

<Grid
  data={orders}
  columns={columns}
  getRowId={(row) => row.id}
  rowSelection={selected}
  onRowSelectionChange={setSelected}
/>`;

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

export default function RowSelectionDocsPage() {
  return (
    <DocsPage
      title="Row selection and totals"
      lead="Let users tick rows and act on them. Show a sum or a count under a column."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Tick a few rows and delete them, or change a price. The totals follow.
        </DemoCaption>
        <OrdersDemo />
      </DocsSection>

      <DocsSection title="Select rows">
        <p>
          <code>renderSelectionActions</code> adds the checkboxes and a bar for your buttons. The bar
          shows how many rows are selected.
        </p>
        <CodeBlock title="orders-grid.tsx" code={selectionCode} />
        <ul>
          <li>
            Click a box, or press <Keys>Shift + Space</Keys> on a cell. <Keys>Shift</Keys> and a
            click ticks every row in between.
          </li>
          <li>
            The box in the header ticks every row the filters leave. With{" "}
            <Link href="/docs/pagination">pages</Link>, it ticks the rows of the page.
          </li>
          <li>
            Rows stay selected when you sort or filter. <code>rowIds</code> also has selected rows
            that a filter hides.
          </li>
          <li>It works in a read-only grid too.</li>
        </ul>
        <p>To keep the selected rows in your own state:</p>
        <CodeBlock title="selected-rows.tsx" code={stateCode} />
        <p>
          Selected rows are not the selected cells. For those, see{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Totals">
        <p>
          Set <code>summary</code> on a column. The row with the totals stays at the bottom while the
          rows scroll.
        </p>
        <CodeBlock title="columns.tsx" code={totalsCode} />
        <DocsTable
          head={["summary", "Shows"]}
          rows={[
            [<code key="kind">&quot;sum&quot;</code>, "All numbers added up."],
            [<code key="kind">&quot;average&quot;</code>, "The average. Empty cells do not count."],
            [
              <code key="kind">&quot;min&quot;, &quot;max&quot;</code>,
              "The smallest or the largest number.",
            ],
            [<code key="kind">&quot;count&quot;</code>, "How many cells are filled, of any type."],
            [<code key="kind">a function</code>, "Anything you return."],
          ]}
        />
        <p>
          Totals cover the rows the filters leave, change with every edit, and use the{" "}
          <code>format</code> of the column. Text that is not a number is left out.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
