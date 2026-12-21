import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection } from "@/components/docs/docs-page";
import { SizingDemo } from "@/components/demos/sizing-demo";

export const metadata: Metadata = {
  title: "Size and scrolling",
  description:
    "Set the height of a Gridly grid, and how rows are virtualized, measured and rendered on the server.",
};

const heightCode = `<Grid {...props} height={320} />     // pixels
<Grid {...props} height="60vh" />    // any CSS length

// A percentage needs a parent with a definite height.
<div style={{ height: "calc(100dvh - 4rem)" }}>
  <Grid {...props} actions={false} height="100%" />
</div>`;

const rowsCode = `<Grid
  {...props}
  rowHeight={44} // estimate before a row is measured, default 35
  overscan={10}  // extra rows above and below the visible ones, default 5
/>`;

export default function SizingDocsPage() {
  return (
    <DocsPage
      title="Size and scrolling"
      lead="The grid scrolls inside its own box. Choose how high that box is; the grid keeps only the rows in view in the page, however many you pass."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Choose a height. The grid measures its box and mounts as many rows as fit, plus a few.
        </DemoCaption>
        <SizingDemo />
      </DocsSection>

      <DocsSection title="Height">
        <p>
          <code>height</code> is a number of pixels or any CSS length. The default is 400. It is the
          height of the scrolling box only: the bar with Save and the error list of a{" "}
          <Link href="/docs/forms">form</Link> come on top of it.
        </p>
        <CodeBlock title="height.tsx" code={heightCode} />
        <p>
          The width follows the parent element, and columns that do not fit scroll sideways. See{" "}
          <Link href="/docs/columns">Columns</Link> for widths and pinning.
        </p>
      </DocsSection>

      <DocsSection title="Rows">
        <p>
          Only the visible rows are in the page, with <code>overscan</code> more on each side. Sorting,
          filtering, selection, paste and undo still work on all of them. Each mounted row is
          measured, so rows may be higher than <code>rowHeight</code>; a value close to the real
          height keeps the scrollbar steady.
        </p>
        <CodeBlock title="rows.tsx" code={rowsCode} />
        <p>
          The browser&apos;s own find in page sees only mounted rows, so offer a{" "}
          <Link href="/docs/sorting-filtering">filter</Link> to search. Columns are virtualized too
          from 30 shown columns; see <Link href="/docs/columns#wide-grids">Wide grids</Link>.
          Measurements with 10,000 rows are in the{" "}
          <a
            href="https://github.com/nghia2742/gridly/blob/main/docs/performance.md"
            target="_blank"
            rel="noreferrer"
          >
            performance report
          </a>
          .
        </p>
      </DocsSection>

      <DocsSection title="Server rendering">
        <p>
          The grid renders on the server and hydrates in the browser. It cannot measure anything
          there, so the first render uses a numeric <code>height</code>, or 400 px when it is a CSS
          length, and corrects itself once it is on screen. Editing, selection and the clipboard start after hydration. Pass the same{" "}
          <code>data</code> and <code>columns</code> on both sides, or React reports a mismatch.
        </p>
        <p>
          In Next.js, define the columns in a file that starts with{" "}
          <code>&quot;use client&quot;</code>: they hold functions, which a Server Component cannot
          pass on.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
