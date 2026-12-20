import type { Metadata } from "next";
import { PlaygroundGrid } from "@/components/demos/playground-grid";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "Every Gridly feature in one 10,000-row grid: editing, selection, clipboard, fill, undo, sorting, filtering, pinning, resizing, theming and CSV.",
};

const features = [
  ["Edit", "Double-click any cell or press F2. Text, number, date, select and checkbox editors."],
  ["Select", "Drag across cells or press Shift+Arrow. The grid scrolls at its edges."],
  ["Copy, cut, paste", "Ctrl/Cmd+C, X and V, also to and from a spreadsheet."],
  ["Fill", "Drag the handle in the corner of the selection."],
  ["Undo, redo", "Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z."],
  ["Column menu", "Open the dots in a header to sort, filter, pin or set a width."],
  ["Resize", "Drag the right edge of a header. Double-click it to reset."],
  ["CSV", "Export all rows. Import a file with the same columns to replace them."],
  ["Virtual rows", "10,000 rows in the data, only the visible ones in the DOM."],
] as const;

export default function PlaygroundPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-2 pb-2 sm:px-3 sm:pb-3">
      <header className="site-enter flex flex-col gap-3 rounded-lg bg-card p-5 sm:p-8">
        <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.92] font-bold tracking-[-0.04em]">
          Playground
        </h1>
        <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
          One table with every Gridly feature and 10,000 rows.
        </p>
      </header>

      <section
        aria-label="Interactive grid"
        className="site-enter site-enter-delay-1 rounded-lg bg-card p-2 pt-4 sm:p-3 sm:pt-5"
      >
        <PlaygroundGrid />
      </section>

      <section
        aria-labelledby="features-heading"
        className="site-enter site-enter-delay-2 flex flex-col gap-5 rounded-lg bg-secondary p-5 sm:p-8"
      >
        <h2 id="features-heading" className="text-2xl font-semibold tracking-[-0.03em]">
          Things to try
        </h2>
        <dl className="grid gap-x-8 gap-y-5 text-sm leading-relaxed sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([name, description]) => (
            <div key={name} className="flex flex-col gap-1">
              <dt className="font-semibold">{name}</dt>
              <dd className="text-muted-foreground">{description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
