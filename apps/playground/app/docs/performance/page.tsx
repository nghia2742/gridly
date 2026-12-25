import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { performance } from "@/components/docs/performance-data";

export const metadata: Metadata = {
  title: "Performance",
  description: "How fast Gridly is with 10,000 rows, in a few numbers.",
};

const report = "https://github.com/nghia2742/gridly/blob/main/docs/performance.md";

const count = (value: number) => value.toLocaleString("en-US");
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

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

/** Horizontal bars on one scale. Every time is written out; the bar only compares. */
function Bars() {
  const max = Math.max(...performance.actions.map(({ median }) => median));
  return (
    <ul className="flex w-full flex-col gap-4">
      {performance.actions.map(({ action, median }) => (
        <li key={action} className="flex flex-col gap-1.5">
          <span className="flex justify-between gap-3">
            <span>{action}</span>
            <span className="font-semibold tabular-nums">{seconds(median)}</span>
          </span>
          <span
            aria-hidden="true"
            className="h-2 rounded-r-sm bg-primary"
            style={{ width: `${(median / max) * 100}%` }}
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
      lead={<>Gridly stays quick with {count(performance.totalRows)} rows. Here is why.</>}
    >
      <DocsSection title="At a glance">
        <div className="flex flex-col gap-8">
          <Figure caption="It draws only the rows you can see.">
            <WindowDrawing />
            <p className="text-center">
              <strong className="tabular-nums">{performance.mountedRows}</strong> of{" "}
              {count(performance.totalRows)} rows are in the page at a time.
            </p>
          </Figure>
          <Figure caption="So everyday actions take a fraction of a second.">
            <Bars />
          </Figure>
        </div>
        <p>
          Wide tables work the same way: from 30 columns, Gridly draws only{" "}
          <Link href="/docs/columns#wide-grids">the columns you can see</Link>.
        </p>
      </DocsSection>

      <DocsSection title="Good to know">
        <ul>
          <li>A very large paste, such as 50,000 cells, freezes the page for a moment.</li>
          <li>
            The times come from one computer, in Chromium, on {performance.date}. Yours will differ.
          </li>
          <li>
            <a href={report} target="_blank" rel="noreferrer">
              The full report
            </a>{" "}
            has every number and how to measure it yourself.
          </li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
