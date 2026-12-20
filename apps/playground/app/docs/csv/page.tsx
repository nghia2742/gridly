import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { CsvDemo } from "@/components/demos/csv-demo";

export const metadata: Metadata = {
  title: "CSV import and export",
  description: "Export rows to CSV and import CSV previews with Gridly helpers.",
};

const csvCode = `import { exportCsv, importCsv, type GridColumnDef } from "@gridly/react";

type Member = { id: string; name: string; role: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "role", accessorKey: "role", header: "Role" },
  { id: "score", accessorKey: "score", header: "Score" },
];

const csv = exportCsv(members, columns, { includeHeader: true });

const result = importCsv(csv, columns, { hasHeaderRow: true });
if (result.ok) {
  console.log(result.rows); // Array<Record<string, string>> | null
} else {
  console.error(result.errors); // { row: number | null; message: string }[]
}`;

export default function CsvDocsPage() {
  return (
    <DocsPage
      title="CSV import and export"
      lead="Serialize rows to a spreadsheet-friendly CSV file or validate CSV input into a preview. The helpers are framework-independent in core and re-exported from @gridly/react."
    >
      <DocsSection title="Export and import helpers">
        <p>
          <code>exportCsv(rows, columns, options?)</code> exports exactly the rows you pass, in
          order. Pass the source <code>data</code> prop to export source data, or a displayed
          snapshot to export the rows currently shown. The header row uses column header text and
          falls back to the column ID; set <code>includeHeader: false</code> to omit it. Cells
          resolve through <code>accessorKey</code> with column ID fallback.
        </p>
        <p>
          <code>importCsv(text, columns, options?)</code> returns a preview instead of throwing:{" "}
          <code>{"{ ok, errors, rows, header }"}</code>. Every data row must have exactly{" "}
          <code>columns.length</code> fields, validated all-or-nothing. With{" "}
          <code>hasHeaderRow: true</code>, the first row is validated against the column count and
          excluded from data rows. Imported cells stay strings keyed by the column field; type
          conversion is the consumer&apos;s responsibility.
        </p>
        <CodeBlock title="CSV round-trip" code={csvCode} />
        <p>
          This is a basic CSV dialect: no formulas, no type inference and no workbook semantics.
          Cells are never interpreted or executed by Gridly; quoted commas, newlines and doubled
          quotes round-trip for supported values.
        </p>
      </DocsSection>

      <DocsSection title="Working example">
        <DemoCaption>
          Export the sample rows to see the generated CSV, or choose a CSV file with a header row
          matching Name, Role and Score to preview validation.
        </DemoCaption>
        <CsvDemo />
      </DocsSection>

      <DocsSection title="Related guides">
        <p>
          For cell-to-cell TSV copy and paste see{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
