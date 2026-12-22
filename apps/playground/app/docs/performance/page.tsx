import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DocsPage, DocsSection, StackLabel } from "@/components/docs/docs-page";
import { columnRun, rowRun } from "@/components/docs/performance-data";

export const metadata: Metadata = {
  title: "Performance",
  description: "Gridly measured with 10,000 rows in a real browser, and how to repeat it.",
};

const report = "https://github.com/nghia2742/gridly/blob/main/docs/performance.md";

const count = (value: number) => value.toLocaleString("en-US");

const widest = columnRun.grids.at(-1)!;

const rerun = `pnpm install
pnpm build
pnpm perf`;

/** A grid far longer and wider than the window: only the framed part is in the page. */
function WindowDrawing() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 104"
      className="h-auto w-full max-w-[260px]"
      fill="none"
    >
      <path
        d={[
          ...Array.from({ length: 13 }, (_, row) => `M0 ${row * 8 + 4}H240`),
          ...Array.from({ length: 9 }, (_, column) => `M${column * 30} 4V100`),
        ].join("")}
        stroke="var(--border)"
      />
      <rect
        x="30"
        y="28"
        width="90"
        height="40"
        rx="2"
        strokeWidth="2"
        stroke="var(--primary)"
        fill="color-mix(in oklab, var(--primary) 22%, transparent)"
      />
    </svg>
  );
}

/** Horizontal bars on one scale. Every value is written out; the bar only compares. */
function Bars({
  items,
  unit,
}: {
  items: Array<{ label: string; value: number; muted?: boolean }>;
  unit: string;
}) {
  const max = Math.max(...items.map((item) => item.value));
  return (
    <ul className="flex w-full flex-col gap-2 text-sm">
      {items.map(({ label, value, muted }) => (
        <li key={label} className="flex flex-col gap-1">
          <span className="flex justify-between gap-3">
            <span>{label}</span>
            <span className="font-semibold tabular-nums">
              {count(value)} {unit}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`h-2 rounded-r-sm ${muted ? "bg-muted-foreground/60" : "bg-primary"}`}
            style={{ width: `${(value / max) * 100}%` }}
          />
        </li>
      ))}
    </ul>
  );
}

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-col items-center gap-3 rounded-lg bg-secondary/60 p-4 dark:bg-foreground/5">
        {children}
      </div>
      <figcaption className="leading-snug font-semibold">{caption}</figcaption>
    </figure>
  );
}

export default function PerformanceDocsPage() {
  return (
    <DocsPage
      title="Performance"
      lead={
        <>
          Gridly with {count(rowRun.totalRows)} rows, measured in a real browser. These are
          measurements, not a promise.
        </>
      }
    >
      <DocsSection title="At a glance">
        <div className="flex flex-col gap-6">
          <Figure caption="Only the rows and columns near the screen are in the page.">
            <WindowDrawing />
            <p className="text-center text-sm">
              <strong className="tabular-nums">{count(rowRun.mountedRows)}</strong> of{" "}
              {count(rowRun.totalRows)} rows. In a wide grid,{" "}
              <strong className="tabular-nums">{columnRun.mountedColumns}</strong> of{" "}
              {count(widest.columns)} columns.
            </p>
          </Figure>
          <Figure caption="A paste redraws only the rows on screen.">
            <Bars
              unit="ms"
              items={rowRun.pastes.map(({ cells, median }) => ({
                label: `Paste ${count(cells)} cells`,
                value: median,
              }))}
            />
            <p className="text-sm text-muted-foreground">
              Median time. About {rowRun.floorMs} ms of each is the measuring itself.
            </p>
          </Figure>
          <Figure caption="Column virtualization keeps more columns from costing as much.">
            <Bars
              unit="ms"
              items={columnRun.grids.flatMap(({ columns, on, off }) => [
                { label: `${columns} columns, virtualized`, value: on.keys },
                { label: `${columns} columns, not virtualized`, value: off.keys, muted: true },
              ])}
            />
            <p className="text-sm text-muted-foreground">
              Time for 30 arrow key presses, including the automation that sends them.
            </p>
          </Figure>
        </div>
      </DocsSection>

      <DocsSection title="Results">
        <p>
          {count(rowRun.totalRows)} rows by {rowRun.columns} columns, in milliseconds. Compare each
          time with about {rowRun.floorMs} ms, not with zero: that is what the method itself takes.
          The longest task is the longest time the page could not respond.
        </p>
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Median</th>
                <th>Range</th>
                <th>Longest task</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rowRun.results.map(({ action, median, min, max, longest }) => (
                <tr key={action}>
                  <td>{action}</td>
                  <td>
                    <StackLabel>Median</StackLabel>
                    {count(median)}
                  </td>
                  <td>
                    <StackLabel>Range</StackLabel>
                    {count(min)} to {count(max)}
                  </td>
                  <td>
                    <StackLabel>Longest task</StackLabel>
                    {longest === null ? "Not recorded" : count(longest)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {count(columnRun.rows)} rows, {columnRun.mountedRows} of them mounted, with more and more
          columns:
        </p>
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Columns</th>
                <th>Virtualization</th>
                <th>Cells in the page</th>
                <th>30 arrow presses (ms)</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {columnRun.grids.flatMap(({ columns, on, off }) =>
                [
                  ["On", on] as const,
                  ["Off", off] as const,
                ].map(([label, run]) => (
                  <tr key={`${columns}-${label}`}>
                    <td>
                      <StackLabel>Columns</StackLabel>
                      {columns}
                    </td>
                    <td>
                      <StackLabel>Virtualization</StackLabel>
                      {label}
                    </td>
                    <td>
                      <StackLabel>Cells in the page</StackLabel>
                      {count(run.cells)}
                    </td>
                    <td>
                      <StackLabel>30 arrow presses (ms)</StackLabel>
                      {count(run.keys)}
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
        <p>
          <a href={report} target="_blank" rel="noreferrer">
            The full report
          </a>{" "}
          explains how each time is taken. More on <Link href="/docs/sizing#rows">rows</Link> and{" "}
          <Link href="/docs/columns#wide-grids">wide grids</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Test conditions">
        <div className="table-scroll table-stack">
          <table>
            <thead>
              <tr>
                <th>Condition</th>
                <th>Row test</th>
                <th>Column test</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Date", rowRun.date, columnRun.date],
                  ["Browser", rowRun.browser, columnRun.browser],
                  ["Machine", rowRun.machine, columnRun.machine],
                  [
                    "Runs of each measurement",
                    `${rowRun.runs}, median shown`,
                    `${columnRun.runs}, median shown`,
                  ],
                ] as const
              ).map(([condition, rows, columns]) => (
                <tr key={condition}>
                  <td>{condition}</td>
                  <td>
                    <StackLabel>Row test</StackLabel>
                    {rows}
                  </td>
                  <td>
                    <StackLabel>Column test</StackLabel>
                    {columns}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Both use the production build of the playground with <code>next start</code>.
        </p>
      </DocsSection>

      <DocsSection title="Run it yourself">
        <CodeBlock title="Terminal" code={rerun} />
        <p>
          In a clone of the repository. Results land in <code>test-results/</code>. Keep the machine
          otherwise idle; timings move between runs.
        </p>
      </DocsSection>

      <DocsSection title="Limits">
        <ul>
          <li>
            A {count(rowRun.pastes.at(-1)!.cells)}-cell paste pauses the page for about{" "}
            {(rowRun.largePasteTaskMs / 1000).toFixed(1)} seconds.
          </li>
          <li>Undo and sorting after a very large paste vary the most between runs.</li>
          <li>Some work still grows with the column count, so very wide grids respond slower.</li>
          <li>
            Each set of numbers comes from one machine, and the two sets come from different
            machines. Do not compare across them.
          </li>
          <li>
            No frame rates are claimed. Memory growth, other browsers, slower or mobile devices and
            custom cell renderers were not measured.
          </li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
