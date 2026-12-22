import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { CsvDemo } from "@/components/demos/csv-demo";

export const metadata: Metadata = {
  title: "CSV import and export",
  description: "Export rows to CSV and import CSV previews with Gridly helpers.",
};

const csvCode = `import { exportCsv, importCsv, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; role: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "role", accessorKey: "role", header: "Role" },
  { id: "score", accessorKey: "score", header: "Score" },
];

const csv = exportCsv(members, columns, { includeHeader: true });

const result = importCsv(csv, columns, { hasHeaderRow: true });
if (result.ok) {
  console.log(result.rows); // Array<Record<string, unknown>> | null
} else {
  console.error(result.errors); // { row: number | null; message: string; column?: string }[]
}`;

const typedCode = `import { csvParsers, importCsv, type GridColumnDef } from "@niano/gridly";

type Member = { id: string; name: string; score: number; active: boolean; joined: Date };

const columns: GridColumnDef<Member>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "score", accessorKey: "score", header: "Score", editor: "number" }, // numbers by default
  { id: "active", accessorKey: "active", header: "Active" },
  { id: "joined", accessorKey: "joined", header: "Joined" },
];

const result = importCsv(text, columns, {
  hasHeaderRow: true,
  parsers: {
    active: csvParsers.boolean,
    joined: csvParsers.isoDate,
    // any (text) => unknown works; throw an Error to reject the cell
    name: (text) => text.trim(),
  },
});

if (!result.ok || result.rows === null) {
  // malformed file (wrong field count): nothing to load
  console.error(result.errors);
} else {
  // Cells that could not be converted keep their raw text and are listed
  // in result.errors as { row, column, message }.
  const data = result.rows.map((row, index) => ({ id: \`m\${index + 1}\`, ...row })) as Member[];
  // Feed \`data\` to useGridForm as initialData: the invalid cells show up as cell errors.
}`;

export default function CsvDocsPage() {
  return (
    <DocsPage
      title="CSV import and export"
      lead="Serialize rows to a spreadsheet-friendly CSV file or validate CSV input into a preview. The helpers are framework-independent in core and re-exported from @niano/gridly."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Export the sample rows to see the generated CSV, or choose a CSV file with a header row
          matching Name, Role, Score and Active to preview typed import.
        </DemoCaption>
        <CsvDemo />
      </DocsSection>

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
          excluded from data rows. Imported cells are keyed by the column field. Text stays a string
          unless the column has the <code>number</code>, <code>select</code> or{" "}
          <code>checkbox</code> editor (converted like pasted text) or you pass a parser.
        </p>
        <CodeBlock title="csv.ts" code={csvCode} />
        <p>
          This is a basic CSV dialect: no formulas and no workbook semantics.
          Cells are never interpreted or executed by Gridly; quoted commas, newlines and doubled
          quotes round-trip for supported values. For copying cells between a grid and a
          spreadsheet, see <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Typed import">
        <p>
          Pass <code>parsers</code>, keyed by column ID, to convert cell text.{" "}
          <code>csvParsers.number</code>, <code>csvParsers.boolean</code> and{" "}
          <code>csvParsers.isoDate</code> cover the common cases; a parser is any{" "}
          <code>(text: string) =&gt; unknown</code> that throws an <code>Error</code> for invalid
          text. Columns with the <code>number</code>, <code>select</code> or{" "}
          <code>checkbox</code> editor convert without a parser, the same way pasting does.
        </p>
        <p>
          A cell that cannot be converted does not reject the file. It keeps its raw text in{" "}
          <code>rows</code> and appears in <code>errors</code> with its <code>row</code> and{" "}
          <code>column</code>, so a form can show it as a cell error. <code>ok</code> is false only
          for a malformed file, so check <code>errors.length</code> to require a clean import.{" "}
          <code>exportCsv</code> writes dates as ISO 8601 and booleans as <code>true</code> or{" "}
          <code>false</code>, which these parsers read back.
        </p>
        <CodeBlock title="typed-import.ts" code={typedCode} />
      </DocsSection>
    </DocsPage>
  );
}
