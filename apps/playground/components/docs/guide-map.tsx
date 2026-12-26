import Link from "next/link";
import { Glyph, type GlyphName } from "@/components/glyph";

const guides: Array<{ href: string; need: string; guide: string; glyph: GlyphName }> = [
  { href: "/docs/selection-clipboard", need: "Paste from Excel", guide: "Selection and clipboard", glyph: "clipboard" },
  { href: "/docs/validation", need: "Reject bad values", guide: "Validation examples", glyph: "check" },
  { href: "/docs/rows", need: "Add and delete rows", guide: "Add and delete rows", glyph: "rows" },
  { href: "/docs/sorting-filtering", need: "Find, sort and filter", guide: "Sorting, filtering and find", glyph: "sliders" },
  { href: "/docs/saving", need: "Keep unsaved changes safe", guide: "Saving", glyph: "form" },
  { href: "/docs/server-data", need: "Load rows from a server", guide: "Server data", glyph: "sliders" },
  { href: "/docs/translation", need: "Use another language", guide: "Texts and translation", glyph: "form" },
  { href: "/docs/columns", need: "Pin, resize or hide columns", guide: "Columns", glyph: "resize" },
  { href: "/docs/sizing", need: "Fit the grid in a page", guide: "Size and scrolling", glyph: "rows" },
  { href: "/docs/theming", need: "Match your brand", guide: "Theming", glyph: "theme" },
  { href: "/docs/accessibility", need: "Support touch and screen readers", guide: "Touch and accessibility", glyph: "select" },
];

/** Guides listed by what the reader wants to do. The first one is the main path. */
export function GuideMap() {
  return (
    <nav aria-label="Guides" className="@container mt-1">
<ul className="grid gap-2 @lg:grid-cols-2 @3xl:grid-cols-3">
      <li className="@lg:col-span-2">
        <Link href="/docs/bulk-edit" className="guide-card guide-card--main cell-corner">
          <Glyph name="form" scale={2} />
          <span>
            <span className="guide-card-need">Build a bulk-edit table</span>
            <span className="guide-card-name">Five steps, from describing columns to one save</span>
          </span>
        </Link>
      </li>
      <li className="@lg:col-span-2 @3xl:col-span-1">
        <Link href="/playground" className="guide-card">
          <Glyph name="sliders" scale={2} />
          <span>
            <span className="guide-card-need">Try every feature</span>
            <span className="guide-card-name">Playground, 10,000 rows</span>
          </span>
        </Link>
      </li>
      {guides.map(({ href, need, guide, glyph }) => (
        <li key={href}>
          <Link href={href} className="guide-card">
            <Glyph name={glyph} scale={2} />
            <span>
              <span className="guide-card-need">{need}</span>
              <span className="guide-card-name">{guide}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
</nav>
  );
}
