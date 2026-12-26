import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { Details } from "@/components/docs/details";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GridSketch } from "@/components/docs/grid-sketch";
import { BeforeAfter, PictureList } from "@/components/docs/picture-list";
import { CsvDemo } from "@/components/demos/csv-demo";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { csvDemoCode } from "@/components/demos/demo-code";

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

/** The lines of a CSV file, drawn as a sheet of paper. */
function FileSketch({
  lines,
  bad,
  result,
}: {
  lines: string[];
  /** The line that is wrong, from 0. */
  bad?: number;
  /** What the import says, under the file. */
  result?: string[];
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="min-w-36 rounded-sm border border-border bg-card py-1.5 font-mono text-[13px] leading-6">
        {lines.map((line, index) => (
          <div
            key={index}
            className={index === bad ? "bg-destructive/15 px-3 underline decoration-wavy" : "px-3"}
          >
            {line}
          </div>
        ))}
      </div>
      {result ? (
        <div className="rounded-sm border border-destructive bg-card px-2.5 py-1 text-[13px] leading-5 text-destructive">
          {result.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const nameScore = [
  { label: "Name", width: 64 },
  { label: "Score", width: 64 },
];

const exportPictures = [
  {
    title: "Rows to file",
    caption: "Exactly the rows you pass, in their order.",
    wide: true,
    art: (
      <BeforeAfter
        before={
          <GridSketch
            columns={nameScore}
            rows={[
              ["Ada", "92"],
              ["Bo", "78"],
            ]}
          />
        }
        after={<FileSketch lines={["Name,Score", "Ada,92", "Bo,78"]} />}
      />
    ),
  },
];

const importPictures = [
  {
    title: "Rejected file",
    caption: "One row with the wrong field count rejects everything.",
    art: (
      <FileSketch
        lines={["Name,Score", "Ada,92", "Bo"]}
        bad={2}
        result={["Row 3: expected 2", "fields, found 1"]}
      />
    ),
  },
  {
    title: "One bad cell",
    caption: "It keeps its raw text and is listed in errors. ok stays true.",
    art: (
      <div className="flex flex-col items-center gap-2">
        <GridSketch
          columns={nameScore}
          rows={[
            ["Ada", "92"],
            ["Bo", { text: "n/a", mark: "invalid" }],
          ]}
        />
        <div className="rounded-sm border border-destructive bg-card px-2.5 py-1 text-[13px] leading-5 text-destructive">
          <div>Row 3, column Score:</div>
          <div>Invalid number</div>
        </div>
      </div>
    ),
  },
];

const conversions = [
  ['"92"', 'editor: "number"', "92"],
  ['"true"', "csvParsers.boolean", "true"],
  ['"2026-03-01"', "csvParsers.isoDate", "a Date"],
  ['"Ada"', "no parser", '"Ada"'],
];

const conversionPicture = [
  {
    title: "Text to values",
    caption: "Number, select and checkbox columns convert text as pasting does.",
    wide: true,
    art: (
      <div className="grid grid-cols-[auto_auto_auto_auto] items-center justify-center gap-x-2 gap-y-1.5 text-[13px]">
        {conversions.map(([from, how, to]) => (
          <Fragment key={from}>
            <code className="rounded-sm border border-border bg-card px-2 py-0.5">{from}</code>
            <span className="text-center text-muted-foreground">{how}</span>
            <span className="text-primary">&rarr;</span>
            <code className="rounded-sm border border-border bg-card px-2 py-0.5">{to}</code>
          </Fragment>
        ))}
      </div>
    ),
  },
];

export default function CsvDocsPage() {
  return (
    <DocsPage
      title="CSV import and export"
      lead="Export rows to a CSV file, or check CSV text before you load it."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Export the sample rows, or import a file with the header row Name, Role, Score and Active.
        </DemoCaption>
        <DemoTabs
          label="CSV import and export"
          title="csv-tools.tsx"
          code={csvDemoCode}
        >
          <CsvDemo />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Export and import helpers">
        <h3 className="mt-2 text-lg font-semibold">Export</h3>
        <PictureList items={exportPictures} />
        <p>
          Pass your <code>data</code>, or a snapshot of the rows shown. Add{" "}
          <code>columnVisibility</code> to leave{" "}
          <Link href="/docs/columns#hiding">hidden columns</Link> out.
        </p>
        <CodeBlock title="export.ts" code={exportCode} />

        <h3 className="mt-4 text-lg font-semibold">Import</h3>
        <p>
          <code>importCsv</code> returns a preview instead of throwing. You decide what to load.
        </p>
        <PictureList columns={2} items={importPictures} />
        <p>
          Fields match columns <strong>by position</strong>. The header row is checked for its field
          count, not imported.
        </p>
        <CodeBlock title="import.ts" code={importCode} />
        <Details summary="Result fields">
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
        </Details>
        <p>
          This is basic CSV without formulas, and Gridly never runs cell text. To copy cells, see{" "}
          <Link href="/docs/selection-clipboard">Selection &amp; clipboard</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Typed import">
        <PictureList items={conversionPicture} />
        <p>
          <code>parsers</code> are keyed by column ID. Use <code>csvParsers.number</code>,{" "}
          <code>boolean</code>, <code>isoDate</code>, or a function that throws an{" "}
          <code>Error</code>. Other cells stay strings.
        </p>
        <p>
          Failed cells do not make <code>ok</code> false: check <code>errors.length</code>. Exported
          dates (ISO 8601) and booleans read back with <code>isoDate</code> and <code>boolean</code>
          .
        </p>
        <CodeBlock title="typed-import.ts" code={typedCode} />
      </DocsSection>
    </DocsPage>
  );
}
