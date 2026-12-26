import type { Metadata } from "next";
import Link from "next/link";
import { AnnotatedSample, type SampleNote } from "@/components/docs/annotated-sample";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { FirstEdits } from "@/components/docs/first-edits";
import { GuideMap } from "@/components/docs/guide-map";
import { InstallCommand } from "@/components/docs/install-command";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { firstEditsCode } from "@/components/demos/demo-code";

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

const notes: SampleNote[] = [
  {
    title: "Mark the client file",
    body: "Next.js needs it, because some props are functions.",
    at: '"use client"',
  },
  {
    title: "Import the styles once",
    body: "Without them the grid works, almost unstyled.",
    at: "styles.css",
  },
  {
    title: "Describe the columns",
    body: (
      <>
        <code>id</code> names the field; <code>accessorKey</code> overrides it.{" "}
        <code>editable</code> also allows paste, cut and fill.
      </>
    ),
    at: ["const columns", "];"],
  },
  {
    title: "Give each row a stable ID",
    body: "Selection, undo and changes stay on the right rows.",
    at: "getRowId",
  },
  {
    title: "Save once",
    body: "Edits stay a draft until the user saves. Your rows are never changed.",
    at: ["onSubmit", "}}"],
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
        <span className="text-sm">React 18 or 19, ESM only. Add zod if you use Zod schemas.</span>
      </p>
    </header>
  );
}

export default function DocsGettingStartedPage() {
  return (
    <DocsPage header={<Hero />}>
      <DocsSection title="Try it">
        <DemoTabs
          label="Your first edits"
          title="scores.tsx"
          code={firstEditsCode}
        >
          <FirstEdits />
        </DemoTabs>
      </DocsSection>

      <DocsSection title="Render your first grid">
        <AnnotatedSample title={quickStartTitle} code={quickStartCode} notes={notes} />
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
              "Search and filters",
              <>
                They look at the rows you pass in <code>data</code>, or your server does it with{" "}
                <Link href="/docs/server-data">server data</Link>. There is no filter over all
                columns at once; use <Link href="/docs/sorting-filtering#find-and-replace">find</Link>.
              </>,
            ],
            [
              "Copy and cut",
              "Need HTTPS or localhost; elsewhere they fall back to an older browser command that can fail. Paste works on any page.",
            ],
            ["Not included", "Row grouping, formulas and moving rows by dragging."],
            ["Touch and input methods", "Tested by emulation, not on real devices."],
            [
              "Version 0.x",
              <>
                Until 1.0, a minor version can change the API. The{" "}
                <Link href="/changelog">changelog</Link> lists what changed.
              </>,
            ],
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
