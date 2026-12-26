import type { Metadata } from "next";
import Link from "next/link";
import { PaginationDemo } from "@/components/demos/pagination-demo";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";

export const metadata: Metadata = {
  title: "Pages",
  description:
    "Split the rows of a grid into pages, with one draft, one undo history and one save for all of them.",
};

const onCode = `<Grid
  data={orders}
  columns={columns}
  getRowId={(row) => row.id}
  defaultPagination={{ pageIndex: 0, pageSize: 50 }}
  pageSizeOptions={[20, 50, 100]}
  onSubmit={save}
/>`;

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
    <DocsPage
      title="Pages"
      lead="Show the rows a page at a time. Changes on every page are saved together."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Change a price here and one on page 3, then save once. Or paste a long column from Excel:
          it continues on the next page.
        </DemoCaption>
        <PaginationDemo />
      </DocsSection>

      <DocsSection title="Turn pages on">
        <p>
          Give the grid a <code>defaultPagination</code>. Without it, the grid is one scrolling
          list.
        </p>
        <CodeBlock title="orders-grid.tsx" code={onCode} />
      </DocsSection>

      <DocsSection title="What covers all pages">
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
          <code>renderPagination</code> replaces the bar. Keep the page in your own state to put it
          in the address, for example.
        </p>
        <CodeBlock title="own-bar.tsx" code={ownCode} />
      </DocsSection>

      <DocsSection title="Or scroll">
        <p>
          Pages are a choice, not a way to make the grid faster: only the rows in view are drawn
          either way. All rows are in the browser. When there are too many to load at once, use{" "}
          <Link href="/docs/server-data">Server data</Link>, which loads rows as you scroll and does
          not use pages.
        </p>
      </DocsSection>
    </DocsPage>
  );
}
