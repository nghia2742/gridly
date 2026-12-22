import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { SizingDemo } from "@/components/demos/sizing-demo";

export const metadata: Metadata = {
  title: "Size and scrolling",
  description:
    "Set the height of a Gridly grid, and how rows are virtualized, measured and rendered on the server.",
};

const heightCode = `<div style={{ height: "calc(100dvh - 4rem)" }}>
  <Grid {...props} actions={false} height="100%" />
</div>`;

const rowsCode = `<Grid
  {...props}
  rowHeight={44} // estimate before a row is measured, default 35
  overscan={10} // extra rows above and below, default 5
/>`;

export default function SizingDocsPage() {
  return (
    <DocsPage
      title="Size and scrolling"
      lead="The grid scrolls inside its own box. You choose its height, and only the rows in view are in the page."
    >
      <DocsSection title="Try it">
        <DemoCaption>Choose a height. The grid mounts as many rows as fit, plus a few.</DemoCaption>
        <SizingDemo />
      </DocsSection>

      <DocsSection title="Height">
        <DocsTable
          head={["height", "Meaning"]}
          rows={[
            [<code key="number">{"{320}"}</code>, "Pixels. The default is 400."],
            [<code key="length">&quot;60vh&quot;</code>, "Any CSS length."],
            [
              <code key="percent">&quot;100%&quot;</code>,
              "A percentage needs a parent with a definite height.",
            ],
          ]}
        />
        <CodeBlock title="height.tsx" code={heightCode} />
        <p>
          This is the scrolling box only: a <Link href="/docs/forms">form</Link>&apos;s Save bar and
          error list come on top of it.
        </p>
        <p>
          The width follows the parent element, and <Link href="/docs/columns">columns</Link> that
          do not fit scroll sideways.
        </p>
      </DocsSection>

      <DocsSection title="Rows">
        <p>
          Only visible rows are mounted, plus <code>overscan</code> on each side. Sorting,
          filtering, selection, paste and undo still use all rows.
        </p>
        <p>
          Each mounted row is measured, so rows may be higher than <code>rowHeight</code>. A value
          close to the real height keeps the scrollbar steady.
        </p>
        <CodeBlock title="rows.tsx" code={rowsCode} />
        <p>
          The browser&apos;s find in page sees only mounted rows, so offer a{" "}
          <Link href="/docs/sorting-filtering">filter</Link>. Columns are virtualized too in{" "}
          <Link href="/docs/columns#wide-grids">wide grids</Link>.
        </p>
        <p>
          Timings with 10,000 rows are in the{" "}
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
          The grid renders on the server and hydrates in the browser. The server cannot measure, so
          it uses a numeric <code>height</code>, or 400 px for a CSS length, then corrects itself.
        </p>
        <p>
          Editing, selection and the clipboard start after hydration. Pass the same{" "}
          <code>data</code> and <code>columns</code> on both sides, or React reports a mismatch.
        </p>
        <p>
          In Next.js, define the columns in a <code>&quot;use client&quot;</code> file: they hold
          functions, which a Server Component cannot pass on.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
