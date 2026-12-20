import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";
import { StatusBadge } from "@/components/demos/status-badge";
import { Glyph, type GlyphName } from "@/components/glyph";
import { LineIcon, type LineIconName } from "@/components/line-icon";

export const metadata: Metadata = {
  title: { absolute: "Gridly — Reusable React data grid" },
  description:
    "Gridly is a typed React data grid with editing, validation, selection, clipboard, sorting, filtering, CSV, controlled state, theming and virtualization.",
};

const featureTiles: Array<{
  title: string;
  glyph: GlyphName;
  copy: string;
  reverse: boolean;
  fragment: ReactNode;
}> = [
  {
    title: "Editing & validation",
    glyph: "edit",
    copy: "Double-click to edit with text or number editors. Validation runs before any change reaches your data, and invalid values keep the editor open with an accessible error.",
    reverse: false,
    fragment: (
      <div data-ui className="rounded-lg bg-background p-3 text-foreground">
        <div className="gridly-editor-input">Maya Chen</div>
        <p className="mt-2 px-2 text-[13px] text-muted-foreground">
          Enter commits · Escape cancels
        </p>
      </div>
    ),
  },
  {
    title: "Selection & keyboard",
    glyph: "select",
    copy: "Arrow keys move between visible cells, Shift+Arrow extends a range, F2 edits, and Escape clears the active cell and selection.",
    reverse: true,
    fragment: (
      <div data-ui className="rounded-lg bg-background p-3 text-foreground">
        <div className="flex flex-wrap gap-2 text-[13px] font-medium">
          <kbd className="rounded-md bg-secondary px-2 py-1">Arrow keys</kbd>
          <kbd className="rounded-md bg-secondary px-2 py-1">Shift + Arrow</kbd>
          <kbd className="rounded-md bg-secondary px-2 py-1">Enter</kbd>
          <kbd className="rounded-md bg-secondary px-2 py-1">Escape</kbd>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
          Grid shortcuts skip text inputs, IME composition and custom editor portals.
        </p>
      </div>
    ),
  },
  {
    title: "Clipboard & CSV",
    glyph: "clipboard",
    copy: "Copy, cut and paste selected cells as TSV with quoted boundaries. Import and export CSV through small helpers that return row-indexed validation errors.",
    reverse: false,
    fragment: (
      <div data-ui className="rounded-lg bg-background p-3 text-foreground">
        <pre className="overflow-x-auto text-[13px] leading-relaxed">
          {"name\tteam\tscore\nMaya Chen\tDesign systems\t92\nJon Bell\tPlatform\t78"}
        </pre>
      </div>
    ),
  },
  {
    title: "Sorting & filtering",
    glyph: "sort",
    copy: "Click a header control to sort or open its menu to filter, pin and resize. Drag a header to move its column. Stable row and column IDs keep focus and selection pinned through every reorder.",
    reverse: true,
    fragment: (
      <div data-ui className="rounded-lg bg-background p-3 text-foreground">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[15px] font-semibold">Name</span>
          <span className="text-[13px] text-muted-foreground" aria-hidden="true">
            descending
          </span>
        </div>
        <div className="gridly-filter-input mt-2 w-full rounded-md bg-secondary px-2 py-1.5 text-[13px]">
          Design
        </div>
      </div>
    ),
  },
  {
    title: "Custom cells & editors",
    glyph: "custom",
    copy: "Type the renderer context with row data, stable IDs and state flags. Replace an editor with any React control while keeping validation and data boundaries.",
    reverse: false,
    fragment: (
      <div
        data-ui
        className="flex flex-wrap items-center gap-2 rounded-lg bg-background p-3 text-foreground"
      >
        <StatusBadge status="active" />
        <StatusBadge status="pending" />
        <StatusBadge status="paused" />
        <span className="text-[13px] text-muted-foreground">Badge renderer in the playground</span>
      </div>
    ),
  },
  {
    title: "Controlled state & theming",
    glyph: "theme",
    copy: "Own active cell, selection, sorting and filters in your component, or let Gridly own them. Override CSS custom properties without adopting Tailwind.",
    reverse: true,
    fragment: (
      <div data-ui className="rounded-lg bg-background p-3 text-foreground">
        <pre className="overflow-x-auto text-[13px] leading-relaxed">
          {
            ".demo-grid {\n  --gridly-color-active-ring: #0f766e;\n  --gridly-spacing-cell-x: 1rem;\n}"
          }
        </pre>
      </div>
    ),
  },
];

const docGroups: Array<{
  title: string;
  items: Array<{ href: string; label: string; icon: LineIconName }>;
}> = [
  {
    title: "Start here",
    items: [
      { icon: "book", href: "/docs", label: "Getting started with Gridly" },
      { icon: "play", href: "/playground", label: "Open the interactive playground" },
    ],
  },
  {
    title: "Build with cells",
    items: [
      { icon: "edit", href: "/docs/editing", label: "Editing & validation" },
      { icon: "custom", href: "/docs/custom-cells", label: "Custom cells & editors" },
      {
        icon: "select",
        href: "/docs/selection-clipboard",
        label: "Selection, keyboard & clipboard",
      },
    ],
  },
  {
    title: "Own the table",
    items: [
      { icon: "sort", href: "/docs/sorting-filtering", label: "Sorting & filtering" },
      { icon: "state", href: "/docs/controlled-state", label: "Controlled & uncontrolled state" },
      { icon: "code", href: "/docs/api", label: "API reference" },
    ],
  },
  {
    title: "Style & ship",
    items: [
      { icon: "theme", href: "/docs/theming", label: "Theme tokens & semantic classes" },
      { icon: "download", href: "/docs/csv", label: "CSV import & export" },
      { icon: "theme", href: "/docs/api#styling", label: "Styling reference" },
    ],
  },
];

function WorkflowCard({ stage }: { stage: 1 | 2 | 3 | 4 }) {
  if (stage === 1) {
    return (
      <div
        data-ui
        className="site-card-lift w-full max-w-[260px] rounded-lg bg-background p-4 text-foreground"
      >
        <p className="text-[13px] font-medium text-muted-foreground">Editing name</p>
        <div className="gridly-editor-input mt-2">Maya Chen</div>
      </div>
    );
  }
  if (stage === 2) {
    return (
      <div
        data-ui
        className="site-card-lift w-full max-w-[260px] rounded-lg bg-background p-4 text-foreground"
      >
        <p className="text-[13px] font-medium text-muted-foreground">Validation</p>
        <div className="gridly-editor-input mt-2 border-destructive">M</div>
        <p className="gridly-editor-error mt-1 px-0">Name must be at least 2 characters</p>
      </div>
    );
  }
  if (stage === 3) {
    return (
      <div
        data-ui
        className="site-card-lift w-full max-w-[260px] rounded-lg bg-background p-4 text-foreground"
      >
        <p className="text-[13px] font-medium text-muted-foreground">Immutable next data</p>
        <pre className="mt-2 overflow-x-auto text-[13px] leading-relaxed">
          {'{\n  id: "m1",\n  name: "Maya Chen",\n  score: 92\n}'}
        </pre>
      </div>
    );
  }
  return (
    <div
      data-ui
      className="site-card-lift w-full max-w-[260px] rounded-lg bg-background p-4 text-foreground"
    >
      <p className="text-[13px] font-medium text-muted-foreground">Committed by consumer</p>
      <pre className="mt-2 overflow-x-auto text-[13px] leading-relaxed">
        {"onDataChange(nextRows)\nrows.length // 8"}
      </pre>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-2 pb-2 sm:px-3 sm:pb-3">
      <section aria-label="Gridly overview" className="grid grid-cols-2 gap-2 lg:grid-cols-12">
        <div className="site-enter col-span-2 rounded-lg bg-card p-5 sm:p-8 lg:col-span-7">
          <h1 className="text-[clamp(4.5rem,15vw,12rem)] leading-[0.8] font-bold tracking-[-0.06em]">
            Gridly
          </h1>
          <p className="mt-6 max-w-[48ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            A reusable React data grid with typed columns, real spreadsheet interaction, and a
            styling contract that never asks your app to adopt Tailwind.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link
              href="/docs"
              className="inline-flex min-h-11 items-center justify-center sm:min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Read the guide
            </Link>
            <Link
              href="/playground"
              className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              Try the interactive playground
            </Link>
          </div>
        </div>

        <div className="site-enter site-enter-delay-1 col-span-2 flex flex-col justify-between gap-8 rounded-lg bg-foreground p-5 text-background sm:p-8 lg:col-span-5">
          <p className="max-w-[26ch] text-[clamp(1.5rem,2.4vw,2.25rem)] leading-[1.05] font-semibold tracking-[-0.02em]">
            A spreadsheet grid that behaves like a typed React component.
          </p>
          <ul className="flex flex-col gap-4 text-base text-background/80 [--glyph-accent:#8f98ff]">
            <li className="flex items-center gap-4">
              <Glyph name="rows" scale={2} />
              10,000 rows
            </li>
            <li className="flex items-center gap-4">
              <Glyph name="state" scale={2} />
              Controlled or uncontrolled
            </li>
            <li className="flex items-center gap-4">
              <Glyph name="theme" scale={2} />
              CSS token theming
            </li>
          </ul>
        </div>

        <div className="site-enter site-enter-delay-2 col-span-2 rounded-lg bg-card p-2 sm:p-3 lg:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-3 px-2 pt-2 pb-3">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">Live board</h2>
              <p className="text-sm text-muted-foreground">
                Real @gridly/react props. Double-click to edit, click a header to sort, drag to
                select.
              </p>
            </div>
            <Link
              href="/playground"
              className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              Full playground
            </Link>
          </div>
          <DirectoryGridDemo showThemeToggle />
        </div>

        <div className="site-enter site-enter-delay-3 col-span-2 flex flex-col justify-center gap-8 rounded-lg bg-primary p-5 text-primary-foreground sm:p-8 lg:col-span-4">
          <div className="flex flex-col gap-4">
            <h2 className="text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
              Start with a cell. Ship a grid.
            </h2>
            <p className="max-w-[34ch] text-base leading-relaxed text-primary-foreground/80">
              Typed columns, immutable data changes, and optional CSS that stays out of your
              app&apos;s way.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href="/docs"
              className="inline-flex min-h-11 items-center justify-center sm:min-h-10 rounded-lg bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
            >
              Getting started
            </Link>
            <Link
              href="/docs/api"
              className="rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
            >
              Browse API reference
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="features-heading" className="flex flex-col gap-2">
        <div className="rounded-lg bg-secondary p-5 sm:p-8">
          <h2
            id="features-heading"
            className="text-[clamp(2rem,4vw,3.25rem)] leading-[0.95] font-bold tracking-[-0.04em]"
          >
            Everything a real grid needs
          </h2>
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          {featureTiles.map((feature) => (
            <article
              key={feature.title}
              className={`site-scroll-enter flex min-h-[340px] flex-col justify-between gap-6 rounded-lg bg-card p-5 sm:p-6 ${
                feature.reverse ? "flex-col-reverse" : ""
              }`}
            >
              <div className="flex flex-col gap-3">
                <Glyph name={feature.glyph} scale={3} className="mb-2" />
                <h3 className="text-[17px] font-semibold tracking-[-0.01em]">{feature.title}</h3>
                <p className="text-base leading-relaxed text-foreground">{feature.copy}</p>
              </div>
              {feature.fragment}
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="workflow-heading"
        className="grid overflow-hidden rounded-lg bg-card md:grid-cols-2 lg:grid-cols-4"
      >
        <div className="site-scroll-enter flex min-h-[260px] md:min-h-[360px] flex-col justify-between gap-8 bg-foreground p-5 text-background sm:p-7 lg:min-h-[420px]">
          <div className="flex flex-col gap-4">
            <h2
              id="workflow-heading"
              className="text-[clamp(1.25rem,2vw,2rem)] leading-none font-bold tracking-[-0.03em]"
            >
              From cell to commit
            </h2>
            <p className="text-[clamp(1.125rem,1.6vw,1.5rem)] leading-[1.15] font-semibold">
              First it opens in place.
            </p>
            <Glyph name="edit" scale={3} className="[--glyph-accent:#8f98ff]" />
          </div>
          <WorkflowCard stage={1} />
        </div>
        <div className="site-scroll-enter flex min-h-[260px] md:min-h-[360px] flex-col justify-between gap-8 bg-primary p-5 text-primary-foreground sm:p-7 lg:min-h-[420px]">
          <div className="flex flex-col gap-4">
            <p className="text-[clamp(1.125rem,1.6vw,1.5rem)] leading-[1.15] font-semibold">
              Then validation runs before anything changes.
            </p>
            <Glyph name="check" scale={3} className="[--glyph-accent:currentColor]" />
          </div>
          <WorkflowCard stage={2} />
        </div>
        <div className="site-scroll-enter flex min-h-[260px] md:min-h-[360px] flex-col justify-between gap-8 bg-secondary p-5 text-foreground sm:p-7 lg:min-h-[420px]">
          <div className="flex flex-col gap-4">
            <p className="text-[clamp(1.125rem,1.6vw,1.5rem)] leading-[1.15] font-semibold">
              Next one immutable change is built.
            </p>
            <Glyph name="clipboard" scale={3} />
          </div>
          <WorkflowCard stage={3} />
        </div>
        <div className="site-scroll-enter flex min-h-[260px] md:min-h-[360px] flex-col justify-between gap-8 bg-card p-5 text-foreground sm:p-7 lg:min-h-[420px]">
          <div className="flex flex-col gap-4">
            <p className="text-[clamp(1.125rem,1.6vw,1.5rem)] leading-[1.15] font-semibold">
              Finally your data source updates.
            </p>
            <Glyph name="rows" scale={3} />
          </div>
          <WorkflowCard stage={4} />
        </div>
      </section>

      <section className="grid gap-2 rounded-lg bg-secondary p-5 sm:p-8 lg:grid-cols-12">
        <div className="site-scroll-enter flex flex-col gap-2 lg:col-span-4">
          <h2 className="text-[clamp(4rem,12vw,9rem)] leading-[0.8] font-bold tracking-[-0.07em]">
            Docs
          </h2>
          <p className="max-w-[32ch] text-base leading-relaxed text-muted-foreground">
            Guides for every shipped feature, with live examples using the actual public API.
          </p>
        </div>
        <div className="site-scroll-enter flex flex-col gap-2 lg:col-span-8">
          {docGroups.map((group, index) => (
            <details
              key={group.title}
              open={index === 0}
              className="group rounded-lg bg-card open:bg-card"
            >
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-medium [&::-webkit-details-marker]:hidden">
                <span>{group.title}</span>
                <span
                  aria-hidden="true"
                  className="text-2xl leading-none font-normal text-muted-foreground transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <ul className="flex flex-col gap-2 px-5 pb-5 text-base">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-3 rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <LineIcon name={item.icon} />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="cta-heading" className="grid grid-cols-2 gap-2 lg:grid-cols-12">
        <div className="site-scroll-enter col-span-1 flex min-h-[180px] lg:min-h-[300px] flex-col justify-between rounded-lg bg-foreground p-5 text-background lg:col-span-2">
          <p className="text-[clamp(2.5rem,4vw,4rem)] leading-none font-bold tracking-[-0.05em]">
            10k
          </p>
          <p className="text-sm text-background/70">rows virtualized in the playground</p>
        </div>
        <div className="site-scroll-enter order-first col-span-2 flex min-h-[300px] flex-col justify-center gap-4 rounded-lg bg-primary p-6 text-primary-foreground sm:p-10 lg:col-span-8 lg:order-2">
          <h2
            id="cta-heading"
            className="max-w-[16ch] text-[clamp(2.25rem,4vw,3.5rem)] leading-[0.98] font-bold tracking-[-0.04em]"
          >
            Put a real grid in your app.
          </h2>
          <p className="max-w-[52ch] text-[1.0625rem] leading-relaxed text-primary-foreground/85">
            Start from the quick-start guide, inspect the API, then edit the playground examples
            until the grid fits your product.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/playground"
              className="inline-flex min-h-11 items-center justify-center sm:min-h-10 rounded-lg bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-background/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
            >
              Open the playground
            </Link>
            <Link
              href="/docs"
              className="rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
            >
              Read getting started
            </Link>
          </div>
        </div>
        <div className="site-scroll-enter col-span-1 flex min-h-[180px] lg:min-h-[300px] flex-col justify-between rounded-lg bg-secondary p-5 text-foreground lg:col-span-2 lg:order-3">
          <p className="text-[clamp(2rem,3vw,3rem)] leading-none font-bold tracking-[-0.04em]">
            React 19
          </p>
          <p className="text-sm text-muted-foreground">no Tailwind required by the library</p>
        </div>
      </section>
    </div>
  );
}
