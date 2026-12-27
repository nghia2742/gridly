import type { Metadata } from "next";
import Link from "next/link";
import { DocsPage, DocsSection } from "@/components/docs/docs-page";
import { PerformanceComparison } from "@/components/docs/performance-comparison";
import {
  agAhead,
  count,
  downloads,
  environment,
  headlineEdit,
  runs,
  versions,
} from "@/components/docs/performance-data";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Performance",
  description: `Gridly ${versions.next} next to ${versions.prev} and AG Grid Community, up to 1,000,000 rows.`,
};

const repository = "https://github.com/nghia2742/gridly/blob/main";

const BAR_COLORS = { prev: "bg-(--bar-prev)", next: "bg-primary", ag: "bg-(--bar-ag)" };

function Downloads() {
  const max = Math.max(...downloads.map(({ kB }) => kB));
  const height = (kB: number) => (kB / max) * 150;
  return (
    // Three shared rows, so names that wrap do not move a bar off the base line.
    <ul className="mt-3 grid grid-cols-3 gap-2">
      {downloads.map(({ id, name, kB }) => (
        <li key={id} className="row-span-3 grid min-w-0 grid-rows-subgrid text-sm">
          <strong
            className="relative self-end text-[clamp(1.25rem,5cqw,2.2rem)] leading-tight font-bold tracking-[-0.035em] tabular-nums"
            // Down to its own bar, which is lower than the tallest.
            style={{ top: `${150 - height(kB)}px` }}
          >
            {kB} kB
          </strong>
          <span
            aria-hidden="true"
            className={cn("self-end rounded-t-sm", BAR_COLORS[id])}
            style={{ height: `${height(kB)}px` }}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

export default function PerformanceDocsPage() {
  return (
    <DocsPage
      className="max-w-none! [--bar-ag:#c26a1b] [--bar-prev:#a5a59f] dark:[--bar-ag:#d98439] dark:[--bar-prev:#77776f]"
      header={
        <header data-docs-wide className="@container flex flex-col gap-5">
          <h1 className="text-[clamp(2.35rem,7.5cqw,4.5rem)] leading-[1.06] font-bold tracking-[-0.045em] text-balance">
            One edit in a million rows takes{" "}
            {/* Drawn as the grid's active cell, with its fill handle. */}
            <span className="relative inline-block bg-primary/12 px-[0.14em] pb-[0.06em] whitespace-nowrap text-primary outline-[0.045em] -outline-offset-[0.045em] outline-primary outline-solid after:absolute after:-right-[0.07em] after:-bottom-[0.07em] after:size-[0.16em] after:border-[0.03em] after:border-card after:bg-primary">
              {headlineEdit}
            </span>
          </h1>
          <p className="max-w-[60ch] text-muted-foreground">
            Version {versions.next} has a new engine. Here it is next to {versions.prev} and AG Grid
            Community on the same computer.
          </p>
        </header>
      }
    >
      <section id="before-and-after" className="@container">
        <span id="at-a-glance" />
        <h2 className="sr-only">Before and after</h2>
        <PerformanceComparison />
      </section>

      <DocsSection title="A smaller download">
        <p>JavaScript your users download for the grid, compressed (gzip).</p>
        <div className="@container">
          <Downloads />
        </div>
      </DocsSection>

      {agAhead.length > 0 ? (
        <DocsSection title="Where AG Grid is still ahead">
          <ul>
            {agAhead.map(({ op, label, sizes, format, reason }) => (
              <li key={op}>
                <strong>{label}:</strong>{" "}
                {sizes
                  .map(
                    ({ rows, ag, next }) =>
                      `${format(next)} against ${format(ag)} at ${count(rows)} rows`,
                  )
                  .join(", ")}
                .{reason ? ` ${reason}` : ""}
              </li>
            ))}
          </ul>
        </DocsSection>
      ) : null}

      <DocsSection title="Try it yourself" anchors={["good-to-know"]}>
        <div>
          <Link
            href="/playground?rows=1000000"
            className={cn(buttonVariants(), "h-12 px-5 text-base text-primary-foreground! no-underline! sm:h-12")}
          >
            Open 1,000,000 rows
          </Link>
        </div>
        <p className="text-muted-foreground">
          Medians of {runs.usual} runs ({runs.largest} at 1,000,000 rows) in headless{" "}
          {environment.browser} on {environment.cpu}, {environment.cores} cores,{" "}
          {environment.memoryGB} GB, on {environment.date}. Gridly {versions.prev} from npm, Gridly{" "}
          {versions.next}, AG Grid Community {versions.ag}, React {environment.react}. Gridly runs as
          a form that keeps a draft and checks values; AG Grid runs without. Yours will differ.
        </p>
        <p>
          Run it with{" "}
          <a href={`${repository}/bench/README.md`} target="_blank" rel="noreferrer">
            <code>pnpm bench</code>
          </a>
          , or read{" "}
          <a href={`${repository}/docs/performance.md`} target="_blank" rel="noreferrer">
            the full report
          </a>
          .
        </p>
      </DocsSection>
    </DocsPage>
  );
}
