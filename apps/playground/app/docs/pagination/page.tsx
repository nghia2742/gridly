import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { PaginationDemo } from "@/components/demos/pagination-demo";
import { paginationCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Pages",
  description:
    "Split the rows into pages, with one draft, one undo history and one save for all of them.",
};

const ownCode = `const [page, setPage] = useState<GridPaginationState>({ pageIndex: 0, pageSize: 50 });

<Grid
  {...form.gridProps}
  pagination={page}
  onPaginationChange={setPage}
  renderPagination={({ pageIndex, pageCount, setPagination }) => (
    <p>
      <button
        disabled={pageIndex === 0}
        onClick={() => setPagination({ pageIndex: pageIndex - 1 })}
      >
        Back
      </button>
      {pageIndex + 1} / {pageCount}
      <button
        disabled={pageIndex + 1 === pageCount}
        onClick={() => setPagination({ pageIndex: pageIndex + 1 })}
      >
        Next
      </button>
    </p>
  )}
/>`;

export default function PaginationDocsPage() {
  return (
    <DocsPage title="Pages" lead="Show the rows a page at a time. Changes on every page are saved together.">
      <TopDemo hint="Change a price here and one on page 3, then save once.">
        <DemoTabs label="Pages" title="orders.tsx" code={paginationCode}>
          <PaginationDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Give the grid a <code>defaultPagination</code>. Without it, it is one scrolling list.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="What covers all pages" anchors={["turn-pages-on"]}>
        <DocsTable
          head={["Action", "With pages"]}
          rows={[
            ["Save", "One save for the changes on all pages."],
            ["Errors", "The bar counts errors on other pages. Click the count to go to one."],
            ["Paste", "A longer block continues on the next pages, and a message says so."],
            ["Undo and redo", "They open the page of the change, unless this one has a change too."],
            ["Sort, filter, find, totals", "They use all rows. A new sort or filter opens page 1."],
            ["Tick all rows", "Ticks the page first. The bar then offers the other pages."],
            ["Selected cells, copy, cut, Delete, fill", "Only the page."],
          ]}
        />
      </DocsSection>

      <DocsSection title="Your own bar">
        <p>
          <code>renderPagination</code> replaces the bar. Keep the page in your own state, for
          example in the address.
        </p>
        <CodeBlock title="own-bar.tsx" code={ownCode} />
      </DocsSection>

      <Options
        rows={[
          [<code key="n">pagination, defaultPagination</code>, "{ pageIndex, pageSize }. Turns pages on.", "Off"],
          ["onPaginationChange", "Gets the next page.", "None"],
          ["pageSizeOptions", "Choices for the rows per page.", "20, 50, 100"],
          ["renderPagination", "Your own bar. Return null for none.", "Built-in bar"],
        ]}
      />

      <GoodToKnow
        items={[
          {
            question: "Do pages make the grid faster?",
            id: "or-scroll",
            answer: (
              <>
                No. Only the rows in view are drawn either way, and all rows are in the browser. For
                too many rows to load at once, use <Link href="/docs/server-data">Server data</Link>,
                which loads rows as you scroll and does not use pages.
              </>
            ),
          },
          {
            question: "Does an edit move the user to another page?",
            answer: "No, even when it moves the row. An open editor saves when the bar changes page.",
          },
          {
            question: "What does the server send for pages?",
            answer: (
              <>
                For a read-only table, leave the pagination props out, pass one page as{" "}
                <code>data</code> with <code>manualSorting</code> and <code>manualFiltering</code>, and
                use your own page buttons.
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
