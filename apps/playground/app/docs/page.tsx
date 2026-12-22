import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedCode, type CodeNote } from "@/components/docs/annotated-code";
import { CodeTokens } from "@/components/docs/code-block";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { FirstEdits } from "@/components/docs/first-edits";
import { GuideMap } from "@/components/docs/guide-map";
import { highlightLines } from "@/components/docs/highlight";
import { InstallCommand } from "@/components/docs/install-command";

export const metadata: Metadata = {
  title: "Getting started",
  description: "Install Gridly, import the optional theme, and render a typed React data grid.",
};

const quickStartTitle = "members-grid.tsx";

const quickStartCode = `"use client";

import { Grid, type GridColumnDef } from "@niano/gridly";
import "@niano/gridly-themes/styles.css";

type Member = { id: string; name: string; score: number };

const columns: GridColumnDef<Member>[] = [
  { id: "name", header: "Name", editable: true },
  {
    id: "score",
    header: "Score",
    editable: true,
    editor: "number",
  },
];

type Props = { members: Member[] };

export function MembersGrid({ members }: Props) {
  return (
    <Grid
      data={members}
      columns={columns}
      getRowId={(row) => row.id}
      onSubmit={({ changedRows }) => {
        console.log(changedRows); // your API call
      }}
    />
  );
}`;

const quickStartLines = quickStartCode.split("\n");

/** Lines from the one with `first` to the next one with `last`, so the notes follow an edit of the code. */
function linesOf(first: string, last = first): number[] {
  const start = quickStartLines.findIndex((line) => line.includes(first));
  const end = quickStartLines.findIndex((line, index) => index >= start && line.includes(last));
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

const notes: CodeNote[] = [
  {
    title: "Mark the client file",
    body: "Next.js needs it, because some props are functions.",
    lines: linesOf('"use client"'),
  },
  {
    title: "Import the styles once",
    body: "Without them the grid works, almost unstyled.",
    lines: linesOf("styles.css"),
  },
  {
    title: "Describe the columns",
    body: (
      <>
        <code>id</code> names the field; <code>accessorKey</code> overrides it.{" "}
        <code>editable</code> also allows paste, cut and fill.
      </>
    ),
    lines: linesOf("const columns", "];"),
  },
  {
    title: "Give each row a stable ID",
    body: "Selection, undo and changes stay on the right rows.",
    lines: linesOf("getRowId"),
  },
  {
    title: "Save once",
    body: "Edits stay a draft until the user saves. Your rows are never changed.",
    lines: linesOf("onSubmit", "}}"),
  },
];

function Hero() {
  return (
    <header className="docs-hero cell-corner flex flex-col gap-6 rounded-xl bg-brand p-6 text-brand-foreground [--cell-opacity:0.14] sm:p-9">
      <div className="flex flex-col gap-4">
        <h1 className="text-[clamp(2.5rem,5.5vw,4rem)] leading-[0.98] font-bold tracking-[-0.045em]">
          Your first grid, <span className="block">in one file</span>
        </h1>
        <p className="max-w-[44ch] text-lg leading-normal text-pretty">
          Install it, paste one component, and edit rows like a spreadsheet.
        </p>
      </div>
      <InstallCommand />
      <p className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <a
          href="https://stackblitz.com/github/nghia2742/gridly/tree/main/examples/stackblitz?file=src/App.tsx"
          target="_blank"
          rel="noreferrer"
        >
          Open in StackBlitz
        </a>
        <span className="text-sm">React 19, ESM only. Add zod if you use Zod schemas.</span>
      </p>
    </header>
  );
}

export default function DocsGettingStartedPage() {
  return (
    <DocsPage header={<Hero />}>
      <DocsSection title="Try it">
        <FirstEdits />
      </DocsSection>

      <DocsSection title="Render your first grid">
        <AnnotatedCode
          title={quickStartTitle}
          code={quickStartCode}
          lines={highlightLines(quickStartCode, quickStartTitle).map((tokens, index) => (
            <CodeTokens key={index} tokens={tokens} />
          ))}
          notes={notes}
        />
        <p>
          No <code>editable</code> column? Then the grid is a read-only table.
        </p>
      </DocsSection>

      <DocsSection title="What do you need to do?" id="next-steps">
        <GuideMap />
      </DocsSection>

      <DocsSection title="Current limits">
        <DocsTable
          head={["Topic", "What to know"]}
          rows={[
            [
              "Height",
              <>
                400 px unless you pass <code>height</code>. The grid scrolls inside.
              </>,
            ],
            [
              "Large tables",
              <>
                Only visible rows are in the page. From 30 shown columns, only visible{" "}
                <Link href="/docs/columns#wide-grids">columns</Link> are too.
              </>,
            ],
            [
              "Rules across fields",
              <>
                A validation rule sees one value, not the row. Check those in <code>onSubmit</code>.
              </>,
            ],
            [
              "Copy and cut",
              "Need HTTPS or localhost; elsewhere they fall back to an older browser command that can fail. Paste works on any page.",
            ],
            ["Not included", "Row grouping, formulas and a built-in date editor."],
            ["Touch and input methods", "Tested by emulation, not on real devices."],
            [
              "Version 0.x",
              "Until 1.0, a minor version can change the API. The changelog is in the repository.",
            ],
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
