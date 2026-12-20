import type { Metadata } from "next";
import Link from "next/link";
import { VirtualizedDemo } from "@/components/demos/virtualized-demo";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "10,000-row demo",
  description:
    "Gridly rendering 10,000 rows with virtualization, custom status cells and a shadcn Select editor.",
};

export default function DemoPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-2 pb-2 sm:px-3 sm:pb-3">
      <header className="site-enter grid gap-4 rounded-lg bg-card p-5 sm:p-8 lg:grid-cols-12 lg:items-end">
        <div className="flex flex-col gap-3 lg:col-span-8">
          <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.92] font-bold tracking-[-0.04em]">
            10,000-row virtualized dataset
          </h1>
          <p className="max-w-[60ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            Only visible rows plus overscan are mounted in the DOM. Status cells use a shadcn Badge
            renderer and a shadcn Select editor while Gridly keeps table semantics, validation and
            the immutable data boundary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 lg:col-span-4 lg:justify-end">
          <Badge variant="secondary" className="h-7 px-3 text-[13px]">
            10,000 rows
          </Badge>
          <Badge variant="ghost" className="h-7 px-3 text-[13px]">
            virtualized
          </Badge>
        </div>
      </header>

      <VirtualizedDemo />

      <section className="site-enter site-enter-delay-2 grid gap-2 lg:grid-cols-12">
        <div className="flex flex-col gap-3 rounded-lg bg-secondary p-5 sm:p-8 lg:col-span-7">
          <h2 className="text-[clamp(1.75rem,2.5vw,2.25rem)] leading-tight font-semibold tracking-[-0.02em]">
            What stays in the DOM
          </h2>
          <p className="max-w-[58ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            Gridly renders only the visible window plus its default overscan of 5 rows above and
            below. Sorting and filtering reorder the final displayed row model while stable row IDs
            keep focus and selection pinned to the same records.
          </p>
        </div>
        <div className="flex flex-col justify-between gap-6 rounded-lg bg-primary p-5 text-primary-foreground sm:p-8 lg:col-span-5">
          <p className="max-w-[34ch] text-[1.0625rem] leading-relaxed text-primary-foreground/85">
            The shadcn/ui components and Tailwind classes in this playground stay in the playground.
            Gridly packages remain independent of both.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/playground"
              className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
            >
              Back to playground
            </Link>
            <Link
              href="/docs/theming"
              className="rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
            >
              Theming guide
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
