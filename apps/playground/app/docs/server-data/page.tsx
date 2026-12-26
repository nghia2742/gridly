import type { Metadata } from "next";
import Link from "next/link";
import { ServerDataDemo } from "@/components/demos/server-data-demo";
import { AnnotatedSample } from "@/components/docs/annotated-sample";
import { CodeBlock } from "@/components/docs/code-block";
import { DemoCaption, DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { serverDataCode } from "@/components/demos/demo-code";

export const metadata: Metadata = {
  title: "Server data",
  description:
    "Show a table that is too large to load at once: Gridly asks your server for the rows in view, sorted and filtered, and keeps unsaved edits.",
};

const hookCode = `import { Grid, useGridServerData } from "@niano/gridly";

const orders = useGridServerData<Order>({
  getRowId: (row) => row.id,
  getRows: async ({ start, end, sorting, filters, signal }) => {
    const response = await fetch("/api/orders/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ start, end, sorting, filters }),
      signal,
    });
    if (!response.ok) throw new Error("Could not load");
    // { rows: [...], rowCount: 20000 }
    return response.json();
  },
});

return <Grid {...orders.gridProps} columns={columns} onSubmit={save} />;`;

const answerCode = `// The request for the second block, sorted by price:
{
  start: 100,
  end: 200, // not included
  sorting: [{ id: "price", desc: true }],
  filters: [{ id: "status", value: { operator: "anyOf", values: ["open"] } }],
}

// Your answer:
{
  rows: [/* 100 rows */],
  rowCount: 6667,             // rows that pass the filters
  totals: { price: 3401220 }, // optional, for columns with a summary
}`;

const sortCode = `-- id is unique, so rows with the same price keep their order
SELECT * FROM orders
WHERE status IN ('open')
ORDER BY price DESC, id
LIMIT 100 OFFSET 100;`;

const formCode = `const orders = useGridServerData<Order>({ getRows, getRowId });
const form = useGridForm({ ...orders.formOptions, columns, onSubmit: save });

return <Grid {...form.gridProps} />;`;

const conflictCode = `form.conflicts;
// [{ rowId: "o7", columnId: "price", previous: 40, next: 45, server: 42 }]

form.rowConflicts;
// [{ kind: "deleted-row-changed", rowId: "o8", server: { id: "o8", price: 42 } },
//  { kind: "edited-row-deleted", rowId: "o9" }]`;

const manualCode = `const [sorting, setSorting] = useState<GridSortingState>([]);
const [filters, setFilters] = useState<GridColumnFiltersState>([]);
const { data: rows = [], isFetching } = useOrders({ page, sorting, filters });

<Grid
  data={rows}
  columns={columns} // no editable column
  getRowId={(row) => row.id}
  manualSorting
  sorting={sorting}
  onSortingChange={setSorting}
  manualFiltering
  columnFilters={filters}
  onColumnFiltersChange={setFilters}
  loading={isFetching}
/>;`;

const choicesCode = `{
  id: "country",
  header: "Country",
  filterable: true,
  // The loaded rows do not tell which values there are.
  filterChoices: ["Germany", "Vietnam", { value: "us", label: "United States" }],
}`;

export default function ServerDataDocsPage() {
  return (
    <DocsPage
      title="Server data"
      lead="For a table that is too large to load at once. The server sorts and filters, and rows load as the user scrolls."
    >
      <DocsSection title="Try it">
        <DemoCaption>
          Scroll far down and edit a cell. Sort or filter, come back, and the edit is still there.
          Then save. &quot;Make requests fail&quot; shows what an error looks like.
        </DemoCaption>
        <DemoTabs
          label="Server data"
          title="orders.tsx"
          code={serverDataCode}
        >
          <ServerDataDemo />
        </DemoTabs>
        <p className="text-sm text-muted-foreground">
          The server is part of this page. It waits a moment before every answer, as a real one
          would.
        </p>
      </DocsSection>

      <DocsSection title="Load the rows in view">
        <AnnotatedSample
          title="orders-grid.tsx"
          code={hookCode}
          notes={[
            {
              title: "A unique ID",
              body: "Unique over all rows of the server, not only the loaded ones.",
              at: "getRowId:",
            },
            {
              title: "One block of rows",
              body: "Called for the rows in view, 100 at a time. Pass on the signal: it stops requests nobody needs any more.",
              at: ["getRows: async", "return response.json"],
            },
            {
              title: "Connect the grid",
              body: "The props carry the rows, the sort, the filters and the loading state.",
              at: "orders.gridProps",
            },
          ]}
        />
        <p>
          When a request fails, the grid shows a message with a &quot;Try again&quot; button. It
          does not try again by itself.
        </p>
        <DocsTable
          head={["Name", "What it is"]}
          rows={[
            [<code key="n">pageSize</code>, "Option: rows in one request. Default 100."],
            [
              <code key="n">queryKey</code>,
              "Option: text for anything else the rows depend on, such as your own search field. A new value starts from the top.",
            ],
            [
              <code key="n">rows, rowCount</code>,
              "Result: the rows loaded now, and how many rows pass the filters.",
            ],
            [<code key="n">loading, error, retry()</code>, "Result: for your own messages."],
            [
              <code key="n">refresh()</code>,
              "Result: loads the rows in view again. Unsaved edits are kept.",
            ],
          ]}
        />
      </DocsSection>

      <DocsSection title="What your server answers">
        <CodeBlock title="request and answer" code={answerCode} />
        <p>
          <strong>End the sort with a unique column.</strong> Without it, rows with the same price
          can change places between two requests. A row then shows up twice or not at all.
        </p>
        <CodeBlock title="orders.sql" code={sortCode} />
        <p>
          The shapes of a filter are in{" "}
          <Link href="/docs/api#state-types">State types</Link>. A plain text means
          &quot;contains&quot;. Check column names and values on the server before you use them in a
          query.
        </p>
        <p>
          <code>totals</code> fills the <Link href="/docs/row-selection#totals">totals row</Link>{" "}
          for all rows. Without it, a total covers the loaded rows and says so: &quot;Sum of loaded
          rows&quot;.
        </p>
      </DocsSection>

      <DocsSection title="Edit and save">
        <p>
          Give a column <code>editable</code> and the grid keeps a draft, as usual. Edited rows stay
          in the draft while the user scrolls, sorts and filters. After a save, the rows load again.
        </p>
        <p>Spread the other half of the result when you run the form yourself:</p>
        <CodeBlock title="orders-form.tsx" code={formCode} />
        <p>
          When someone else changes a cell the user has edited, the edit stays and the grid says
          &quot;1 cell also changed on the server&quot;. <code>form.conflicts</code> has both
          values. A save still sends the edit, so your server decides which one wins.
        </p>
        <CodeBlock title="conflicts" code={conflictCode} />
        <p>
          <code>form.rowConflicts</code> is for whole rows: the user deleted a row that someone else
          changed, or edited a row that someone else deleted. Gridly only knows that a row was
          deleted while all rows are loaded, without filters. For larger tables, return an error for
          that row when you save.
        </p>
        <ul>
          <li>
            <code>changes</code>, <code>changedRows</code>, <code>addedRows</code> and{" "}
            <code>deletedRows</code> are complete. <code>data</code> in the submission has only the
            loaded and the edited rows, so do not save it as the whole table.
          </li>
          <li>
            Added rows stand at the end until they are saved and the rows have loaded again. Then
            they move to the place your server gives them.
          </li>
          <li>
            The ID of a new row has to be unique on the whole server. Gridly cannot check the rows it
            has not loaded, so use <code>crypto.randomUUID()</code>.
          </li>
          <li>
            <code>persistDraft</code> is ignored here. Use{" "}
            <Link href="/docs/saving#ask-before-leaving">warnOnLeave</Link>.
          </li>
        </ul>
      </DocsSection>

      <DocsSection title="Without the hook">
        <p>
          Do you load pages yourself, for a read-only table? <code>manualSorting</code> and{" "}
          <code>manualFiltering</code> tell the grid that your rows are already sorted and filtered.
        </p>
        <CodeBlock title="orders-page.tsx" code={manualCode} />
        <p>
          <strong>Use the hook when cells can be edited.</strong> Every new <code>data</code> array
          starts the form again, so each page you load would drop the unsaved edits.
        </p>
        <p>
          In both cases, name the values of a checklist filter with <code>filterChoices</code>. A{" "}
          <code>select</code> column offers its <code>options</code> by itself.
        </p>
        <CodeBlock title="columns.tsx" code={choicesCode} />
      </DocsSection>

      <DocsSection title="Limits">
        <ul>
          <li>
            <strong>Some actions see only loaded rows:</strong> Ctrl/Cmd + A, find and replace, and
            the checkbox in the header. The grid says so when it happens. Copy, paste and fill refuse
            to cross rows that are not loaded.
          </li>
          <li>
            <strong>
              <code>exportCsv</code> writes only the rows you give it.
            </strong>{" "}
            <code>orders.rows</code> and <code>form.data</code> are not the whole table. Make a full
            export on your server.
          </li>
          <li>
            <strong>There is a highest number of rows.</strong> A browser limits
            how tall an element can be, and the rows after that limit cannot be reached. We have not
            measured where that is. Let users filter a very large table first.
          </li>
          <li>
            <strong>No rows in the server-rendered page.</strong> The first request starts in the
            browser. Until then the grid shows grey placeholder rows.
          </li>
          <li>
            <strong>Rows far from the view are dropped</strong> once about 5,000 of them are loaded,
            and load again when the user comes back. Edits, selections and the open editor are kept.
          </li>
          <li>
            <strong>Going to a cell</strong> scrolls back to an edited row that is not loaded any
            more. After another sort or filter its place is not known, and the grid says so.
          </li>
        </ul>
      </DocsSection>
    </DocsPage>
  );
}
