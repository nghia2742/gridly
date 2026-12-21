import type { Metadata } from "next";
import { WideGrid } from "@/components/demos/wide-grid";

export const metadata: Metadata = {
  title: "Wide grid",
  description:
    "A grid with 120 columns that mounts only the columns in view, with the first and last columns pinned.",
};

export default function WidePlaygroundPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 p-2 pt-(--header-height) sm:p-3 sm:pt-(--header-height)">
      <header className="site-enter flex flex-col gap-3 rounded-lg bg-card p-5 sm:p-8">
        <h1 className="text-[clamp(2rem,4vw,3.5rem)] leading-[0.95] font-bold tracking-[-0.04em]">
          Wide grid
        </h1>
        <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
          1,000 rows by 120 columns. Only the columns in view and a few on each side are in the DOM,
          and the first and last columns are pinned. Keyboard, selection, copy, paste and fill work
          on all of them.
        </p>
      </header>
      <section aria-label="Wide grid" className="rounded-lg bg-card p-2 pt-4 sm:p-3 sm:pt-5">
        <WideGrid />
      </section>
    </div>
  );
}
