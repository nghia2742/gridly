import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { pasteExcelCode } from "@/components/demos/demo-code";
import { PasteExcelDemo } from "@/components/demos/paste-excel-demo";

export const metadata: Metadata = {
  title: "Paste from Excel",
  description:
    "Paste messy cells from Excel into a React table: merged cells, header rows, local numbers and dates.",
};

export default function PasteFromExcelDocsPage() {
  return (
    <DocsPage
      title="Paste from Excel"
      lead="Messy cells from a spreadsheet go in as clean, typed values. What cannot be read stays, with its reason."
    >
      <DocsSection title="Try it">
        <p>Press the button: a messy range from a sheet goes into the grid.</p>
        <PasteExcelDemo />
      </DocsSection>

      <DocsSection title="What gets cleaned">
        <DocsTable
          head={["In the sheet", "In the grid"]}
          rows={[
            ["A merged cell", <>Every row gets the value. <code>pasteMerged=&quot;first&quot;</code> keeps one.</>],
            ["A header row", "Left out, when it names the columns."],
            [<code key="n">1.234,56</code>, <>Read with <code>format</code> and <code>locale</code>.</>],
            [<code key="n">0901234567</code>, <>A number column drops the 0. Use the <Link href="/docs/cell-types">phone</Link> type for phone numbers.</>],
            ["Spaces around a text", <>Dropped. <code>trim: false</code> keeps them.</>],
          ]}
        />
      </DocsSection>

      <DocsSection title="When something is wrong">
        <p>
          A paste that left errors, or lost rows, columns or read-only cells, shows a bar above the
          rows. It says how many cells went in, and offers <strong>Next error</strong> and{" "}
          <strong>Undo paste</strong>. A clean paste shows nothing.
        </p>
      </DocsSection>

      <DocsSection title="The code">
        <CodeBlock title="orders.tsx" code={pasteExcelCode} />
      </DocsSection>
    </DocsPage>
  );
}
