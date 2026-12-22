import type { Metadata } from "next";
import Link from "next/link";
import { PlaygroundGrid } from "@/components/demos/playground-grid";
import { Glyph, type GlyphName } from "@/components/glyph";
// The version "Open in StackBlitz" installs. Imported here, on the server, so only
// the string reaches the browser.
import { version as gridlyVersion } from "../../../../packages/react/package.json";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "Every Gridly feature in one grid you can configure: editing, selection, clipboard, fill, undo, sorting, filtering, pinning, resizing, moving and hiding columns, theming, CSV and bulk-edit forms with async validation.",
};

const features: Array<[GlyphName, string, string]> = [
  [
    "edit",
    "Edit",
    "Double-click a cell, press F2 or just type. Text, number, select and checkbox editors are built in; Status and Start date use custom ones.",
  ],
  ["select", "Select", "Drag across cells or press Shift+Arrow. The grid scrolls at its edges."],
  ["clipboard", "Copy, cut, paste", "Ctrl/Cmd+C, X and V, also to and from a spreadsheet."],
  ["fill", "Fill", "Drag the handle in the corner of the selection."],
  ["undo", "Undo, redo", "Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z, or the buttons above the grid."],
  [
    "menu",
    "Column menu",
    "Open the dots in a header to sort, filter, pin, move, hide or set a width.",
  ],
  ["resize", "Resize", "Drag the right edge of a header. Double-click it to reset."],
  ["move", "Move columns", "Drag a header, or use Move left and Move right in its menu."],
  [
    "custom",
    "Hide columns",
    "Choose Hide column in a header menu. Its Columns list brings a column back.",
  ],
  ["check", "Checkbox", "Press Space on a Remote cell to toggle it without opening the editor."],
  ["select", "Touch", "Tap to select, tap again to edit, press and hold to select a range."],
  [
    "download",
    "CSV",
    "Export all rows without the hidden columns. Import a file with the same columns to replace them.",
  ],
  ["rows", "Virtual rows", "Up to 10,000 rows in the data, only the visible ones in the DOM."],
  [
    "sliders",
    "Settings",
    "Switch column features, row height, theme and panels. The link keeps them.",
  ],
  [
    "form",
    "Form mode",
    "Paste values with errors: they stay, marked, and the list under the grid finds them.",
  ],
  [
    "check",
    "Async checks",
    'In form mode, an email with "taken" in it is refused by the pretend server.',
  ],
  [
    "send",
    "Save once",
    "Save changes sends every change at once. Salaries over $500,000 are rejected.",
  ],
];

export default function PlaygroundPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 p-2 pt-(--header-height) sm:p-3 sm:pt-(--header-height)">
      <header className="site-enter flex flex-col gap-3 rounded-lg bg-card p-5 sm:p-8">
        <h1 className="text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.92] font-bold tracking-[-0.04em]">
          Playground
        </h1>
        <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
          One table with every Gridly feature. Switch features on and off, edit it as a form, and
          copy the code for what you set up.
        </p>
      </header>

      <section
        aria-label="Interactive grid"
        className="site-enter site-enter-delay-1 rounded-lg bg-card p-2 pt-4 sm:p-3 sm:pt-5"
      >
        <PlaygroundGrid gridlyVersion={gridlyVersion} />
        <p className="px-2 pt-3 text-sm text-muted-foreground">
          Need more columns? The{" "}
          <Link href="/playground/wide" className="font-medium text-link underline">
            wide grid
          </Link>{" "}
          has 120 and mounts only the ones in view.
        </p>
      </section>

      <section
        aria-labelledby="features-heading"
        className="site-enter site-enter-delay-2 flex flex-col gap-5 rounded-lg bg-secondary p-5 sm:p-8"
      >
        <h2 id="features-heading" className="text-2xl font-semibold tracking-[-0.03em]">
          Things to try
        </h2>
        <dl className="grid gap-x-8 gap-y-5 text-sm leading-relaxed sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([glyph, name, description]) => (
            <div key={name} className="grid grid-cols-[38px_1fr] gap-x-4 gap-y-1">
              <dt className="contents font-semibold">
                <Glyph name={glyph} scale={2} className="row-span-2 mt-1" />
                <span>{name}</span>
              </dt>
              <dd className="col-start-2 text-muted-foreground">{description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
