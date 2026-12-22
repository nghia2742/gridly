import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { CsvDemo } from "@/components/demos/csv-demo";

export const metadata: Metadata = {
  title: "CSV import and export",
  description: "Export rows to CSV and import CSV previews with Gridly helpers.",
};

const exportCode = `import { exportCsv } from "@niano/gridly";

const csv = exportCsv(members, columns, {
  includeHeader: true, // the default; false leaves the header row out
});`;

const importCode = `import { importCsv } from "@niano/gridly";

const result = importCsv(csv, columns, { hasHeaderRow: true });

if (!result.ok) {
  console.error(result.errors); // rejected: nothing to load
} else if (result.errors.length > 0) {
  console.warn(result.errors); // some cells kept their raw text
} else {
  console.log(result.rows); // clean import
}`;

const typedCode = `import {
  csvParsers,
  importCsv,
  type GridColumnDef,
} from "@niano/gridly";

type Member = {
  id: string;
  name: string;
  score: number;
  active: boolean;
  joined: Date;
};

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name" },
  { id: "score", header: "Score", editor: "number" }, // converts itself
  { id: "active", header: "Active" },
  { id: "joined", header: "Joined" },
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

if (result.ok && result.rows !== null) {
  const data = result.rows.map((row, index) => ({
    id: \`m\${index + 1}\`,
    ...row,
  })) as Member[];
  // As initialData of useGridForm, bad cells show up as cell errors.
}`;

export default function CsvDocsPage() {
  return (
    <DocsPage
      title="CSV import and export"
      lead="Export rows to a CSV file, or check CSV text before you load it. Both helpers come from @niano/gridly."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Export the sample rows, or import a CSV file with the header row Name, Role, Score and
          Active.
        </DemoCaption>
        <CsvDemo />
      </DocsSection>

      <DocsSection title="Export and import helpers">
        <h3 className="mt-2 text-lg font-semibold">Export</h3>
        <p>
          <code>exportCsv(rows, columns, options?)</code> writes exactly the rows you pass, in
          order: your <code>data</code>, or a snapshot of the rows shown.
        </p>
        <p>
          Pass <code>columnVisibility</code> to leave{" "}
          <Link href="/docs/columns#hiding">hidden columns</Link> out.
        </p>
        <CodeBlock title="export.ts" code={exportCode} />

        <h3 className="mt-4 text-lg font-semibold">Import</h3>
        <p>
          <code>importCsv(text, columns, options?)</code> does not throw. It returns a preview, and
          your app decides what to load.
        </p>
        <DocsTable
          head={["Result field", "What it holds"]}
          rows={[
            [
              <code key="ok">ok</code>,
              <>
                <code>false</code> when the file is rejected.
              </>,
            ],
            [
              <code key="errors">errors</code>,
              <>
                A list of <code>{"{ row, column?, message }"}</code>. <code>row</code> counts from
                1, header included; it is <code>null</code> for the whole file.
              </>,
            ],
            [
              <code key="rows">rows</code>,
              <>
                Objects keyed by column field, or <code>null</code> if rejected.
              </>,
            ],
            [
              <code key="header">header</code>,
              <>
                The header cells with <code>hasHeaderRow</code>, else <code>null</code>.
              </>,
            ],
          ]}
        />
        <p>
          The file is rejected when a row has the wrong field count, the header row included. The
          header is not imported: fields match columns by position.
        </p>
        <CodeBlock title="import.ts" code={importCode} />
        <p>
          This is basic CSV without formulas, and Gridly never runs cell text. For copying cells,
          see <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Typed import">
        <p>
          Columns with the <code>number</code>, <code>select</code> or <code>checkbox</code> editor
          convert text as pasting does. Other cells stay strings unless you pass a parser.
        </p>
        <p>
          <code>parsers</code> are keyed by column ID. Use <code>csvParsers.number</code>,{" "}
          <code>boolean</code> or <code>isoDate</code>, or your own function that throws an{" "}
          <code>Error</code>.
        </p>
        <p>
          A cell that fails to convert keeps its raw text in <code>rows</code> and is listed in{" "}
          <code>errors</code>. <code>ok</code> stays true, so check <code>errors.length</code>.
        </p>
        <p>
          Exported dates (ISO 8601) and booleans read back with <code>isoDate</code> and{" "}
          <code>boolean</code>.
        </p>
        <CodeBlock title="typed-import.ts" code={typedCode} />
      </DocsSection>
    </DocsPage>
  );
}
