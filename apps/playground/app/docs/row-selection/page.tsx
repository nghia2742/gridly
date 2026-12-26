import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { OrdersDemo } from "@/components/demos/orders-demo";
import { rowSelectionCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Select rows",
  description: "Checkboxes to select rows, and a bar for bulk actions.",
};

const stateCode = `const [selected, setSelected] = useState<GridRowSelectionState>([]);

<Grid
  data={orders}
  columns={columns}
  getRowId={(row) => row.id}
  rowSelection={selected}
  onRowSelectionChange={setSelected}
/>`;

export default function RowSelectionDocsPage() {
  return (
    <DocsPage title="Select rows" lead="Let users tick rows and act on them.">
      <TopDemo hint="Tick a few rows: the bar offers Copy and Delete. The totals follow.">
        <DemoTabs label="Select rows" title="orders.tsx" code={rowSelectionCode}>
          <OrdersDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Pass <code>selectableRows</code>. While rows are ticked, the{" "}
                <Link href="/docs/toolbar#ticked-rows">bar</Link> offers Delete.
              </>
            ),
          },
          {
            text: (
              <>
                For your own buttons, pass <code>renderSelectionActions</code>. Act on{" "}
                <code>rowIds</code>, then call <code>clear()</code>.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Select rows">
        <ul>
          <li>
            Click a box, or press <Keys>Shift + Space</Keys> on a cell. <Keys>Shift</Keys> and a
            click ticks every row in between.
          </li>
          <li>The box in the header ticks every row the filters leave.</li>
          <li>
            Rows stay selected when you sort or filter. <code>rowIds</code> has hidden ones too.
          </li>
        </ul>
      </DocsSection>

      <Options
        rows={[
          ["renderSelectionActions", "({ rowIds, clear }) => your buttons.", "Duplicate, Delete"],
          [
            "selectableRows",
            "The checkbox column, on or off by itself.",
            "Off, on with a prop here",
          ],
          [<code key="n">rowSelection, defaultRowSelection</code>, "The selected row IDs.", "[]"],
          ["onRowSelectionChange", "Gets the next IDs.", "None"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Can I keep the selection in my app?",
            id: "keep-the-selection-in-your-app",
            answer: (
              <>
                <p>Yes, as an array of row IDs.</p>
                <CodeBlock title="selected-rows.tsx" code={stateCode} />
              </>
            ),
          },
          {
            question: "Are selected rows the same as selected cells?",
            answer: (
              <>
                No. For cells see{" "}
                <Link href="/docs/selection-clipboard">Copy, paste and selection</Link>. Copy,
                paste, fill and CSV skip the checkbox column.
              </>
            ),
          },
          {
            question: "How does it work with pages?",
            answer: (
              <>
                The header box ticks the rows of the page, and the bar then offers the others.{" "}
                <Link href="/docs/pagination">Pages</Link>
              </>
            ),
          },
          { question: "Does it work in a read-only grid?", answer: "Yes." },
          {
            question: "Where are the totals?",
            id: "totals",
            answer: (
              <>
                On their own page: <Link href="/docs/totals">Totals</Link>.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
