import type { Metadata } from "next";
import Link from "next/link";
import { CsvDemo } from "@/components/demos/csv-demo";
import { DirectoryGridDemo } from "@/components/demos/directory-grid";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "Interactive Gridly playground with editing, selection, clipboard, controlled state, theming and CSV tools.",
};

export default function PlaygroundPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-2 pb-2 sm:px-3 sm:pb-3">
      <header className="site-enter grid gap-4 rounded-lg bg-card p-5 sm:p-8 lg:grid-cols-12 lg:items-end">
        <div className="flex flex-col gap-3 lg:col-span-8">
          <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.92] font-bold tracking-[-0.04em]">
            Playground
          </h1>
          <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            The live lab for Gridly. Every panel below imports the public API from{" "}
            <code>@gridly/react</code>; the inspector reads the controlled state passed back into
            the grid.
          </p>
        </div>
        <nav
          aria-label="Playground sections"
          className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium lg:col-span-4 lg:justify-end"
        >
          <a href="#interactive-grid" className="rounded-sm underline underline-offset-4">
            Interactive grid
          </a>
          <a href="#csv-tools" className="rounded-sm underline underline-offset-4">
            CSV tools
          </a>
          <Link href="/demo" className="rounded-sm underline underline-offset-4">
            10k demo
          </Link>
        </nav>
      </header>

      <section
        id="interactive-grid"
        className="site-enter site-enter-delay-1 rounded-lg bg-card p-2 sm:p-3"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 px-2 pt-2 pb-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-semibold tracking-[-0.03em]">Interactive grid</h2>
            <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
              Double-click a cell to edit, drag or Shift+Arrow to select, click headers to sort,
              type in Name or Team to filter, and use Ctrl/Cmd+C, X or V for the clipboard. Escape
              clears focus and selection.
            </p>
          </div>
          <Link
            href="/demo"
            className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Open the 10,000-row demo
          </Link>
        </div>
        <DirectoryGridDemo showInspector showThemeToggle />
      </section>

      <section
        id="csv-tools"
        className="site-enter site-enter-delay-2 grid gap-6 rounded-lg bg-card p-5 sm:p-8 lg:grid-cols-12"
      >
        <div className="flex flex-col gap-3 lg:col-span-4">
          <h2 className="text-[clamp(1.75rem,2.5vw,2.25rem)] leading-tight font-semibold tracking-[-0.02em]">
            CSV tools
          </h2>
          <p className="text-[1.0625rem] leading-relaxed text-muted-foreground">
            Export the sample rows through{" "}
            <code className="rounded bg-secondary px-1 py-0.5 text-[0.88em]">exportCsv</code> or
            import a header-row CSV and inspect the all-or-nothing preview from{" "}
            <code className="rounded bg-secondary px-1 py-0.5 text-[0.88em]">importCsv</code>.
          </p>
        </div>
        <div className="min-w-0 lg:col-span-8">
          <CsvDemo />
        </div>
      </section>

      <section className="site-enter site-enter-delay-3 grid gap-4 rounded-lg bg-secondary p-5 sm:p-8 lg:grid-cols-12 lg:items-center">
        <div className="flex flex-col gap-2 lg:col-span-8">
          <h2 className="text-[clamp(1.75rem,2.5vw,2.25rem)] leading-tight font-semibold tracking-[-0.02em]">
            Virtualized 10,000-row demo
          </h2>
          <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            See row virtualization with a 10,000-row dataset, custom status cells and a shadcn
            Select editor. Only visible rows plus overscan are mounted in the DOM.
          </p>
        </div>
        <div className="lg:col-span-4 lg:flex lg:justify-end">
          <Link
            href="/demo"
            className="inline-flex min-h-11 items-center justify-center sm:min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Open the 10k demo
          </Link>
        </div>
      </section>
    </div>
  );
}
